// Each row is the smallest mistake that a refusal exists for. A refusal
// has to name the mistake and leave every file as it was. The rows come
// from an audit that took each refusal out and looked for a test that
// noticed.
import assert from 'node:assert/strict';
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { readAccount } from '../../../library/src/accounts/read.mjs';
import { bridge } from '../../../library/src/checks/driver.mjs';
import { readTest, readTrace } from '../../../library/src/checks/observations.mjs';
import { readProject } from '../../../library/src/index.mjs';
import { nearest } from '../../../library/src/intent.mjs';
import { discover, install, shellArgument } from '../../../library/src/project.mjs';
import { jsonText, sealed } from '../../../library/src/record/json.mjs';
import { savedRuns } from '../../../library/src/work.mjs';
import { command } from '../src/commands.mjs';
import { print } from '../src/print.mjs';
import { runSpock, temporary } from '../../../library/src/checks/spock.mjs';
import { fixture, native, repository, request } from './fixture.mjs';

const examples = join(import.meta.dirname, '../../../examples');
const files = (root) => Object.fromEntries(readdirSync(root, { recursive: true })
  .filter((path) => statSync(join(root, path)).isFile() && !path.includes('.index')).map((path) => [path, readFileSync(join(root, path), 'utf8')]));

test('a line the command cannot follow is refused with the form it wants, and nothing is written', async (t) => {
  const { root, doIt, run } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const before = files(root);
  for (const [args, reason] of [
    [['nonsense'], /Unknown command “nonsense”\. See forma help/],
    [['help', 'nonsense'], /Unknown command nonsense/],
    [['read', 'delivery', 'once', 'again'], /^Use forma read \[THEORY/],
    [['subject'], /^Use forma subject TYPE:ID/],
    [['keep', 'delivery', 'lost-reply', '--because', '  '], /--because needs a value/],
    [['guide', 'nonsense'], /Choose a guide topic — first, first-model, words/],
    [['--area', 'forma', 'root'], /A root owns its areas/],
    [['trial', 'delivery', 'once', 'retry', '--target', 'forget'], /Choose one experiment for the trial variation/],
    [['trial', 'delivery', 'once', '--target', 'two words'], /Give a Spock target name/],
    [['impact', ''], /Supply a non-empty file path/],
    [['properties', 'server/once'], /Use forma --project \. properties COMPONENT/],
    [['impact'], /Use forma --project \. impact FILE outside a Git worktree/],
    [['root', 'x'.repeat(70000)], /Choose a shorter project title/],
  ]) {
    await assert.rejects(run(args), (error) => { assert.match(error.message, reason, args.join(' ').slice(0, 80)); return true; });
  }
  assert.deepEqual(files(root), before);
});

test('replay repeats one recorded conversation, and says when there is none', async (t) => {
  const { root, doIt } = fixture(t);
  cpSync(join(examples, 'reminders/forma'), join(root, 'forma'), { recursive: true });
  for (const path of ['src', 'tests', 'intent', 'prototype']) cpSync(join(examples, 'reminders', path), join(root, path), { recursive: true });
  const one = ['replay', 'attempts', 'one-call', '--run', 'retry-after-stop'];
  await assert.rejects(doIt(...one, '--failure', '--episode', '1'), /Choose --episode or --failure/);
  await assert.rejects(doIt('replay', 'attempts', 'driver', '--failure', '--allow-exec'), /no recorded failing seed/);
  await assert.rejects(doIt('replay', 'attempts', 'duplicate', '--allow-exec'), /Replay needs a recorded drive test/);
  await assert.rejects(doIt('compare', 'attempts', 'driver', 'attempts', 'one-call', '--left-path', '99'), /No history 99 for driver/);
});

// Some mistakes stop the whole definition. Others block the experiment
// that depends on them, and the rest stays readable.
async function refusal(doIt) {
  try { await doIt('read', 'delivery', 'once'); } catch (error) { return error.message; }
  return (await doIt('review')).work.flatMap((item) => item.reasons ?? []).join('\n');
}

// Change one thing in the starter and read it. `at` is the file to change.
const vocabulary = 'vocabulary.json', header = 'theory.json', once = 'analysis/once.json', retry = 'analysis/retry.json';
const first = (doc) => doc.subjects[0];
const mistakes = [
  ['a control that is only a word', retry, (q) => { q.control = 'witness'; }, /retry\.control must be an object/],
  ['a term without a type', vocabulary, (doc) => { first(doc).id = 'one-change'; }, /Invalid subject ID “one-change”\. Use a typed name/],
  ['an operation that does not exist', once, (q) => { q.operation = 'guess'; }, /analysis\/once\.json requires check or prove/],
  ['a control of an unknown kind', retry, (q) => { q.control.kind = 'maybe'; }, /A control needs a witness or fault/],
  ['a control with an expectation of its own', retry, (q) => { q.expect = 'witness'; }, /has its own expectation/],
  ['terms that depend on each other', vocabulary, (doc) => {
    doc.subjects.push({ id: 'state:a', meaning: 'A.', dependsOn: ['state:b'] }, { id: 'state:b', meaning: 'B.', dependsOn: ['state:a'] });
    first(doc).dependsOn = ['state:a'];
  }, /Subject dependency cycle through state:/],
  ['variants as a list', header, (doc) => { doc.models[0].variants = ['forget']; }, /variants must map Spock target names to interpretations/],
  ['an import with two marks', header, (doc) => { doc.models[0].imports = ['forma/other#main#more']; }, /Use a full theory path in “forma\/other#main#more”/],
  ['an import from a theory that is not there', header, (doc) => { doc.models[0].imports = ['forma/other#main']; }, /Missing theory forma\/other imported by forma\/delivery/],
  ['a component word without a component', vocabulary, (doc) => { doc.subjects.push({ id: 'state:seen', meaning: 'Seen.', refersTo: 'server' }); }, /Use COMPONENT\/TYPE:ID in state:seen\.refersTo/],
  ['a state that refers to an action', vocabulary, (doc) => { doc.subjects.push({ id: 'state:seen', meaning: 'Seen.', refersTo: 'server/action:see' }); }, /state:seen must refer to a component term of the same kind/],
  ['a binding over two lines', vocabulary, (doc) => { first(doc).bindings[0].term = 'fn\nat_most_once'; }, /needs a single-line binding term/],
  ['an import of its own model by a full address', header, (doc) => { doc.models[0].imports = ['forma/delivery#service']; }, /Write service in service\.imports for a model of this theory/],
  ['an import of a model that is not in that theory', header, async (doc, { doIt }) => {
    doc.models[0].imports = ['forma/other#nothing'];
    await doIt('init', 'other');
  }, /Unknown model forma\/other#nothing/],
  ['a target that the source does not declare', once, (q) => { q.target = 'deliver'; }, /No model deliver in forma\/delivery\/designs\/delivery\.spock, the target of once/],
  ['a role for a target that the source does not declare', header, (doc) => { doc.models[0].variants = { Forget: 'fault' }; }, /No model Forget in forma\/delivery\/designs\/delivery\.spock, named in the variants of service/],
  ['a role in a model that no experiment uses', header, (doc) => { doc.models.push({ ...doc.models[0], id: 'spare', variants: { Forget: 'fault' } }); },
    /No model Forget in forma\/delivery\/designs\/delivery\.spock, named in the variants of spare/],
  ['a target that only a comment still names', once, (q, { read, write }) => {
    const design = 'forma/delivery/designs/delivery.spock';
    write(design, read(design) + '/*\nmodel gone { ..delivery; }\n*/\n');
    q.target = 'gone';
  }, /No model gone in forma\/delivery\/designs\/delivery\.spock, the target of once/],
  ['a title over two lines', header, (doc) => { doc.title = 'One\nTwo'; }, /title needs a single line of text/],
  ['a binding to a file the experiment never reads', vocabulary, (doc) => { first(doc).bindings[0].file = 'designs/other.spock'; }, /once does not use designs\/other\.spock bound by property:one-change/],
  ['an entry that no component has', once, (q) => { q.examines = ['server/nothing']; }, /Missing or invalid server\/nothing/],
  ['a comparison with a model that is not imported', once, (q) => {
    Object.assign(q, { operation: 'refine', refinement: { against: 'service', spec: 'delivery', via: 'Server::visible', preserves: 'All.', hides: 'None.' } });
  }, /refinement\.against must name a direct import/],
];
for (const [name, at, change, reason] of mistakes) test('a definition is refused for ' + name, async (t) => {
  const f = fixture(t), { root, read, write, doIt } = f;
  await doIt('init', 'delivery', '--example');
  const path = 'forma/delivery/' + at, doc = JSON.parse(read(path));
  const next = await change(doc, f) ?? doc;
  // A refinement belongs in another folder than the check it started as.
  if (next.operation === 'refine') rmSync(join(root, path));
  write(next.operation === 'refine' ? path.replace('analysis', 'refinements') : path, next);
  assert.match(await refusal(doIt), reason);
});

// The next rows need a project with an account and an Intent collection.
function reminders(t) {
  const f = fixture(t);
  for (const path of ['forma', 'src', 'tests', 'intent', 'prototype']) {
    cpSync(join(examples, 'reminders', path), join(f.root, path), { recursive: true, filter: (from) => !from.endsWith('/.index') });
  }
  const change = (path, edit) => { const doc = JSON.parse(f.read(path)); f.write(path, edit(doc) ?? doc); };
  const reasons = async () => (await f.doIt('review')).work.flatMap((item) => item.reasons ?? []).join('\n');
  return { ...f, change, reasons };
}
const snooze = 'forma/components/scheduler/behaviours/snooze.json', system = 'forma/system.json';
const promised = 'behavior:snoozed-reminder-comes-back-once';
const pointers = [
  ['a check that names a whole address', snooze, (doc) => { doc.intent[0].check = promised + ':once-after-ten-minutes'; }, /Give the local Check ID within behavior:snoozed/],
  ['a description that names one Check', snooze, (doc) => { doc.intent[0].relationship = 'described-by'; }, /A description points to a record\. Omit check/],
  ['one reference given twice', snooze, (doc) => { doc.intent.push({ ...doc.intent[0] }); }, /Duplicate Intent reference for behaviour\/snooze/],
  ['a record that is not an address', snooze, (doc) => { doc.intent[0].record = 'snoozing'; }, /Give the local Check ID within snoozing/],
  ['a record that is not an address, on its own', snooze, (doc) => { doc.intent[0] = { record: 'snoozing', relationship: 'realises' }; }, /Invalid Intent record snoozing/],
  ['a record that does not exist', snooze, (doc) => { doc.intent[0] = { record: 'behavior:nothing-here', relationship: 'realises' }; }, /No Intent record behavior:nothing-here in the project root\./],
  ['a Check that does not exist', snooze, (doc) => { doc.intent[0].check = 'nothing-here'; }, /No Check behavior:snoozed-reminder-comes-back-once:nothing-here/],
  ['a landmark that is a commitment', system, (doc) => { doc.participants[2].intent[0].record = promised; }, /Use a Blueprint or Description ID for system context/],
  ['a landmark that does not exist', system, (doc) => { doc.participants[2].intent[0].record = 'blueprint:nothing-here'; }, /Missing Intent record blueprint:nothing-here/],
  ['a participant nobody declared', snooze, (doc) => { doc.participants = ['persn']; }, /Unknown participants entry “persn”/],
  ['a word that the vocabulary lacks', snooze, (doc) => { doc.uses = ['state:gone']; }, /Unknown snooze\.uses entry “state:gone”/],
  ['a word that rests on one the vocabulary lacks', 'forma/components/scheduler/vocabulary.json', (doc) => { doc.subjects[0].dependsOn = ['state:gone']; }, /Unknown entity:occurrence\.dependsOn entry “state:gone”/],
  ['an origin nobody defined', 'forma/components/scheduler/properties/one-request.json', (doc) => { doc.origin = 'guess'; }, /Use hypothesis, observation, constraint or requirement for origin/],
  ['a participant of an unknown kind', system, (doc) => { doc.participants[2].kind = 'robot'; }, /scheduler needs kind component, actor or external/],
  ['a landmark given twice', system, (doc) => { doc.participants[2].intent.push({ ...doc.participants[2].intent[0] }); }, /Duplicate Intent reference for scheduler/],
  ['a system in another format', system, (doc) => { doc.format = 2; }, /Use format 1 in system\.json/],
  ['saved words that belong to another component', 'forma/components/queue/intent.json', () => null, /Wrong Intent context at forma\/components\/queue\/intent\.json/],
];
for (const [name, at, edit, reason] of pointers) test('review names ' + name, async (t) => {
  const { change, read, write, reasons } = reminders(t);
  if (edit.length) change(at, edit);
  else write(at, read('forma/components/scheduler/intent.json'));
  assert.match(await reasons(), reason);
});

test('a Check link names one Check that exists in a readable collection', async (t) => {
  const { read, write, doIt } = reminders(t);
  const link = (key) => doIt('link', 'attempts', key, '--on', 'driver', '--because', 'The driver meets this case.', '--limits', 'One case.');
  await assert.rejects(link('nothing'), /Give a full Check ID from forma --project \. checks/);
  await assert.rejects(link(promised + ':nothing-here'), /No Check behavior:snoozed-reminder-comes-back-once:nothing-here in the project root\. Run forma --project \. checks --intent-root \./);
  await assert.rejects(doIt('context', 'prototype', '--save'), /This component has no Intent references/);
  const record = 'intent/behavior/snoozed-reminder-comes-back-once.md';
  write(record, read(record).replace('**Fails when.**', '**Fails when**'));
  await assert.rejects(link(promised + ':once-after-ten-minutes'), /snoozed-reminder-comes-back-once/);
});

test('a folder of experiments holds regular files with a lower-case extension, and nothing else is guessed at', async (t) => {
  const { root, doIt, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const said = async (path, make, reason) => {
    make(join(root, 'forma/delivery', path));
    await assert.rejects(doIt('read', 'delivery'), reason);
    rmSync(join(root, 'forma/delivery', path), { recursive: true, force: true });
  };
  await said('refinements', (path) => writeFileSync(path, ''), /refinements must be a folder/);
  await said('analysis/twice.json', (path) => mkdirSync(path), /analysis\/twice\.json must be a regular file/);
  await said('analysis/twice.JSON', (path) => writeFileSync(path, '{}'), /analysis\/twice\.JSON needs a lower-case \.json extension/);
  write('forma/delivery/vocabulary.json', { subjects: [], words: [] });
  await assert.rejects(doIt('read', 'delivery'), /The vocabulary may contain subjects and transitions/);
});

test('a driver that stops in the middle of a replay is reported at the request it left unanswered', async (t) => {
  const { doIt, write } = reminders(t);
  write('forma/attempts/conformance/driver.mjs', 'process.exit(0);\n');
  await assert.rejects(doIt('replay', 'attempts', 'one-call', '--run', 'retry-after-stop', '--allow-exec'), /Driver stopped at episode 1, request 1/);
});

test('a comparison with Git needs Git, and a filter it can switch off', async (t) => {
  const { root, doIt, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const git = repository(root);
  git('add', '-A');
  git('commit', '-qm', 'One');
  write('forma/delivery/analysis/once.json', { ...JSON.parse(readFileSync(join(root, 'forma/delivery/analysis/once.json'), 'utf8')), scope: 'One.' });
  assert.deepEqual((await doIt('impact')).affected.map((v) => v.experiment), ['once']);
  await assert.rejects(doIt('impact', '--base', 'nowhere'), /nowhere/);
  git('config', 'filter.a=b.clean', 'cat');
  await assert.rejects(doIt('impact'), /Cannot disable a Git filter/);
  const { PATH } = process.env;
  t.after(() => { process.env.PATH = PATH; });
  process.env.PATH = join(root, 'empty');
  await assert.rejects(doIt('impact'), /Cannot read Git changes\. Supply paths to forma --project \. impact/);
});

// Begin with reports that Spock really wrote. Each change makes one of
// them about something else, or contradict itself.
const saved = (run, id) => JSON.parse(readFileSync(join(examples, 'reminders/forma/attempts/runs', run + '.json'), 'utf8')).answers.find((a) => a.id === id);
test('a report about a recording has to be about this model, this file and every line of it', () => {
  const { input, native: report } = saved('same-requests', 'after-snooze');
  assert.equal(readTrace(input, report).outcome, 'matches');
  for (const other of [{ version: 2 }, { spec: 'queue.spock' }, { model: 'just_once' }, { trace: 'retry.ndjson' }, { outcome: { kind: 'fine' } }]) {
    assert.throws(() => readTrace(input, { ...report, ...other }), /malformed or mismatched observation report/, JSON.stringify(other));
  }
  for (const other of [{ matched: 3 }, { matched: 1 }, { states: 3 }, { most: -1 }, { behavior: report.behavior.slice(1) },
    { behavior: report.behavior.map((step) => ({ ...step, line: 9 })) }, { coverage: { ...report.coverage, missing_fields: 'occurrence' } },
    { outcome: { kind: 'diverges', line: 2, misses: [] } }, { outcome: { kind: 'step_property', name: '', line: 2 } }]) {
    assert.throws(() => readTrace(input, { ...report, ...other }), /inconsistent history or coverage/, JSON.stringify(other).slice(0, 80));
  }
});

test('a report about a driven program has to be about this test, and the seed that failed has to be in the transcript', () => {
  const { input, native: report, config, episodes } = saved('retry-after-stop', 'one-call');
  assert.equal(readTest(input, report, config, episodes).outcome, 'diverges');
  for (const other of [{ name: 'store' }, { model: 'requests' }, { entry: 'other.mjs' }, { mode: 'trace' }]) {
    assert.throws(() => readTest(input, { ...report, ...other }, config, episodes), /mismatched test report/, JSON.stringify(other));
  }
  assert.throws(() => readTest(input, { ...report, actual: 'error', detail: 'The adapter crashed.' }, config, episodes), /The adapter crashed/);
  assert.throws(() => readTest(input, { ...report, failed_seed: 77 }, config, episodes), /transcript omits the failing seed/);
});

test('a name that is taken, a file that is missing and a conclusion that is not there are each said plainly', async (t) => {
  const { root, doIt, run, write } = reminders(t);
  await assert.rejects(doIt('init', 'attempts'), /forma\/theories\/attempts already exists|attempts/);
  await assert.rejects(doIt('trial', 'attempts', 'duplicate', '--source', 'missing.spock'), /No regular file at missing\.spock/);
  write('large.spock', ' '.repeat(4 * 1024 * 1024 + 1));
  await assert.rejects(doIt('trial', 'attempts', 'duplicate', '--source', 'large.spock'), /large\.spock exceeds 4194304 bytes/);
  await assert.rejects(run(['--project', join(root, 'large.spock'), 'areas']), /Repeated option|No project directory/);
  await assert.rejects(command(['--project', join(root, 'large.spock'), 'areas'], root), /No project directory at/);
  await assert.rejects(doIt('propose', 'attempts', 'nothing', '--layer', 'behavior'), /No finding nothing in forma\/attempts/);
  await assert.rejects(doIt('propose', 'attempts', 'same-requests', '--layer', 'nothing'), /Select --layer behavior/);
});

test('a run cannot be kept for two different reasons', async (t) => {
  const { doIt, read, write } = reminders(t);
  const path = 'forma/attempts/runs/retry-after-stop.json';
  const { digest, ...run } = JSON.parse(read(path));
  const kept = sealed({ ...run, keep: 'It shows the retry.' });
  write(path, jsonText(kept));
  write('forma/attempts/contrasts/retry-after-stop.json', jsonText(sealed({ format: 1, theory: 'attempts', kind: 'contrasts', id: 'retry-after-stop',
    at: run.at, runDigest: kept.digest, because: 'It shows something else.' })));
  await assert.rejects(doIt('runs', 'attempts'), /Two reasons for .*Restore the original records/);
});

test('a temporary folder that would split the search path of a tool is refused before the tool starts', async (t) => {
  const { root, doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const { TMPDIR, FORMA_SPOCK } = process.env;
  t.after(() => {
    for (const [name, value] of Object.entries({ TMPDIR, FORMA_SPOCK })) if (value === undefined) delete process.env[name]; else process.env[name] = value;
  });
  mkdirSync(join(root, 'one:two'));
  Object.assign(process.env, { TMPDIR: join(root, 'one:two'), FORMA_SPOCK: '/bin/sh' });
  await assert.rejects(doIt('trial', 'delivery'), /absolute temporary directory without a path-list separator/);
});

test('a driver that cannot answer is reported in its own words, and nothing is saved', native, async (t) => {
  const { doIt, write } = reminders(t);
  const driver = 'forma/attempts/conformance/driver.mjs', one = ['trial', 'attempts', 'one-call', '--allow-exec'];
  write(driver, 'throw new Error("The store is locked.");\n');
  await assert.rejects(doIt(...one), (error) => {
    assert.match(error.message, /driver exited before responding\. The driver wrote · [\s\S]*Error: The store is locked\./);
    return true;
  });
  write(driver, 'process.exit(3);\n');
  await assert.rejects(doIt(...one), /driver exited before responding$/);
  write(driver, 'process.stdout.write("ready\\n"); setInterval(() => {}, 1000);\n');
  await assert.rejects(doIt(...one), /invalid JSON `ready`/);
  assert.deepEqual((await doIt('runs', 'attempts')).retained.map((r) => r.id), ['retry-after-stop', 'same-requests']);
});

test('a judgement is refused when it names nothing, contradicts itself or has nothing to judge', async (t) => {
  const { root, doIt } = reminders(t);
  const before = files(root);
  const words = ['--conclusion', 'C.', '--because', 'B.', '--reopen', 'R.'];
  const find = (name, ...args) => ['find', 'attempts', name, '--on', 'possibilities', ...words, ...args];
  const link = 'behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes';
  for (const [args, reason] of [
    [['find', 'attempts', 'new', '--on', 'nothing', ...words], /forma\/attempts has no experiment “nothing”/],
    [find('new', '--replace'), /No existing finding new to replace/],
    [find('new', '--clear-judgements'), /Use --clear-judgements with --replace/],
    [find('same-requests', '--replace', '--clear-judgements', '--supports', 'scheduler/one-request'), /Use --clear-judgements on its own/],
    [find('new', '--from', 'forma/attempts#same-requests', '--clear-from'), /Choose --from or --clear-from/],
    [['confirm', 'attempts', 'opinion', 'same-requests', '--because', 'B.'], /Choose experiment, finding or link/],
    [['confirm', 'attempts', 'finding', 'same-requests', '--intent-root', '.', '--because', 'B.'], /Use --intent-root only with a link/],
    [['confirm', 'attempts', 'finding', 'same-requests', '--because', 'B.'], /No open review for finding same-requests/],
    [['confirm', 'attempts', 'link', link, '--because', 'B.'], /This link has no open review/],
    [['compare', 'attempts', 'driver', 'attempts', 'one-call', '--left-run', 'same-requests'], /No recorded answer for driver in run same-requests/],
    [['run', 'attempts', 'duplicate', '--name', 'same-requests'], /Run same-requests already exists/],
    [['trial', 'attempts', 'nothing'], /forma\/attempts has no experiment “nothing”/],
    [['trial', 'attempts', 'duplicate', 'snoozed', '--target', 'just_once'], /Choose one experiment for the trial variation/],
  ]) await assert.rejects(doIt(...args), (error) => { assert.match(error.message, reason, args.join(' ')); return true; });
  assert.deepEqual(files(root), before);
});

test('a conclusion cannot be confirmed without its evidence', async (t) => {
  const { root, doIt } = reminders(t);
  rmSync(join(root, 'forma/attempts/runs/same-requests.json'));
  await assert.rejects(doIt('confirm', 'attempts', 'finding', 'same-requests', '--because', 'It still holds.'), /Restore missing evidence before confirming this finding/);
});

test('nothing is tied to an experiment that is blocked, and nothing recorded again without a recorder', async (t) => {
  const { root, doIt } = reminders(t);
  await assert.rejects(doIt('observe', 'attempts', 'duplicate', '--allow-exec'), /duplicate has no recorder\. Declare one on a trace experiment\./);
  rmSync(join(root, 'forma/attempts/implementations/requests.spock'));
  const words = ['--conclusion', 'C.', '--because', 'B.', '--reopen', 'R.'];
  await assert.rejects(doIt('find', 'attempts', 'new', '--on', 'possibilities', ...words), /^Error: possibilities is blocked\. No regular file at forma\/attempts\/implementations\/requests\.spock\. Declared in /);
});

test('a conclusion whose cited outcome has turned has to be written again', native, async (t) => {
  const { doIt, define, read, write } = fixture(t);
  define('forma/count', [request('safe', 'check')]);
  await doIt('run', 'count', '--name', 'before');
  await doIt('find', 'count', 'bound', '--on', 'safe', '--conclusion', 'The value stays at two.', '--because', 'The guard stops it.', '--reopen', 'The guard changes.');
  const model = 'forma/count/implementations/count.spock';
  write(model, read(model).replace('require self.v < 2', 'require self.v < 3'));
  await doIt('run', 'count', '--name', 'after');
  await assert.rejects(doIt('confirm', 'count', 'finding', 'bound', '--because', 'It looks the same.'), /A cited outcome changed\. Revisit the conclusion with forma --project \. find --replace/);
});

test('project code waits for permission before anything else in the batch, and again where it would start', async (t) => {
  const { root, doIt } = reminders(t);
  const { FORMA_SPOCK } = process.env;
  t.after(() => { if (FORMA_SPOCK === undefined) delete process.env.FORMA_SPOCK; else process.env.FORMA_SPOCK = FORMA_SPOCK; });
  // With no tool at all, the first experiment would fail for that reason.
  delete process.env.FORMA_SPOCK;
  await assert.rejects(doIt('trial', 'attempts'), /runs project code.*--allow-exec/);
  await assert.rejects(runSpock(root, root, { experiment: { operation: 'test' } }), /runs project code.*--allow-exec/);
  // A Node inside the project could be the project's own program.
  await assert.rejects(temporary(dirname(realpathSync(process.execPath)), () => assert.fail('must not start')), /trusted Node installation outside the project/);
});

test('a sealed record that contradicts its own contents is refused, whoever sealed it', async (t) => {
  const { doIt, read, write } = reminders(t);
  const reseal = (path, edit) => {
    const { digest, ...record } = JSON.parse(read(path));
    edit(record);
    write(path, jsonText(sealed({ ...record, digest: '' })));
  };
  const run = 'forma/attempts/runs/retry-after-stop.json', original = read(run);
  reseal(run, (record) => { record.answers[0].basis.meaning.experiment = '0'.repeat(64); });
  await assert.rejects(doIt('read', 'attempts'), /Run retry-after-stop has a mismatched basis for duplicate/);
  write(run, original);
  // A runtime Forma does not know is never started from a record.
  reseal(run, ({ answers }) => { const a = answers.find((v) => v.id === 'one-call'); a.config.runtime = a.native.runtime = 'cargo'; });
  await assert.rejects(doIt('replay', 'attempts', 'one-call', '--run', 'retry-after-stop', '--allow-exec'), /Unsupported driver configuration/);
  write(run, original);
  const [link] = readdirSync(join(import.meta.dirname, '../../../examples/reminders/forma/attempts/links'));
  reseal('forma/attempts/links/' + link, (record) => { record.check = 'behavior:other:check'; });
  await assert.rejects(doIt('read', 'attempts'), /The saved Check key for behavior:other:check is inconsistent/);
});

test('a new theory never takes a folder that somebody already uses', async (t) => {
  const { root, doIt, write } = fixture(t);
  await doIt('root', 'A shop');
  write('forma/sales/notes.md', 'Somebody started here.\n');
  const before = files(root);
  await assert.rejects(doIt('init', 'sales'), /forma\/sales already exists\. Choose a new theory ID/);
  assert.deepEqual(files(root), before);
  assert.deepEqual(readdirSync(join(root, 'forma')).filter((name) => name.startsWith('.creating')), []);
});

test('Git that cannot answer is quoted, and the way around it is named', async (t) => {
  const { root, doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  repository(root)('add', '-A');
  writeFileSync(join(root, '.git/index'), 'junk');
  await assert.rejects(doIt('impact'), /Cannot read Git changes\. .*index.*\nSupply one or more paths to forma --project \. impact/);
  // A repository that Git refuses to read is a repository all the same.
  writeFileSync(join(root, '.git/config'), '[core\n');
  await assert.rejects(doIt('impact'), /Cannot read Git changes\. fatal: bad config [^\n]*config\nSupply one or more paths/);
  // Only the words of Git tell the two apart, and it may speak another language.
  const { PATH } = process.env;
  t.after(() => { process.env.PATH = PATH; });
  mkdirSync(join(root, 'bin'));
  writeFileSync(join(root, 'bin/git'), '#!/bin/sh\n[ "$LC_ALL" = C ] && echo "fatal: not a git repository (or any of the parent directories): .git" >&2 || echo "fatal: Kein Git-Repository" >&2\nexit 128\n', { mode: 0o755 });
  process.env.PATH = join(root, 'bin');
  await assert.rejects(doIt('impact'), /Use forma --project \. impact FILE outside a Git worktree/);
});

test('a reading of components older than the files asks for a new one', (t) => {
  const { root } = reminders(t);
  const { system } = readProject(root).map, address = 'scheduler/one-request';
  assert.equal(readAccount(discover(root), system, 'property', address).evidence[0].theory, 'forma/attempts');
  renameSync(join(root, 'forma/attempts'), join(root, 'forma/tries'));
  assert.throws(() => readAccount(discover(root), system, 'property', address), /The investigation moved\. Refresh the index with forma index --rebuild/);
  assert.throws(() => readAccount(discover(root), system, 'property'), /Use forma property COMPONENT\/ID/);
  // An owner is looked for upwards, and never past the top.
  assert.throws(() => nearest({ root }, dirname(root)), /The Intent owner is outside this project/);
});

test('a cleanup planned from an older view of the project removes nothing', native, async (t) => {
  const { root, doIt, define, read, write } = fixture(t);
  define('forma/first', [request('safe', 'check')]);
  define('forma/second', [request('safe', 'check')], undefined, 'implementations/total.spock');
  const header = JSON.parse(read('forma/second/theory.json'));
  header.models[0].imports = ['forma/first#main'];
  write('forma/second/theory.json', header);
  await doIt('run', 'second', '--name', 'one');
  write('forma/second/implementations/total.spock', read('forma/second/implementations/total.spock') + '// The same.\n');
  await doIt('run', 'second', '--name', 'two');
  await doIt('run', 'second', '--name', 'three');
  // The view was taken while another theory was away.
  renameSync(join(root, 'forma/first'), join(root, 'away'));
  const project = discover(root), theory = project.select('second');
  const { plan, removable } = savedRuns(project, theory);
  assert.deepEqual(removable, []);
  renameSync(join(root, 'away'), join(root, 'forma/first'));
  assert.notDeepEqual(savedRuns(discover(root), theory).removable, []);
  assert.throws(() => savedRuns(project, theory, { apply: plan }), /The evidence changed\. Inspect the cleanup again/);
  assert.deepEqual(readdirSync(join(root, 'forma/second/runs')).sort(), ['one.json', 'three.json', 'two.json']);
});

test('a record too large to be read back is never written', async (t) => {
  const { root, doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const theory = discover(root).select('delivery');
  assert.throws(() => install(theory, 'runs', 'large', { answers: 'x'.repeat(128 * 1024 * 1024) }), /Run exceeds 128 MiB\. Record fewer experiments at once/);
  assert(!existsSync(join(root, 'forma/delivery/runs')));
  // Saved Intent words have a limit of their own.
  const f = reminders(t);
  const { path, claim } = (await f.doIt('context', 'scheduler')).references.find((r) => r.current?.claim).current;
  const opening = claim.split(' ').slice(0, 3).join(' ');
  f.write(path, f.read(path).replace(opening, opening + ' ' + 'x'.repeat(4 * 1024 * 1024)));
  const saved = 'forma/components/scheduler/intent.json', before = f.read(saved);
  await assert.rejects(f.doIt('context', 'scheduler', '--save'), /Intent context exceeds 4 MiB/);
  assert.equal(f.read(saved), before);
});

test('the exchanges of a driver have to exist, stay readable and begin with a reset', async (t) => {
  const { root, write } = fixture(t);
  write('driver.mjs', '');
  write('work/.keep', '');
  const work = join(root, 'work'), log = join(work, 'exchanges.ndjson');
  const saved = await bridge(work, root, root, { runtime: 'node', entry: 'driver.mjs', args: [] });
  await assert.rejects(saved.read(), /Missing or oversized driver transcript/);
  const line = (op) => JSON.stringify({ request: { op }, response: { state: {} } }) + '\n';
  writeFileSync(log, line('step') + line('reset'));
  await assert.rejects(saved.read(), /Driver transcript must begin with reset/);
  writeFileSync(log, line('reset') + line('step') + line('reset'));
  assert.deepEqual((await saved.read()).map((episode) => episode.length), [2, 1]);
  writeFileSync(log, line('reset') + ' '.repeat(16 * 1024 * 1024));
  await assert.rejects(saved.read(), /Missing or oversized driver transcript/);
});

test('a tool that answers without a history gives no suggestion', native, async (t) => {
  const { root, doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const { FORMA_SPOCK } = process.env;
  t.after(() => { process.env.FORMA_SPOCK = FORMA_SPOCK; });
  // Outside the project, as a tool has to be.
  const tool = join(realpathSync(fixture(t).root), 'spock');
  writeFileSync(tool, `#!/usr/bin/env node
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2), done = spawnSync(${JSON.stringify(FORMA_SPOCK)}, args, { encoding: 'utf8' });
const silent = args[0] === 'trace' && args[1] === 'gen' ? JSON.stringify({ ...JSON.parse(done.stdout), traces: [] }) : done.stdout;
process.stdout.write(silent); process.stderr.write(done.stderr); process.exitCode = done.status;
`, { mode: 0o755 });
  process.env.FORMA_SPOCK = tool;
  await assert.rejects(doIt('generate', 'delivery', 'once'), /Spock could not generate a single history/);
  assert.deepEqual(readdirSync(join(root, 'forma/delivery')).filter((name) => name === 'runs'), []);
});

test('a damaged record is named, and stops a run before the tools start and not after the answers are saved', async (t) => {
  const { root, doIt, read, write } = reminders(t);
  const link = 'forma/attempts/links/' + readdirSync(join(root, 'forma/attempts/links'))[0];
  const { FORMA_SPOCK } = process.env;
  t.after(() => { if (FORMA_SPOCK === undefined) delete process.env.FORMA_SPOCK; else process.env.FORMA_SPOCK = FORMA_SPOCK; });
  delete process.env.FORMA_SPOCK;
  write(link, read(link) + ' ');
  const before = files(root);
  await assert.rejects(doIt('run', 'attempts', 'duplicate', '--name', 'again'), (error) => error.message.startsWith(link + ' has changed. Its digest does not hold.'));
  assert.deepEqual(files(root), before);
  write(link, '{"format":1,');
  assert.match((await doIt('review')).work[0].reasons[0], new RegExp('^' + link.replaceAll('.', '\\.') + ' is damaged\\. .* Restore the original file from version control\\.$'));
});

test('a file that the system refuses to open is named by its place in the project', { skip: process.getuid?.() === 0 && 'root can open every file' }, async (t) => {
  const { root, doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const file = 'forma/delivery/designs/delivery.spock';
  chmodSync(join(root, file), 0);
  const [work] = (await doIt('review')).work;
  assert.match(work.reasons.join(' '), /Cannot read forma\/delivery\/designs\/delivery\.spock\. EACCES\./);
  assert.ok(!JSON.stringify(await doIt('review')).includes(root), 'the path of this machine stays here');
  // Intent reads its own files. What the system says about them passes here.
  const f = reminders(t), record = 'intent/discipline/js-async/errors-never-swallowed.md';
  chmodSync(join(f.root, record), 0);
  assert.match(await f.reasons(), /Cannot open intent\/discipline\/js-async\/errors-never-swallowed\.md\. EACCES\./);
  await assert.rejects(f.doIt('checks'), (error) => error.message === 'Cannot open ' + record + '. EACCES.');
  f.close('intent');
  await assert.rejects(f.doIt('checks'), (error) => error.message === 'Cannot open intent. EACCES.');
});

// Forma has words of its own for a lock that is held and for an ID with
// links elsewhere. Any other failure keeps the words it came with.
test('a failure that is not the expected one is passed on in its own words', { skip: process.getuid?.() === 0 && 'root can write everywhere' }, async (t) => {
  const { root, doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await assert.rejects(doIt('handoff', 'behavior:nothing-here:nothing'), /^Error: No Intent collection at [^.]*\([^)]*\)\.$/);
  const folder = join(root, 'forma/delivery');
  chmodSync(folder, 0o555);
  try { await assert.rejects(doIt('keep', 'delivery', 'nothing', '--because', 'It stays useful.'), /^Error: EACCES: /); }
  finally { chmodSync(folder, 0o755); }
});

test('an experiment in a folder Forma does not read is named, and nothing else beside a theory is', async (t) => {
  const { root, doIt, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  write('forma/delivery/data/sizes.json', { small: 1 });
  write('forma/delivery/notes.json', '{ not even JSON');
  const lost = async () => (await doIt('review')).work.filter((w) => w.kind === 'theory');
  assert.deepEqual(await lost(), []);
  write('forma/delivery/analyses/fault.json', read('forma/delivery/analysis/forget.json'));
  write('forma/delivery/stray.json', read('forma/delivery/analysis/once.json'));
  // Beside its own model is the likeliest wrong place.
  write('forma/delivery/designs/once.json', read('forma/delivery/analysis/once.json'));
  const [work] = await lost();
  assert.deepEqual([work.state, work.reasons], ['open', ['analyses/fault.json', 'designs/once.json', 'stray.json'].map((path) =>
    'Forma does not read forma/delivery/' + path + ', which looks like an experiment.')]);
  assert.equal(work.action, 'Move it into analysis/, refinements/ or conformance/.');
  // The index has to notice the file as well.
  assert.ok((await doIt('view', 'review')).groups.flatMap((g) => g.items).some((v) => JSON.stringify(v).includes('analyses/fault.json')));
  rmSync(join(root, 'forma/delivery/analyses'), { recursive: true });
  for (const path of ['stray.json', 'designs/once.json']) rmSync(join(root, 'forma/delivery', path));
  assert.deepEqual(await lost(), []);
});

test('a variation owes nothing to the words bound to the line it leaves out', native, async (t) => {
  const { doIt, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const design = 'forma/delivery/designs/delivery.spock', source = read(design);
  write('variant.spock', source.replace('const REMEMBER = true;', 'const REMEMBER = false;'));
  const { answers: [once] } = await doIt('trial', 'delivery', 'once', '--source', 'variant.spock');
  assert.equal(once.outcome, 'counterexample');
  assert.deepEqual(once.input.subjects.find((s) => s.id === 'assumption:retention').bindings, []);
  // The design itself still has to hold the line.
  write(design, source.replace('const REMEMBER = true;', 'const REMEMBER = false;'));
  await assert.rejects(doIt('trial', 'delivery', 'once'), /Lost binding for assumption:retention\. Cannot find “const REMEMBER = true;” in designs\/delivery\.spock/);
});

test('a missing tool is announced with the way to get it, and a wrong path with what it holds', async (t) => {
  const { doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const { FORMA_SPOCK } = process.env;
  t.after(() => { if (FORMA_SPOCK === undefined) delete process.env.FORMA_SPOCK; else process.env.FORMA_SPOCK = FORMA_SPOCK; });
  delete process.env.FORMA_SPOCK;
  await assert.rejects(doIt('trial', 'delivery', 'once'), /Set FORMA_SPOCK to the absolute path .* Install the tool with forma-toolchain\. See forma guide toolchain\./);
  process.env.FORMA_SPOCK = '/no/such/spock';
  await assert.rejects(doIt('trial', 'delivery', 'once'), /It holds “\/no\/such\/spock”\./);
});

test('a reader that stops early ends the command without a complaint', async (t) => {
  const { root } = reminders(t);
  const cli = join(import.meta.dirname, '../src/cli.mjs');
  const quoted = [process.execPath, cli, '--project', root].map(shellArgument).join(' ');
  const { stdout, stderr } = spawnSync('sh', ['-c', quoted + ' read occurrences --json | head -c 20'], { encoding: 'utf8' });
  assert.equal(stdout.length, 20);
  assert.equal(stderr, '');
});

test('a target counts wherever Spock finds it, and only there', async (t) => {
  const { doIt, define, save, write } = fixture(t);
  const file = 'forma/counts/designs/count.spock';
  const doc = define('forma/counts', [request('one', 'check')], 'model count { } model weak { }', 'designs/count.spock');
  doc.models[0].variants = { weak: 'fault' };
  save('forma/counts', doc);
  const reasons = async () => (await doIt('review')).work.filter((w) => w.state === 'blocked').map((w) => w.kind + ' · ' + w.reasons.join(' '));
  // It need not begin its line.
  assert.deepEqual(await reasons(), []);
  // One comment can hold another. Everything up to the outer end is gone.
  write(file, '/* An earlier design.\n/* It had a note. */\nmodel count { }\n*/\nmodel weak { }\n// model count { }\n');
  assert.deepEqual(await reasons(), ['experiment · No model count in forma/counts/designs/count.spock, the target of one.']);
  write(file, 'model count { } /* /* model weak { } */ model weak { } */\n');
  assert.deepEqual(await reasons(), ['experiment · No model weak in forma/counts/designs/count.spock, named in the variants of main.',
    'model · No model weak in forma/counts/designs/count.spock, named in the variants of main.']);
  // A long comment costs a reading no more than its length.
  write(file, '// A line of an earlier version that somebody has kept.\n'.repeat(20_000) + 'fn aside() -> Bool { true }\nmodel count { } model weak { }\n');
  const before = performance.now();
  assert.deepEqual(await reasons(), []);
  assert.ok(performance.now() - before < 5000, 'the time grows with the length of the comment alone');
});

test('a name with a type is refused with the name it should be', async (t) => {
  const { doIt, define } = fixture(t);
  const refusal = async (names) => {
    define('forma/counts', [request('one', 'check', { examines: names })]);
    return (await doIt('review')).work[0].reasons[0];
  };
  assert.match(await refusal(['property:limit']), /Unknown name “property:limit” in one\.examines\. Write limit, without the type\.$/);
  assert.match(await refusal(['assumption:limit']), /Unknown name “assumption:limit” in one\.examines\. Use the bare name of a local property, or COMPONENT\/ID\.$/);
});

test('a text that nobody can see is none', async (t) => {
  const { doIt, define, save } = fixture(t);
  const doc = define('forma/counts', [request('one', 'check', { assumes: ['silent'] })]);
  const said = async (failsWhen) => {
    save('forma/counts', { ...doc, subjects: [{ id: 'assumption:silent', meaning: 'Nobody speaks.', failsWhen }] });
    return (await doIt('review')).work[0].reasons[0];
  };
  for (const [name, text] of Object.entries({ 'zero width space': '\u200b', 'variation selector': '\ufe0f', 'grapheme joiner': '\u034f', 'filler letter': '\u3164', 'empty braille cell': '\u2800' })) {
    assert.match(await said(text), /failsWhen needs text\./, name);
  }
  assert.doesNotMatch(await said('Somebody speaks.'), /needs text/);
});

test('a field that is missing is not quoted as a word somebody wrote', async (t) => {
  const { root, doIt, define, save, write } = fixture(t);
  const said = async (change) => {
    const doc = define('forma/counts', [request('one', 'check')]);
    change(doc, doc.experiments[0]);
    save('forma/counts', doc);
    const reasons = (await doIt('review')).work.flatMap((w) => w.reasons).join(' ');
    rmSync(join(root, 'forma/counts'), { recursive: true });
    return reasons;
  };
  const refine = (missing) => (doc, q) => {
    doc.models.push({ ...doc.models[0], id: 'plain' });
    doc.models[0].imports = ['plain'];
    const refinement = { against: 'plain', spec: 'grows', via: 'State::up', preserves: 'The count.', hides: 'Nothing.', [missing]: undefined };
    doc.experiments = [{ ...q, id: 'two', operation: 'refine', refinement }];
  };
  for (const [change, words] of [
    [(doc, q) => { delete q.model; }, 'one.model needs text.'], [(doc, q) => { delete q.target; }, 'one.target needs text.'],
    [(doc) => { delete doc.models[0].id; }, 'Every entry in models needs an id.'],
    [(doc) => { doc.subjects = [{ meaning: 'A term.' }]; }, 'Every entry in subjects needs an id.'],
    [refine('spec'), 'two.refinement.spec needs text.'], [refine('via'), 'two.refinement.via needs text.'],
  ]) assert.ok((await said(change)).endsWith(' — ' + words), words);
  write('forma/system.json', { format: 1, participants: [{ kind: 'component', name: 'Counter' }] });
  assert.ok((await doIt('review')).work.some((w) => w.reasons[0] === 'Every entry in participants needs an id.'));
});

test('a term without a type is told a name that the same file accepts', async (t) => {
  const { doIt, write, read } = fixture(t);
  await doIt('init', 'delivery', '--example');
  write('forma/system.json', { format: 1, participants: [{ kind: 'component', id: 'server', name: 'Server' }] });
  write('forma/components/server/behaviours/change.json', { title: 'Change', description: 'It changes.' });
  // A component keeps its properties and assumptions in folders of their own.
  for (const [file, advice, others] of [['forma/delivery/vocabulary.json', 'assumption:retention', JSON.parse(read('forma/delivery/vocabulary.json')).subjects],
    ['forma/components/server/vocabulary.json', 'state:due', []]]) {
    const reasons = async (id) => {
      write(file, { subjects: [...others.filter((s) => s.id !== id), { id, meaning: 'Due.' }] });
      return (await doIt('review')).work.filter((w) => w.state === 'blocked').flatMap((w) => w.reasons).join('\n');
    };
    assert.ok((await reasons('due')).includes(`Invalid subject ID “due”. Use a typed name such as ${advice}.`), file);
    assert.equal(await reasons(advice), '', file);
  }
});
