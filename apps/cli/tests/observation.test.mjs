import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chmodSync, existsSync, mkdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildGraph } from '../../../library/src/explore/graph.mjs';
import { print } from '../src/print.mjs';
import { events, readTest, selection } from '../../../library/src/checks/observations.mjs';
import { counter, fixture, native, request } from './fixture.mjs';
import { sealed } from '../../../library/src/record/json.mjs';

const folder = 'forma/count';
const testBlock = `
test increments {
    model = count;
    mode = drive;
    runtime = js;
    entry = "src/driver.mjs";
    strategy = coverage;
    seeds = 3;
    steps = 4;
    coverage = strict;
}
`;
const driver = `import { createInterface } from 'node:readline';
import { appendFileSync } from 'node:fs';
import { increment } from './math.mjs';
appendFileSync('started', 'yes');
let v;
for await (const line of createInterface({ input: process.stdin })) {
  const m = JSON.parse(line);
  if (m.op === 'quit') break;
  if (m.op === 'reset') v = 0;
  else v = increment(v);
  console.log(JSON.stringify({ state: { v } }));
}
`;
const math = 'export const increment = (n) => n + 1;';
function driveFixture(t, runtime = 'js') {
  const project = fixture(t);
  const q = request('drive', 'test', { observes: ['v'], test: 'increments', driver: 'src/driver.mjs', watch: ['src/math.mjs'] });
  const doc = project.define(folder, [request('safe', 'check'), q], counter + testBlock.replace('runtime = js', 'runtime = ' + runtime));
  project.write(q.driver, driver);
  project.write(q.watch[0], math);
  return { ...project, doc };
}

test('a driver disagreement can hide a broken property in a competing prediction', native, async (t) => {
  const { doIt, doc, save, write } = driveFixture(t);
  const [property, drive] = doc.experiments;
  drive.statement = 'The increment adds three.';
  drive.expect = 'diverges';
  save(folder, doc);
  const variant = counter.replace('self.v + 1', 'self.v + 3') + testBlock;
  write(folder + '/implementations/count.spock', variant);
  const trial = () => doIt('trial', 'count', 'safe', 'drive', '--allow-exec');
  const { answers: [check, different] } = await trial();
  assert.equal(check.outcome, 'counterexample');
  assert.equal(different.outcome, 'diverges');
  assert.equal(different.asExpected, true);

  // Once the program agrees, the copied property itself fails on the same step.
  write('src/math.mjs', math.replace('+ 1', '+ 3'));
  const report = await trial();
  const [, violated] = report.answers;
  assert.equal(violated.native.actual, 'invariant(State::safe)');
  assert.equal(violated.outcome, 'inconclusive');
  assert.equal(violated.asExpected, false);
  assert.match(print('trial', report), /Check the model separately/);

  property.statement = 'An increment adds one.';
  save(folder, doc);
  write(folder + '/implementations/count.spock', variant.replace('invariants', 'step_properties')
    .replace('safe(self) -> Bool { self.v <= 2', 'safe(self, next: State) -> Bool { next.v == self.v + 1'));
  const steps = await trial();
  assert.equal(steps.answers[1].native.actual, 'property(State::safe)');
  assert.equal(steps.answers[1].outcome, 'inconclusive');
  assert.match(print('trial', steps), /Check the model separately/);

  property.statement = 'The counter never exceeds three.';
  delete drive.expect;
  save(folder, doc);
  write(folder + '/implementations/count.spock', variant.replace('self.v <= 2', 'self.v <= 3'));
  const fixed = await trial();
  assert.deepEqual(fixed.answers.map((a) => a.outcome), ['no-counterexample', 'matches']);
  assert.ok(fixed.answers.every((a) => a.asExpected));
});

test('an inconclusive drive answer can document a broken property and replay its original seed', native, async (t) => {
  const { doIt, doc, save, write } = driveFixture(t);
  const [, drive] = doc.experiments;
  drive.statement = 'The increment adds three.';
  drive.expect = 'counterexample';
  save(folder, doc);
  await assert.rejects(doIt('trial', 'count', 'drive', '--allow-exec'), /expect must be matches or diverges/);
  drive.expect = 'diverges';
  save(folder, doc);
  write(folder + '/implementations/count.spock', counter.replace('self.v + 1', 'self.v + 3') + testBlock);
  write('src/math.mjs', math.replace('+ 1', '+ 3'));
  const { answers: [answer] } = await doIt('run', 'count', 'drive', '--name', 'copied-limit', '--allow-exec');
  assert.equal(answer.outcome, 'inconclusive');
  assert.equal(answer.failureEpisode, 1);
  const focus = await doIt('read', 'count', 'drive', '--run', 'copied-limit');
  assert.equal(focus.result.answer.failureEpisode, 1);
  const reading = await doIt('read', 'count');
  assert.equal(reading.experiments.find((q) => q.id === 'drive').state, 'unexpected');
  const replay = await doIt('replay', 'count', 'drive', '--run', 'copied-limit', '--allow-exec', '--failure');
  assert.equal(replay.episodes, 1);
  assert.equal(replay.recordedOutcome, 'inconclusive');
  assert.equal(replay.identical, true);
  const finding = await doIt('find', 'count', 'conflict', '--on', 'drive',
    '--conclusion', 'The inherited limit prevents a conformance judgement.',
    '--because', 'Adding three breaks the bound of two on the first step.',
    '--reopen', 'The increment or the upper bound changes.');
  assert.equal(finding.pins[0].outcome, 'inconclusive');
  const work = await doIt('review', 'count');
  assert.equal(work.work.find((w) => w.id === 'drive').state, 'unexpected');
  assert.match(print('review', work), /invariant\(State::safe\).*Check the model separately/);
  assert.match(print('read', reading), /inconclusive · violates invariant\(State::safe\)/);
  const handoff = await doIt('handoff', 'count');
  assert.equal(handoff.experiments.find((q) => q.id === 'drive').violation, 'invariant(State::safe)');
  assert.match(print('handoff', handoff), /inconclusive · violates invariant\(State::safe\)/);
});

test('a drive trial needs a test block that selects the alternate model before it runs any driver', native, async (t) => {
  const { doIt, root, write, read } = driveFixture(t);
  const target = 'alternative', file = folder + '/implementations/count.spock';
  const source = counter + 'model alternative {\n    ..count;\n}\n' + testBlock;
  write(file, source);
  const trial = (...args) => doIt('trial', 'count', 'drive', '--allow-exec', '--target', target, ...args);
  await assert.rejects(trial(), /Test increments selects model count.*alternative.*--source.*No driver ran/);
  assert.equal(existsSync(join(root, 'started')), false);
  const variant = counter.replace('model count', 'model alternative');
  write('variant.spock', variant + testBlock.replace('model = count;', 'model = alternative;'));
  const { answers: [answer] } = await trial('--source', 'variant.spock');
  assert.equal(answer.outcome, 'matches');
  assert.equal(answer.config.model, target);
  assert.equal(read(file), source);
  assert.equal(existsSync(join(root, 'started')), true);
  assert.equal(existsSync(join(root, folder, 'runs')), false);
});

test('a theory can drive and observe shared code and still watch its own component', native, async (t) => {
  const { define, write, read, doIt, root, save } = fixture(t);
  const shared = 'project:server/driver.mjs';
  const model = counter + testBlock.replace('src/driver.mjs', shared);
  const drive = request('drive', 'test', { observes: ['v'], test: 'increments', driver: shared,
    watch: ['project:server/math.mjs', 'client.js'] });
  const record = request('seen', 'trace', { trace: 'conformance/delivery.ndjson', observes: ['v'],
    recorder: { runtime: 'node', entry: 'project:server/record.mjs' }, assumes: ['delivery'] });
  const folder = 'device/forma/count';
  const doc = define(folder, [drive, record], model);
  doc.subjects = [{ id: 'assumption:delivery', meaning: 'Each increment adds one.', watch: ['project:server/math.mjs'] }];
  save(folder, doc);
  write('server/driver.mjs', driver);
  write('server/math.mjs', math);
  write('device/client.js', 'export const id = 1;');
  write('server/record.mjs', `import { appendFileSync } from 'node:fs';
appendFileSync('recorded', 'yes');
console.log(JSON.stringify({ state: { v: 0 } }));
`);
  write(folder + '/conformance/delivery.ndjson', '{"state":{"v":0}}\n');
  const map = await doIt('map');
  assert.equal(map.theories[0].experiments.find((q) => q.id === 'drive').observation.path, 'server/driver.mjs');
  assert.equal(existsSync(join(root, 'started')), false);
  assert.equal((await doIt('impact', 'device/client.js')).affected.length, 1);
  const impact = await doIt('impact', 'server/math.mjs');
  assert.deepEqual(impact.affected.map((q) => [q.experiment, q.effect]), [['drive', 'rerun'], ['seen', 'review']]);
  await assert.rejects(doIt('observe', 'count', 'seen'), /--allow-exec/);
  const sample = await doIt('observe', 'count', 'seen', '--allow-exec');
  assert.equal(sample.recordings[0].difference, null);
  assert.equal(read('recorded'), 'yes');
  const run = await doIt('run', '--name', 'initial', 'count', '--allow-exec');
  assert.deepEqual(run.answers.map((a) => a.outcome), ['matches', 'matches']);
  assert.equal(run.answers[0].input.driver.path, 'server/driver.mjs');
  assert.equal(run.answers[0].config.entry, shared);
  assert.ok(read('started').startsWith('yes'));
  const replay = await doIt('replay', 'count', 'drive', '--allow-exec');
  assert.equal(replay.changes.length, 0);
  assert.equal(replay.launch.directory, '.');
  assert.equal(replay.launch.entry, 'project:server/driver.mjs');
  renameSync(join(root, 'device'), join(root, 'phone'));
  assert.deepEqual((await doIt('review')).work, []);
  assert.deepEqual((await doIt('replay', 'count', 'drive', '--allow-exec')).inputChanges, []);
  write('server/math.mjs', math + '\n');
  const work = (await doIt('review')).work;
  assert.deepEqual(work.map((w) => w.state), ['stale', 'review']);
  assert.match(work[1].command, /observe phone\/count seen --allow-exec/);
});

test('a disagreement after a move keeps its name and identity across confirmation and cleanup', native, async (t) => {
  const { doIt, root, run, write, define } = fixture(t);
  const q = request('drive', 'test', { observes: ['v'], test: 'increments', driver: 'src/driver.mjs', watch: ['src/math.mjs'] });
  define('device/forma/count', [q], counter + testBlock);
  write('device/src/driver.mjs', driver);
  // Change an external input without changing the executable or any watched file.
  write('device/src/math.mjs', "import { readFileSync } from 'node:fs';\n" +
    "export const increment = (n) => n + Number(readFileSync('amount', 'utf8'));");
  write('device/amount', '1');
  const save = (name) => doIt('run', 'count', '--name', name, '--allow-exec');
  await save('original');
  await doIt('find', 'count', 'increment', '--on', 'drive',
    '--conclusion', 'The sampled counter replies agree for increments of one.',
    '--because', 'The device returned one and two.', '--reopen', 'The source of the increment changes.');
  renameSync(join(root, 'device'), join(root, 'phone'));
  write('phone/amount', '2');
  // A trial finds the saved replies under the new address too.
  const { answers: [again] } = await doIt('trial', 'count', '--allow-exec');
  assert.deepEqual(again.saved, [{ run: 'original', same: false }]);
  const { result: disagreement, selection } = await run(['run', 'count', '--name', 'external-change', '--allow-exec']);
  assert.equal(disagreement.answers[0].outcome, 'diverges');
  assert.match(print('run', disagreement, selection), /  Differs from run original\n/);
  write('phone/amount', '1');
  await save('repeated');
  await save('agreed');
  const preview = () => doIt('prune', 'count');
  const before = await preview();
  assert.deepEqual(before.removable.map((r) => r.id), ['repeated']);
  const found = await doIt('read', 'count', '--finding', 'increment');
  assert.match(print('read', found), /Inspect the disagreement · .* drive --run external-change/);
  assert.deepEqual(before.retained.find((r) => r.id === disagreement.id).reasons,
    ['Another outcome for the inputs of drive', 'Disagreement with increment']);
  const reviewed = await doIt('confirm', 'count', 'finding', 'increment', '--because', 'The amount was two during the disagreement.');
  assert.deepEqual(reviewed.confirmation.compared,
    [{ id: 'drive', run: disagreement.id, digest: disagreement.digest, outcome: 'diverges' }]);
  // The finding has settled it. The experiment still names the other reply,
  // until somebody lets that run go.
  assert(!(await preview()).removable.some((r) => r.id === disagreement.id));
  assert.match(print('read', await doIt('read', 'count')), /drive · .* · diverges in run external-change/);
  assert.match(print('read', await doIt('read', 'count', 'drive')), /Run external-change found diverges for the same inputs\./);
  const release = ['prune', 'count', '--release', 'external-change'];
  const offer = await doIt(...release);
  assert.match(print('prune', offer), /    Goes with it · Another outcome for the inputs of drive/);
  await doIt(...release, '--apply', offer.plan);
  assert.equal((await doIt('read', 'count')).experiments[0].disagreements, undefined);
  assert.deepEqual((await doIt('read', 'count')).findings[0].confirmation, reviewed.confirmation);
  const settled = 'Recorded comparison · drive @ external-change · diverges · ' + disagreement.digest.slice(0, 12);
  assert(print('confirm', reviewed).includes(settled));
  const focused = print('read', await doIt('read', 'count', '--finding', 'increment'));
  assert(focused.includes(settled));
  assert(!focused.includes('--run external-change'));
  assert(print('handoff', await doIt('handoff', 'count')).includes(settled));
  await assert.rejects(save('external-change'), /reference reserves/);
});

test('moving two theories together preserves the run but changes the imported address and its watches', native, async (t) => {
  const { root, define, save, write, doIt } = fixture(t);
  const other = 'device/forma/other';
  const imported = define(other, [], 'const BOUND: Nat = 2;\n', 'implementations/helper.spock');
  imported.models[0].assumes = ['bound'];
  imported.subjects = [{ id: 'assumption:bound', meaning: 'Two calls.', watch: ['support.js'] }];
  save(other, imported);
  write('device/support.js', 'export const bound = 2;');
  const drive = request('drive', 'test', { observes: ['v'], test: 'increments', driver: 'src/driver.mjs', watch: ['src/math.mjs'] });
  const local = define('device/forma/count', [request('safe', 'check'), drive],
    'use helper {}\n' + counter.replace('self.v < 2', 'self.v < helper::BOUND') + testBlock);
  local.models[0].imports = [other + '#main'];
  save('device/forma/count', local);
  write('device/src/driver.mjs', driver);
  write('device/src/math.mjs', math);
  const run = await doIt('run', '--name', 'observed', 'count', '--allow-exec');
  assert.deepEqual(run.answers.map((a) => a.outcome), ['no-counterexample', 'matches']);
  assert.deepEqual((await doIt('review', 'count')).work, []);

  renameSync(join(root, 'device'), join(root, 'phone'));
  assert.ok((await doIt('review')).work.some((w) => w.state === 'blocked'));
  local.models[0].imports = ['phone/forma/other#main'];
  save('phone/forma/count', local);
  const current = await doIt('read', 'count');
  assert.deepEqual(current.experiments.map(({ id, state }) => [id, state]), [['safe', 'review'], ['drive', 'stale']]);
  const impact = await doIt('impact', 'phone/support.js');
  assert.deepEqual(impact.affected.map((a) => [a.experiment, a.effect]), [['safe', 'review'], ['drive', 'rerun']]);
  const replay = await doIt('replay', 'count', 'drive', '--run', run.id, '--allow-exec');
  assert.equal(replay.launch.directory, 'phone');
  assert.deepEqual(replay.changes, []);
});

test('a project path can name an explicit input under a directory excluded from area discovery', native, async (t) => {
  const { define, write, doIt } = fixture(t);
  const entry = 'project:build/shared/driver.mjs';
  const drive = request('drive', 'test', { observes: ['v'], test: 'increments', driver: entry,
    watch: ['project:build/shared/math.mjs'] });
  define('app/forma/count', [drive], counter + testBlock.replace('src/driver.mjs', entry));
  define('build/forma/count', [request('safe', 'check')]);
  write('build/shared/driver.mjs', driver);
  write('build/shared/math.mjs', math);
  const run = await doIt('run', '--name', 'drive', 'count', 'drive', '--allow-exec');
  assert.equal(run.answers[0].outcome, 'matches');
  assert.equal((await doIt('impact', 'build/shared/math.mjs')).affected[0].theory, 'app/forma/count');
  write('build/shared/math.mjs', math + '\n');
  assert.equal((await doIt('read', 'count')).experiments[0].state, 'stale');
});

test('a shared entry cannot name a parent, link or nested repository', async (t) => {
  const { define, write, doIt, root } = fixture(t);
  const q = request('seen', 'trace', { trace: 'conformance/delivery.ndjson', observes: ['v'],
    recorder: { runtime: 'node', entry: 'project:outside/record.mjs' } });
  write('outside/.git', 'gitdir: elsewhere');
  write('outside/record.mjs', 'throw new Error("Must never run")');
  symlinkSync(join(root, 'outside'), join(root, 'alias'));
  for (const [name, expected] of [['outside', /nested Git/], ['alias', /symbolic link/], ['..', /Unsafe path/],
    ['/root', /Unsafe path/], ['.git', /Unsafe path/]]) {
    q.recorder.entry = 'project:' + name + '/record.mjs';
    define('device/forma/count', [q]);
    await assert.rejects(doIt('observe', 'count', 'seen', '--allow-exec'), expected);
  }
});

function recording(t) {
  const project = fixture(t);
  const doc = project.define(folder, ['a', 'b'].map((id, index) => request(id, 'trace', {
    trace: 'conformance/' + id + '.ndjson', observes: ['v'], recorder: { runtime: 'node', entry: 'src/record.mjs', args: [String(index)] },
  })));
  project.write('src/record.mjs', `import { appendFileSync } from 'node:fs';
appendFileSync('started', process.argv[2]);
console.log(JSON.stringify({ state: { v: 0 } }));
console.log(JSON.stringify({ state: { v: 1, scheduled: Number(process.argv[2]) } }));
`);
  return { ...project, doc };
}

test('a fresh pair requires permission, compares without Spock and never replaces a recording', async (t) => {
  const { root, doIt, read, write } = recording(t);
  const path = folder + '/conformance/a.ndjson';
  const original = '{"state":{"v":0}}\n{"state":{"v":1}}\n';
  write(path, original);
  await doIt('read', 'count');
  buildGraph(root);
  const args = ['observe', 'count', 'a'];
  await assert.rejects(doIt(...args), /--allow-exec/);
  await assert.rejects(doIt(...args, 'absent', '--allow-exec'), /has no experiment “absent”/);
  await assert.rejects(doIt(...args, 'a', '--allow-exec'), /different recordings/);
  await assert.rejects(doIt(...args, 'b', '--allow-exec', '--ndjson'), /single recording/);
  await assert.rejects(doIt(...args, '--allow-exec', '--ndjson', '--json'), /without --json/);
  assert.equal(existsSync(join(root, 'started')), false);
  const pair = await doIt(...args, 'b', '--allow-exec');
  assert.equal(read('started'), '01');
  assert.deepEqual(pair.firstDifference.fields, ['scheduled']);
  assert.equal(pair.firstDifference.step, 2);
  assert.deepEqual(pair.recordings[0].difference.fields, ['scheduled']);
  assert.equal(pair.recordings[1].saved, false);
  const text = print('observe', pair);
  assert.match(text, /Saved · Observation 2  \{"v":1\}\n  Fresh · Observation 2  \{"v":1,"scheduled":0\}/);
  assert.match(text, /Fresh recordings · a and b\nFirst difference at step 2 · scheduled\n  a · Observation 2  .*"scheduled":0\}\n  b · Observation 2  .*"scheduled":1\}/);
  // The recorder alone could have made the difference.
  assert.match(text, /\nAsk whether the software can see this difference, or only the recorder\. Then look for a third case/);
  const single = await doIt(...args, '--allow-exec', '--ndjson');
  assert.equal(print('observe', single), pair.recordings[0].ndjson);
  assert.equal(read(path), original);
  assert.equal(existsSync(join(root, folder, 'conformance/b.ndjson')), false);
  assert.equal(existsSync(join(root, folder, 'runs')), false);
  // A damaged file is no reason to withhold what the program does now.
  write(path, 'malformed');
  assert.equal((await doIt(...args, '--allow-exec')).recordings[0].problem,
    'Observation line 1 needs one JSON object. Give each field only once.', 'no model ran, so Spock has nothing to do with it');
  write(path, '{"state":{"v":1e400}}\n');
  assert.equal((await doIt(...args, '--allow-exec')).recordings[0].problem, 'Observation line 1 holds a number Forma cannot keep exactly.');
  writeFileSync(join(root, path), Buffer.from([255, 254]));
  const damaged = await doIt(...args, '--allow-exec');
  assert.match(damaged.recordings[0].problem, /encoded data was not valid/);
  assert.equal(damaged.recordings[0].steps, 2);
  write('src/record.mjs', "console.log(JSON.stringify({state:{}}))");
  const incomplete = await doIt(...args, '--allow-exec');
  assert.match(print('observe', incomplete), /Missing required fields · v/);
  assert.match(print('observe', incomplete), /a · 1 fresh observation ·/);
  write(path, original);
  write('src/record.mjs', 'console.log(JSON.stringify({state:{v:0}}))');
  const shorter = print('observe', await doIt(...args, '--allow-exec'));
  assert.match(shorter, /Saved · Observation 2  \{"v":1\}\n  Fresh · End of history/);
  write('src/record.mjs', "console.log('bad')");
  await assert.rejects(doIt(...args, '--allow-exec'), /Observation line 1/);
});

test('a recorder is a declared, inspectable dependency with a literal entry and arguments', async (t) => {
  const { doIt, doc, save, write } = recording(t);
  const source = 'src/record.mjs';
  write(folder + '/conformance/a.ndjson', '{"state":{"v":0}}\n');
  const [q, unrecorded] = (await doIt('read', 'count')).experiments;
  assert.deepEqual(q.basis.meaning.watched.map((v) => v.path), [source]);
  assert.deepEqual([unrecorded.state, unrecorded.reasons], ['blocked', ['No regular file at forma/count/conformance/b.ndjson. Declared in forma/count/conformance/b.json · b · trace.']]);
  assert.match(print('handoff', await doIt('handoff', 'count')), /Recorder · src\/record.mjs/);
  const changed = await doIt('impact', source);
  assert.ok(changed.affected.length === 2 && changed.affected.every((v) => v.roles.includes('recorder')));
  const observe = (change) => {
    const next = structuredClone(doc);
    Object.assign(next.experiments[0].recorder, change);
    save(folder, next);
    return doIt('observe', 'count', 'a', '--allow-exec');
  };
  for (const invalid of [{ runtime: 'shell' }, { args: [42] }, { args: ['a\0b'] }, { entry: '../outside' }]) {
    await assert.rejects(observe(invalid), /node or exec|recorder.args|Unsafe path/);
  }
  // A program can tell an empty argument from an absent one.
  write(source, 'console.log(JSON.stringify({ state: { v: process.argv.length } }));');
  for (const [args, seen] of [[[], 2], [[''], 3]]) assert.equal((await observe({ args })).recordings[0].ndjson, `{"state":{"v":${seen}}}\n`);
});

test('a trial of a recording names what has changed in the software since it was judged', native, async (t) => {
  const { doIt, define, write } = fixture(t);
  define(folder, [request('history', 'trace', { trace: 'conformance/test.ndjson', observes: ['v'], watch: ['src/count.js', 'src/other.js'] }), request('safe', 'check')]);
  write(folder + '/conformance/test.ndjson', '{"state":{"v":0}}\n');
  write('src/count.js', '1');
  write('src/other.js', '1');
  await doIt('run', 'count', '--name', 'recorded');
  const answers = async () => (await doIt('trial', 'count')).answers.map((a) => [a.outcome, a.saved, a.changedSince]);
  const saved = [{ run: 'recorded', same: true }];
  assert.deepEqual(await answers(), [['no-counterexample', saved, undefined], ['matches', saved, undefined]]);
  write('src/count.js', '2');
  // The file still says what it said. The program behind it has moved on.
  assert.deepEqual(await answers(), [['no-counterexample', saved, undefined], ['matches', saved, { run: 'recorded', files: ['src/count.js'] }]]);
  assert.match(print('trial', await doIt('trial', 'count', 'history')),
    /Same result as run recorded\n  Changed since run recorded · src\/count.js\n  This check reads the saved recording, so it cannot see that change/);
});

test('an expected disagreement that moves to another step is named at the trial, in the reading and by the finding', native, async (t) => {
  const { doIt, run, root, doc, save, write } = driveFixture(t);
  const [, drive] = doc.experiments;
  Object.assign(drive, { statement: 'The counter stays at zero when the increment fails.', expect: 'diverges' });
  doc.experiments = [drive];
  save(folder, doc);
  rmSync(join(root, folder, 'analysis/safe.json'));
  // The program adds two where the model adds one.
  const program = (inc, skip) => write('src/driver.mjs', driver.replace('else v = increment(v);', `else v = m.action.endsWith('skip') ? ${skip} : ${inc};`));
  program('v + 2', 'v');
  write(folder + '/implementations/count.spock', counter.replace('next = State::inc;', 'next = State::either;')
    .replace('    fn safe', '    action skip(self) -> State { require self.v == 0; Self { ..self } }\n    action either(self) -> State { any { self.inc(), self.skip() } }\n    fn safe') + testBlock.replace('coverage = strict;\n', ''));
  const show = async (...args) => { const { cmd, result, selection } = await run(args); return print(cmd, result, selection); };
  await doIt('run', 'count', '--name', 'first', '--allow-exec');
  await doIt('find', 'count', 'late', '--on', 'drive', '--conclusion', 'The program adds two.', '--because', 'The replies say so.', '--reopen', 'The program changes.');
  assert.doesNotMatch(await show('trial', 'count', '--allow-exec'), /The failure moved|Look first at/);
  assert.equal((await run(['trial', 'count', '--allow-exec', '--strict'])).exit, 0);
  // Now it adds one as it should, and no longer waits.
  program('v + 1', 'v + 1');
  const moved = { run: 'first', was: 'State::inc', now: 'State::skip' };
  const { result, exit } = await run(['trial', 'count', '--allow-exec', '--strict']);
  assert.deepEqual([exit, result.answers[0].outcome, result.answers[0].asExpected, result.answers[0].moved], [1, 'diverges', true, moved]);
  const says = 'The failure moved. Run first failed on State::inc, and this answer fails on State::skip.';
  const trial = await show('trial', 'count', '--allow-exec');
  assert(trial.includes('\n  ' + says + '\n'), trial);
  assert.match(trial, /\n\nLook first at\n  drive · the failure moved\n$/);
  await doIt('run', 'count', '--name', 'second', '--allow-exec');
  assert.deepEqual((await doIt('read', 'count')).experiments.map((q) => [q.state, q.moved]), [['current', moved]]);
  assert((await show('read', 'count', 'drive')).includes('\n' + says + '\n'));
  assert.match(await show('read', 'count'), /drive · .* · failure moved since run first\n/);
  assert((await show('handoff', 'count')).includes('\n  ' + says + '\n'));
  // The conclusion rested on the other failure, although the outcome is the same.
  assert.deepEqual((await doIt('review')).work.map((w) => [w.kind, w.reasons[0]]),
    [['finding', 'drive fails on State::skip today, and failed on State::inc when it was cited']]);
  await doIt('find', 'count', 'late', '--replace', '--on', 'drive', '--conclusion', 'The program never waits.', '--because', 'The replies say so.', '--reopen', 'The program changes.');
  assert.deepEqual((await doIt('review')).work, []);
  // The earlier run stays for this reason alone, until somebody lets it go.
  assert.deepEqual((await doIt('runs', 'count')).retained.map((r) => [r.id, r.reasons[0]]), [['first', 'Another failure of drive'], ['second', 'Result for drive']]);
  const offer = await doIt('prune', 'count', '--release', 'first');
  assert.match(print('prune', offer), /    Goes with it · Another failure of drive/);
  await doIt('prune', 'count', '--release', 'first', '--apply', offer.plan);
  assert.equal((await doIt('read', 'count')).experiments[0].moved, undefined);
  assert(!existsSync(join(root, folder, 'runs/first.json')));
});

test('a recording and a search are compared by where they fail, and never with an answer about another target', native, async (t) => {
  const { doIt, define, save, write } = fixture(t);
  const wide = counter.replace('invariants = [State::safe];', 'invariants = [State::safe, State::low];').replace('fn safe', 'fn low(self) -> Bool { self.v < 9 }\n    fn safe') + 'model other { ..count; }\n';
  const doc = define(folder, [request('history', 'trace', { trace: 'conformance/test.ndjson', observes: ['v'], expect: 'diverges' }), request('search', 'check', { expect: 'counterexample' })],
    wide.replace('self.v <= 2', 'self.v < 2'));
  const event = (action, v) => JSON.stringify({ action, state: { v } }) + '\n', begin = '{"state":{"v":0}}\n';
  write(folder + '/conformance/test.ndjson', begin + event('inc', 1) + event('inc', 7));
  await doIt('run', 'count', '--name', 'first');
  const moves = async () => (await doIt('trial', 'count')).answers.map((a) => [a.id, a.asExpected, a.moved]);
  assert.deepEqual(await moves(), [['search', true, undefined], ['history', true, undefined]]);
  write(folder + '/conformance/test.ndjson', begin + JSON.stringify({ state: { v: 9 } }) + '\n');
  write(folder + '/implementations/count.spock', wide.replace('self.v < 9', 'self.v < 2'));
  assert.deepEqual(await moves(), [['search', true, { run: 'first', was: 'State::safe', now: 'State::low' }],
    ['history', true, { run: 'first', was: 'inc', now: 'Observation 2' }]]);
  // Another target asks another question. A source given for one trial does too.
  doc.experiments[1].target = 'other';
  save(folder, doc);
  assert.equal((await moves())[0][2], undefined);
  write('once.spock', wide.replace('self.v < 9', 'self.v < 2'));
  doc.experiments[1].target = 'count';
  save(folder, doc);
  assert.equal((await doIt('trial', 'count', 'search', '--source', 'once.spock')).answers[0].moved, undefined);
});

test('observations preserve actual fields, divergence and missing coverage separately', native, async (t) => {
  const { doIt, define, write } = fixture(t);
  define(folder, [request('history', 'trace', { trace: 'conformance/test.ndjson', observes: ['v'] })]);
  const path = folder + '/conformance/test.ndjson';
  const execute = async (name, text) => {
    write(path, text);
    return (await doIt('run', '--name', name, 'count')).answers[0];
  };
  const matching = await execute('matching', '{"state":{"v":0}}\n{"state":{"v":1}}\n');
  assert.equal(matching.outcome, 'matches');
  for (const cmd of ['read', 'map', 'handoff']) {
    assert.match(print(cmd, await doIt(cmd, 'count')), /At most one model state fits a step/);
  }
  assert.deepEqual(matching.native.behavior[1].state, { v: 1 });
  const partial = await execute('partial', '{"state":{}}\n{"state":{"v":1}}\n');
  assert.equal(partial.native.outcome.kind, 'matches');
  assert.equal(partial.outcome, 'inconclusive');
  assert.deepEqual(partial.missing, ['v']);
  assert.deepEqual(events(partial.input.trace.source)[0].event.state, {});
  assert.equal(partial.native.behavior[0].state.v, 0);
  const missing = await execute('missing', '{"state":{}}\n');
  assert.equal(missing.native.outcome.kind, 'coverage');
  const bad = await execute('bad', '{"state":{"v":0}}\n{"state":{"v":2}}\n');
  assert.equal(bad.outcome, 'diverges');
  assert.equal(bad.native.outcome.line, 2);
  assert.equal(bad.native.outcome.misses[0].why.differences[0].spec, 1);
  const generated = await doIt('generate', 'count', 'history', '--steps', '4', '--seed', '5');
  assert.equal(generated.origin, 'model');
  assert.equal(events(generated.ndjson).at(-1).event.state.v, 2);
  const diff = await doIt('compare', 'count', 'history', 'count', 'history', '--left-run', 'matching', '--right-run', 'bad');
  assert.equal(diff.firstDifference.step, 2);
  assert.equal(diff.left.peakCandidates, 1);
  assert.match(print('compare', diff), /At most one model state fits a step/);
  assert.deepEqual(diff.firstDifference.fields, ['v']);
  // Two names of one experiment show the answer in use on both sides.
  assert.match(print('compare', await doIt('compare', 'count', 'history', 'count', 'history')),
    /\nBoth sides are the same answer\. Name two runs with --left-run and --right-run, or two histories with --left-path and --right-path\.\n$/);
});

test('a changed observation needs a fresh reading of unchanged limits even after a repeat', native, async (t) => {
  const { doIt, define, write, save } = fixture(t);
  const source = counter.replace('v: Nat,', 'v: Nat, attempt: Nat,').replace('v: 0 }', 'v: 0, attempt: 1 }');
  const q = request('history', 'trace', { trace: 'conformance/test.ndjson', observes: ['v'] });
  const doc = define(folder, [q], source);
  doc.subjects = [{ id: 'assumption:observer', meaning: 'The client sees only the count.' }];
  q.assumes = ['observer'];
  save(folder, doc);
  const path = folder + '/conformance/test.ndjson';
  write(path, '{"state":{"v":0}}\n');
  await doIt('run', '--name', 'count-only', 'count');
  write(path, '{"state":{"v":0,"attempt":1}}\n');
  const current = async () => (await doIt('read', 'count')).experiments[0];
  for (let i = 0; i < 2; i++) {
    const a = await doIt('run', '--name', i ? 'repeated' : 'visible', 'count');
    assert.equal(a.answers[0].outcome, 'matches');
    assert.equal((await current()).state, 'review');
    assert.match((await current()).reasons[0], /added attempt.*scope and limits with observer/);
  }
  const preview = await doIt('prune', 'count');
  const plan = await doIt('prune', 'count', '--apply', preview.plan);
  assert.deepEqual(plan.removable.map((r) => r.id), ['visible']);
  assert.equal((await current()).observationSince, 'count-only');
  doc.subjects[0].meaning = 'The client sees the count and attempt.';
  save(folder, doc);
  await doIt('confirm', 'count', 'experiment', 'history', '--because', 'The attempt is visible. The counter limit still applies.');
  assert.equal((await current()).state, 'current');
  const compared = await doIt('run', '--name', 'confirmed', 'count');
  assert((await doIt('runs', 'count')).retained.find((r) => r.id === 'repeated').reasons.includes('Review of history'));
  assert.equal((await current()).state, 'current');
  assert.equal((await current()).fieldReview.run, 'repeated');
  const result = await doIt('read', 'count', 'history');
  assert.match(print('read', result), /Observed fields reviewed in repeated · The attempt is visible/);
  await assert.rejects(doIt('prune', 'count', '--release', 'repeated'), /Review of history/);
  write(path, '{"state":{"v":0}}\n');
  await doIt('run', '--name', 'lost-field', 'count');
  assert.match((await current()).reasons[0], /lost attempt/);
  const direct = await doIt('confirm', 'count', 'experiment', 'history', '--because', 'This partial recording still measures the count.');
  const immediate = await doIt('prune', 'count');
  assert(immediate.removable.some((r) => r.id === compared.id));
  await doIt('prune', 'count', '--apply', immediate.plan);
  assert.deepEqual((await current()).confirmation, direct);
  const settled = 'Recorded comparison · history @ confirmed · matches · ' + compared.digest.slice(0, 12);
  assert(print('confirm', direct).includes(settled));
  assert(print('read', await doIt('read', 'count', 'history')).includes(settled));
  assert(print('handoff', await doIt('handoff', 'count')).includes(settled));
  await assert.rejects(doIt('run', '--name', compared.id, 'count'), /reference reserves/);
  await doIt('run', '--name', 'agreed', 'count');
  assert.equal((await current()).state, 'current');
  const { basis, ...review } = (await current()).fieldReview;
  await doIt('run', '--name', 'same-fields', 'count');
  const after = await doIt('prune', 'count');
  assert.deepEqual(after.removable.map((r) => r.id), ['agreed']);
  await doIt('prune', 'count', '--apply', after.plan);
  assert.deepEqual((await current()).fieldReview, { ...review, basis });
  await assert.rejects(doIt('run', '--name', compared.id, 'count'), /reference reserves/);
  assert.deepEqual(review.compared, [{ id: 'history', run: compared.id, digest: compared.digest, outcome: 'matches' }]);
  const f = await doIt('find', 'count', 'visibility', '--on', 'history',
    '--conclusion', 'The count alone is visible.', '--because', 'The last recording lacks the attempt.',
    '--reopen', 'The reported fields change again.');
  assert.deepEqual(f.pins[0].fieldReview, review);
  assert(print('read', await doIt('read', 'count', '--finding', 'visibility')).includes(settled));
  assert.equal(print('read', await doIt('read', 'count', 'history')).split(settled).length, 2);
  assert(print('handoff', await doIt('handoff', 'count')).includes(settled));
  assert.match(print('read', await doIt('read', 'count', '--finding', 'visibility')), /Observed fields reviewed in lost-field/);
  assert.match((await doIt('propose', 'count', 'visibility', '--layer', 'behavior')).markdown,
    /Observed fields reviewed in lost-field.*partial recording/);
});

test('a judgement about observed fields covers every later recording of them, until the conditions change', native, async (t) => {
  const { doIt, define, write, read, save } = fixture(t);
  const source = counter.replace('v: Nat,', 'v: Nat, attempt: Nat,').replace('v: 0 }', 'v: 0, attempt: 1 }');
  const q = request('history', 'trace', { trace: 'conformance/test.ndjson', observes: ['v'] });
  const doc = define(folder, [q], source), path = folder + '/conformance/test.ndjson';
  const record = async (name, ...states) => {
    write(path, states.map((state) => JSON.stringify({ state }) + '\n').join(''));
    await doIt('run', 'count', '--name', name);
    const { state, fieldReview } = (await doIt('read', 'count')).experiments[0];
    return [state, fieldReview?.run];
  };
  await record('count-only', { v: 0 });
  assert.deepEqual(await record('visible', { v: 0, attempt: 1 }), ['review', undefined]);
  await doIt('confirm', 'count', 'experiment', 'history', '--because', 'The attempt is visible. The limit still applies.');
  assert.deepEqual(await record('longer', { v: 0, attempt: 1 }, { v: 1, attempt: 1 }), ['current', 'visible']);
  // Somebody who rewrites the scope has these fields in view. The note is spent.
  save(folder, { ...doc, experiments: [{ ...q, scope: 'Three increments.' }] });
  assert.deepEqual(await record('wider', { v: 0, attempt: 1 }), ['current', undefined]);
  // A judgement that does not say what it saw settles nothing.
  save(folder, doc);
  const file = folder + '/reviews/history.json', { digest, basis, ...silent } = JSON.parse(read(file));
  write(file, sealed({ ...silent, run: 'longer', runDigest: (await doIt('read', 'count', '--run', 'longer')).digest }));
  assert.equal((await doIt('read', 'count')).experiments[0].confirmation, undefined);
});

test('a check of a saved recording says when the software has changed since, until somebody records again', native, async (t) => {
  const { root, run, define, write, doIt } = fixture(t);
  const key = 'device/forma/count', model = key + '/implementations/count.spock', recording = key + '/conformance/test.ndjson';
  define(key, [request('history', 'trace', { trace: 'conformance/test.ndjson', observes: ['v'], watch: ['src/counter.js', 'src/rules.js'] })]);
  write(recording, '{"state":{"v":0}}\n');
  write('device/src/counter.js', '// one\n');
  write('device/src/rules.js', '// one\n');
  await doIt('run', 'count', '--name', 'first');
  const text = async (...args) => {
    const { cmd, result, selection, exit } = await run(args);
    assert.equal(exit, 0, 'the recording still matches');
    return print(cmd, result, selection);
  };
  assert.doesNotMatch(await text('trial', 'count', '--strict'), /Changed since/);
  write('device/src/counter.js', '// two\n');
  const warned = /\n  Changed since run first · device\/src\/counter\.js\n  This check reads the saved recording, so it cannot see that change\. Collect a new one\./;
  assert.match(await text('trial', 'count', '--strict'), /  Same result as run first\n  Changed since/);
  assert.match(await text('trial', 'count', '--strict'), warned);
  // The model can change with the program. The recording is as old as before.
  write(model, counter + '// A second look.\n');
  assert.match(await text('trial', 'count'), warned);
  // Saving makes the answer current. That makes the warning more urgent.
  assert.match(await text('run', 'count', '--name', 'second'), warned);
  assert.match(await text('trial', 'count'), warned);
  renameSync(join(root, 'device'), join(root, 'phone'));
  assert.match(await text('trial', 'count'), /  Changed since run first · phone\/src\/counter\.js\n/);
  write(recording.replace('device', 'phone'), '{"state":{"v":0}}\n{"state":{"v":1}}\n');
  assert.doesNotMatch(await text('trial', 'count'), /Changed since/);
});

test('a judgement about a watched file is none about the fields, and one about the fields is asked for once', native, async (t) => {
  const { doIt, define, write } = fixture(t);
  const source = counter.replace('v: Nat,', 'v: Nat, attempt: Nat,').replace('v: 0 }', 'v: 0, attempt: 1 }');
  define('forma/count', [request('history', 'trace', { trace: 'conformance/test.ndjson', observes: ['v'], watch: ['src/counter.js'] })], source);
  const record = async (name, state) => {
    write('forma/count/conformance/test.ndjson', JSON.stringify({ state }) + '\n');
    await doIt('run', 'count', '--name', name);
  };
  const current = async () => (await doIt('read', 'count')).experiments[0];
  const confirm = (because) => doIt('confirm', 'count', 'experiment', 'history', '--because', because);
  write('src/counter.js', '// one\n');
  await record('first', { v: 0 });
  write('src/counter.js', '// two\n');
  await confirm('Only a log message has another name.');
  await record('second', { v: 0 });
  assert.equal((await current()).fieldReview, undefined);
  assert.deepEqual((await doIt('prune', 'count')).removable.map((r) => r.id), ['first'], 'nothing here needs that judgement');
  await record('both', { v: 0, attempt: 1 });
  assert.match((await current()).reasons[0], /Observed fields changed since run second — added attempt/);
  await confirm('The attempt is visible. The limit still applies.');
  write('src/counter.js', '// three\n');
  assert.deepEqual((await current()).reasons, ['watched file src/counter.js'], 'the fields of this recording were judged');
  // The next judgement replaces the note and keeps what it was about.
  const { compared } = await confirm('The third version logs less.');
  assert.deepEqual(compared.map((p) => p.run), ['second']);
  await record('later', { v: 0, attempt: 1 });
  assert.deepEqual([(await current()).state, (await current()).fieldReview.run], ['current', 'both']);
});

test('different recorded arguments can lead to the same observed state', native, async (t) => {
  const { doIt, define, write } = fixture(t);
  const source = 'type Worker = | A | B\n' + counter
    .replace('action inc(self)', 'action inc(self, worker: Worker)')
    .replace('fn safe(self)', 'action next(self) -> State { any w: Worker { self.inc(w) } }\n    fn safe(self)')
    .replace('next = State::inc;', 'next = State::next;');
  define(folder, ['a', 'b'].map((id) => request(id, 'trace', { trace: 'conformance/' + id + '.ndjson', observes: ['v'] })), source);
  for (const id of ['a', 'b']) {
    const step = { action: 'State::inc', args: [id.toUpperCase()], state: { v: 1 } };
    write(folder + '/conformance/' + id + '.ndjson', '{"state":{"v":0}}\n' + JSON.stringify(step) + '\n');
  }
  const run = await doIt('run', '--name', 'trace', 'count');
  assert.deepEqual(run.answers.map((a) => a.outcome), ['matches', 'matches']);
  const diff = await doIt('compare', 'count', 'a', 'count', 'b');
  assert.equal(diff.firstDifference?.step, 2);
  assert.deepEqual(diff.firstDifference.fields, []);
  assert.deepEqual(diff.firstDifference.left.args, ['A']);
  assert.deepEqual(diff.firstDifference.right.args, ['B']);
  const printed = print('compare', diff);
  assert.match(printed, /State::inc.*"A"/);
  assert.match(printed, /State::inc.*"B"/);
});

test('malformed or ambiguous observations cannot silently become different measurements', () => {
  for (const bad of ['{}', '', '{"state": "x"}', '{"state":{"v":0,"v":1}}', '{"state":{}}\ninvalid']) {
    assert.throws(() => events(bad));
  }
});

test('a drive test names the actions that no call used and the fields that no reply held', native, async (t) => {
  const { doIt, write } = driveFixture(t);
  write(folder + '/implementations/count.spock', counter.replace('v: Nat,', 'v: Nat, attempt: Nat,').replace('v: 0 }', 'v: 0, attempt: 1 }')
    .replace('    fn safe', '    action skip(self) -> State { require self.v > 9; self }\n    action next(self) -> State { any { self.inc(), self.skip() } }\n    fn safe')
    .replace('next = State::inc', 'next = State::next') + testBlock);
  await doIt('run', 'count', 'drive', '--name', 'partial', '--allow-exec');
  assert.match(print('read', await doIt('read', 'count', 'drive')), /\nActions outside coverage · State::skip\nFields outside coverage · attempt\n/);
});

test('a drive test never runs on a read, an unapproved batch or a mismatched entry', native, async (t) => {
  const { root, doIt, doc, save } = driveFixture(t);
  await doIt('read', 'count');
  buildGraph(root);
  await assert.rejects(doIt('run', '--name', 'batch', 'count'), /--allow-exec/);
  await assert.rejects(doIt('trial', 'count', 'drive'), /--allow-exec/);
  doc.experiments[1].driver = 'src/math.mjs';
  save(folder, doc);
  await assert.rejects(doIt('run', '--name', 'unclear', 'count', 'drive', '--allow-exec'), /Expected exactly/);
  assert.equal(existsSync(join(root, 'started')), false);
  assert.equal(existsSync(join(root, folder, 'runs')), false);
});

test('replay identifies the recorded runtime and arguments and uses them after a test block edit', native, async (t) => {
  const { doIt, write, read } = driveFixture(t);
  const source = folder + '/implementations/count.spock';
  const model = read(source);
  write('src/driver.mjs', driver.replace("'yes'", "JSON.stringify(process.argv.slice(2)) + '\\n'"));
  const saved = ['first setting', '--keep'];
  const withArgs = (runtime, args) => model.replace('runtime = js;',
    'runtime = ' + runtime + ';\n    args = ' + JSON.stringify(args) + ';');
  write(source, withArgs('js', saved));
  const first = await doIt('run', '--name', 'initial', 'count', 'drive', '--allow-exec');
  assert.deepEqual(first.answers[0].config.args, saved);
  const message = print('read', await doIt('read', 'count', '--run', first.id));
  assert.ok(message.includes('Driver settings · js · src/driver.mjs · arguments ' + JSON.stringify(saved)));
  const next = ['after'];
  write(source, withArgs('node', next));
  write('started', '');
  await assert.rejects(doIt('replay', 'count', 'drive'), /--allow-exec.*first setting/);
  assert.equal(read('started'), '');
  const again = await doIt('replay', 'count', 'drive', '--allow-exec');
  assert.equal(again.identical, true);
  assert.ok(again.inputChanges.includes('source implementations/count.spock'));
  assert.deepEqual(again.launch, { runtime: 'js', entry: 'src/driver.mjs', args: saved, directory: '.' });
  assert.ok(print('replay', again).includes('recorded runtime and arguments'));
  const lines = () => read('started').trim().split('\n').map((row) => JSON.parse(row));
  assert.deepEqual(lines(), Array.from({ length: again.episodes }, () => saved));
  write('started', '');
  const trial = await doIt('trial', 'count', 'drive', '--allow-exec');
  assert.equal(trial.answers[0].config.runtime, 'node');
  assert.deepEqual(lines()[0], next);
  assert.equal((await doIt('read', 'count')).runs.length, 1);
});

test('a Node driver can replay identical replies after a watched change without renewing the evidence', native, async (t) => {
  const { doIt, write } = driveFixture(t, 'node');
  const saved = await doIt('run', '--name', 'driver', 'count', 'drive', '--allow-exec');
  assert.equal(saved.answers[0].native.runtime, 'node');
  write('src/math.mjs', math + '\n');
  const replay = await doIt('replay', 'count', 'drive', '--allow-exec');
  assert.equal(replay.identical, true);
  assert.equal(replay.recordedOutcome, 'matches');
  assert.deepEqual(replay.inputChanges, ['watched file src/math.mjs']);
  assert.deepEqual(replay.observes, ['v']);
  const text = print('replay', replay);
  assert.match(text, /required fields · v/);
  assert.match(text, /Changed since recording · watched file src\/math.mjs/);
  assert.equal((await doIt('read', 'count')).experiments[1].state, 'stale');
});

test('a changed source can leave the old executable and its replies intact until a rebuild', native, async (t) => {
  const { doIt, read, root, write } = driveFixture(t, 'exec');
  // Bundle the helper into the entry so a changed source cannot affect
  // the running code until the project prepares a new executable.
  function build() {
    const entry = 'src/driver.mjs';
    write(entry, '#!/usr/bin/env node\n' + driver.replace("import { increment } from './math.mjs';", read('src/math.mjs')));
    chmodSync(join(root, entry), 0o755);
  }
  build();
  const saved = await doIt('run', '--name', 'compiled', 'count', 'drive', '--allow-exec');
  const { hash } = saved.answers[0].input.driver;
  assert.ok(print('run', saved).includes('Driver SHA-256 · ' + hash));
  write('src/math.mjs', math.replace('+ 1', '+ 2'));
  const review = await doIt('review', 'count');
  assert.match(review.work.find((w) => w.id === 'drive').action, /Rebuild/);
  const replay = () => doIt('replay', 'count', 'drive', '--allow-exec');
  const old = await replay();
  assert.equal(old.identical, true);
  assert.deepEqual(old.driver, { path: 'src/driver.mjs', hash, recordedHash: hash });
  assert.match(print('replay', old), /unchanged since recording[\s\S]*executable includes the source/);
  build();
  const next = await replay();
  assert.equal(next.identical, false);
  assert.notEqual(next.driver.hash, hash);
  assert.equal(next.driver.recordedHash, hash);
  assert.ok(print('replay', next).includes('recorded ' + hash));
  assert.deepEqual(next.inputChanges.sort(), ['driver', 'watched file src/math.mjs']);
});

test('system routes report a reproduced disagreement separately from its review state', native, async (t) => {
  const { doIt, write, doc, save, read } = driveFixture(t);
  write('forma/view.json', { format: 1 });
  write('forma/system.json', { format: 1, participants: [
    { id: 'app', name: 'Application', kind: 'component' },
    { id: 'library', name: 'Counter library', kind: 'component', within: 'app' },
  ] });
  doc.models[0].represents = 'alternative';
  Object.assign(doc.experiments[1], { program: 'library', expect: 'diverges' });
  save(folder, doc);
  write('src/math.mjs', math.replace('+ 1', '+ 2'));
  const inspect = () => doIt('system', 'app');
  assert.match(print('system', await inspect()), /Drive test of library .*unanswered/);
  await doIt('run', 'count', 'drive', '--name', 'two-steps', '--allow-exec');
  const parent = await inspect();
  const edge = parent.theories[0].via.find((v) => v.kind === 'program');
  assert.equal(edge.run, 'two-steps');
  assert.equal(edge.state, 'current');
  assert.equal(edge.outcome, 'diverges');
  assert.match(print('system', parent), /Drive test of library .*alternative.*diverges · as expected · run two-steps/);
  const starts = read('started');
  assert.equal((await doIt('index')).state, 'reused');
  write('src/math.mjs', math);
  const text = print('system', await inspect());
  assert.match(text, /Drive test of library .*stale/);
  assert.doesNotMatch(text, /diverges|two-steps/);
  assert.equal(read('started'), starts);
  await doIt('run', 'count', 'drive', '--name', 'one-step', '--allow-exec');
  assert.match(print('system', await inspect()), /matches · unexpected · run one-step/);
});

test('drive preserves literal exchanges, then replay reports the first changed reply after a fix', native, async (t) => {
  const { root, doIt, write, read } = driveFixture(t), { TMPDIR } = process.env, quoted = root + "'s work";
  // Spock names its files in a command, and a shell needs quotes around these.
  mkdirSync(quoted);
  t.after(() => { rmSync(quoted, { recursive: true }); if (TMPDIR === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = TMPDIR; });
  process.env.TMPDIR = quoted;
  write('src/math.mjs', math.replace('+ 1', '+ 2'));
  const batch = await doIt('run', '--name', 'failure', 'count', '--allow-exec');
  const failure = batch.answers[1];
  assert.equal(failure.outcome, 'diverges');
  assert.equal(failure.native.failed_seed, 0);
  assert.equal(failure.failureEpisode, 1);
  const replayOne = await doIt('replay', 'count', 'drive', '--allow-exec', '--failure');
  assert.equal(replayOne.episodes, 1);
  assert.equal(replayOne.identical, true);
  assert.equal(replayOne.recordedOutcome, 'diverges');
  assert.match(print('replay', replayOne), /repeated the saved replies from a disagreement/);
  // Another attempt of the same test agreed. Its replies say nothing about that.
  if (failure.episodes.length > 1) {
    const agreed = await doIt('replay', 'count', 'drive', '--allow-exec', '--episode', '2');
    assert.deepEqual([agreed.identical, agreed.disagreed, replayOne.disagreed], [true, false, true]);
    assert.doesNotMatch(print('replay', agreed), /disagreement/);
  }
  assert.deepEqual(replayOne.inputChanges, []);
  await assert.rejects(doIt('replay', 'count', 'drive', '--allow-exec', '--episode', '999'), /No recorded episode/);
  assert.doesNotMatch(failure.native.replay, /forma-spock-/);
  assert.equal(failure.episodes[0][1].request.action, 'State::inc');
  assert.deepEqual(failure.episodes[0][1].response.state, { v: 2 });
  const args = ['replay', 'count', 'drive', '--run', 'failure'];
  await assert.rejects(doIt(...args), /--allow-exec/);
  assert.equal((await doIt(...args, '--allow-exec')).identical, true);
  assert.equal((await doIt('impact', 'src/math.mjs')).affected[0].effect, 'rerun');
  write('src/math.mjs', math);
  assert.deepEqual((await doIt('read', 'count')).experiments.map((q) => q.state), ['current', 'stale']);
  const replay = await doIt(...args, '--allow-exec');
  assert.equal(replay.identical, false);
  assert.deepEqual(replay.changes[0].actual.state, { v: 1 });
  assert.equal((await doIt('read', 'count')).runs.length, 1);
  const fixed = (await doIt('run', '--name', 'repaired', 'count', 'drive', '--allow-exec')).answers[0];
  assert.equal(fixed.outcome, 'matches');
  assert.equal(fixed.native.seeds_run, 3);
  assert.equal(fixed.episodes.length, 3);
  const latest = await doIt('replay', 'count', 'drive', '--allow-exec');
  assert.equal(latest.recordedOutcome, 'matches');
  assert.match(print('replay', latest), /^count · drive · answer in this reading · run repaired/);
  const before = await doIt(...args, '--failure', '--allow-exec');
  assert.equal(before.run, batch.id);
  assert.equal(before.recordedOutcome, 'diverges');
  assert.equal(before.identical, false);
  assert.match(print('replay', before), /selected answer · run failure/);
  assert.ok(read('started').length > 3);
});

test('parallel conversations require a run choice before any replay, and a new driver path cannot inherit them', native, async (t) => {
  const { doIt, read, write, doc, save } = driveFixture(t);
  const run = await doIt('run', '--name', 'first-branch', 'count', 'drive', '--allow-exec');
  const other = { ...run, at: '2026-01-01T00:00:00.000Z' };
  other.id = 'second-branch';
  write(folder + '/runs/' + other.id + '.json', sealed(other));
  const before = read('started');
  const replay = ['replay', 'count', 'drive', '--allow-exec'];
  await assert.rejects(doIt(...replay), (e) =>
    e.message.includes('--run ' + run.id) && e.message.includes('--run ' + other.id));
  assert.equal(read('started'), before);
  assert.equal((await doIt(...replay, '--run', other.id)).run, other.id);
  const at = read('started');
  const next = 'src/other.mjs';
  doc.experiments[1].driver = next;
  save(folder, doc);
  write(next, driver);
  write(folder + '/implementations/count.spock', read(folder + '/implementations/count.spock').replace('src/driver.mjs', next));
  await assert.rejects(doIt(...replay, '--run', run.id), /increments with driver src\/driver.mjs.*No driver ran/);
  assert.equal(read('started'), at);
});

test('a driver changing a declared input during execution cannot install a partial batch', native, async (t) => {
  const { doIt, root, write } = driveFixture(t);
  write('src/driver.mjs', driver.replace("appendFileSync('started', 'yes')", "appendFileSync('src/math.mjs', ' ')"));
  await assert.rejects(doIt('run', '--name', 'concurrent', 'count', '--allow-exec'), /changed during execution/);
  assert.equal(existsSync(join(root, folder, 'runs')), false);
});

test('the reader refuses a mismatched drive config and keeps unobserved fields unresolved', () => {
  const input = { models: [{ file: 'f.spock' }], experiment: { target: 'count', test: 'drive', driver: 'adapter', observes: ['v'] } };
  const config = { spec: 'f.spock', name: 'drive', model: 'count', mode: 'drive', runtime: 'exec', entry: 'adapter', args: [], seeds: 1, steps: 1 };
  assert.equal(selection(input, [config]), config);
  for (const change of [{ entry: 'other' }, { mode: 'trace' }, { seeds: 0 }, { model: 'x' }, { runtime: 'cargo' }]) {
    assert.throws(() => selection(input, [{ ...config, ...change }]));
  }
  const native = { ...config, actual: 'ok', seeds_run: 1, actions_total: 1, actions_covered: 1, fields_total: 1,
    fields_covered: 0, missing_fields: ['v'], missing_actions: [] };
  const episodes = [[{ request: { op: 'reset' }, response: { state: {} } }]];
  assert.equal(readTest(input, native, config, episodes).outcome, 'inconclusive');
  assert.throws(() => readTest(input, native, config, []), /transcript/);
  assert.throws(() => readTest(input, { ...native, fields_covered: 3 }, config, episodes), /coverage/);
});

test('a shorter failure has its own line numbers, even on a passing reduction of the same length', native, async (t) => {
  const { doIt, write } = driveFixture(t);
  const model = counter.replace('    fn safe', `    action stay(self) -> State { self }
    action next(self) -> State { any { self.inc(), self.stay() } }
    fn safe`).replace('next = State::inc', 'next = State::next');
  write(folder + '/implementations/count.spock', model + testBlock);
  write('src/driver.mjs', driver.replace('else v = increment(v);', "else if (m.action === 'State::inc') v = increment(v) + 1;"));
  const batch = await doIt('run', '--name', 'after-stay', 'count', 'drive', '--allow-exec');
  const a = batch.answers[0];
  assert.equal(a.native.original_steps, 2);
  assert.equal(a.native.shrunk_steps, 1);
  assert.deepEqual(a.episodes.map((e) => e.slice(1).map((v) => v.request.action)),
    [['State::stay', 'State::inc'], ['State::stay'], ['State::inc']]);
  assert.match(print('run', batch), /reduced the failure from 2 actions to 1/);
  const read = (...args) => doIt('read', 'count', 'drive', ...args);
  const original = print('read', await read());
  assert.match(original, /original failure · 3 steps/);
  assert.match(original, /Report lines follow the shorter history.*reset at line 1/);
  assert.match(original, /matches line 2 of increments/);
  const passing = print('read', await read('--path', '2'));
  assert.match(passing, /reduction attempt · 2 steps/);
  assert.match(passing, /The original failure is in episode 1/);
});

test('a later failing seed takes focus without losing earlier runs or shrinking attempts', native, async (t) => {
  const { doIt, write } = driveFixture(t);
  write('src/driver.mjs', driver.replace('let v;', 'let v, fail;')
    .replace('v = 0;', '{ v = 0; fail = m.seed === 2; }')
    .replace('increment(v);', 'increment(v) + (fail ? 1 : 0);'));
  const answer = (await doIt('run', '--name', 'later-seed', 'count', 'drive', '--allow-exec')).answers[0];
  assert.equal(answer.native.failed_seed, 2);
  assert.equal(answer.failureEpisode, 3);
  assert.equal(answer.episodes[0][0].request.seed, 0);
  const diff = await doIt('compare', 'count', 'drive', 'count', 'drive', '--right-path', '1');
  assert.match(diff.left.path.label, /original failure/);
  assert.equal(diff.firstDifference.step, 2);
  const result = await doIt('replay', 'count', 'drive', '--failure', '--allow-exec');
  assert.equal(result.episode, 3);
  assert.equal(result.requests, answer.episodes[2].length);
  assert.equal(result.identical, true);
});

test('an observation can follow the model and violate a property on the first or a later line', native, async (t) => {
  const { doIt, define, write } = fixture(t);
  const spec = counter.replace('fn safe(self) -> Bool { self.v <= 2 }',
    'fn safe(self) -> Bool { self.v > 0 }\n    fn still(self, after: State) -> Bool { self.v == after.v }') +
    'model stationary { init = State::init; next = State::inc; step_properties = [State::still]; }\n';
  define(folder, ['count', 'stationary'].map((target) => request(target, 'trace',
    { target, trace: 'conformance/test.ndjson', observes: ['v'], expect: 'counterexample' })), spec);
  const path = folder + '/conformance/test.ndjson';
  write(path, '{"state":{"v":0}}\n{"state":{"v":1}}\n{"state":{"v":2}}\n');
  const { answers: [initial, later] } = await doIt('run', '--name', 'reachability', 'count');
  assert.match(initial.detail, /invariant State::safe at line 1/);
  assert.match(later.detail, /step property State::still at line 2/);
  for (const a of [initial, later]) {
    assert.equal(a.outcome, 'counterexample');
    assert.equal(a.asExpected, true);
    assert.equal(a.native.behavior.length, a.native.matched + 1);
    assert.ok(a.native.behavior.length < a.native.states);
  }
  const summary = await doIt('read', 'count');
  assert.match(print('read', summary), /counterexample · as expected · violates step property State::still at line 2/);
  assert.match(print('handoff', await doIt('handoff', 'count')), /invariant State::safe at line 1/);
  write(path, '{"state":{"v":0}}\n{"state":{"v":1}}\n{"state":{}}\n');
  const [partial] = (await doIt('run', 'count', 'stationary', '--name', 'missing-count')).answers;
  assert.equal(partial.outcome, 'inconclusive');
  assert.match(partial.detail, /still at line 2/);
  assert.deepEqual(partial.missing, ['v']);
  assert.match(print('review', await doIt('review', 'count')), /step property State::still at line 2/);
});

test('a drive test names what its calls never reached, and never a call that disagreed', native, async (t) => {
  const { doIt, write, doc, save } = driveFixture(t);
  const code = (coverage) => counter.replace('v: Nat, }', 'v: Nat, note: Bool, }').replace('State { v: 0 }', 'State { v: 0, note: false }')
    .replace('    fn safe', '    action close(self) -> State { require self.v > 5; Self { ..self, note: true } }\n    action next(self) -> State { any { self.inc(), self.close() } }\n    fn safe')
    .replace('next = State::inc', 'next = State::next') + testBlock.replace('coverage = strict', 'coverage = ' + coverage);
  const file = folder + '/implementations/count.spock';
  const page = async (...args) => print(args[0], await doIt(...args));
  // A strict block wants every action and every field. A match without them
  // answers for less than it was asked.
  write(file, code('strict'));
  assert.equal((await doIt('trial', 'count', 'drive', '--allow-exec')).answers[0].outcome, 'inconclusive');
  write(file, code('partial'));
  const matched = await page('run', 'count', 'drive', '--name', 'match', '--allow-exec');
  for (const text of [matched, await page('trial', 'count', 'drive', '--allow-exec'), await page('read', 'count', 'drive')]) {
    assert.match(text, /matches/);
    assert.match(text, /\nActions outside coverage · State::close\nFields outside coverage · note\n/);
  }
  // Spock counts an action as covered once a reply to it has agreed. One
  // that disagreed was reached all the same.
  doc.experiments[1].expect = 'diverges';
  save(folder, doc);
  write(file, code('partial'));
  write('src/math.mjs', math.replace('+ 1', '+ 5'));
  const wrong = await doIt('trial', 'count', 'drive', '--allow-exec');
  assert.deepEqual(wrong.answers[0].native.missing_actions, ['State::inc', 'State::close']);
  assert.match(print('trial', wrong), /\nActions outside coverage · State::close\n/);
});
