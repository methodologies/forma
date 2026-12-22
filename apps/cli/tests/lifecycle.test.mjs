import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { buildGraph } from '../../../library/src/explore/graph.mjs';
import { print } from '../src/print.mjs';
import { basis } from '../../../library/src/inputs.mjs';
import { sealed } from '../../../library/src/record/json.mjs';
import { counter, fixture, native, request } from './fixture.mjs';

const finding = ['find', 'delivery', 'keep-the-key', '--on', 'once,retry,forget',
  '--conclusion', 'Keep one key through retries.', '--because', 'Forgetting it permits two changes.',
  '--reopen', 'The retry interval or the lifetime of the key changes.'];

test('confirmations locate the selected area while sealed records keep local IDs', native, async (t) => {
  const { run, read, root, doIt } = fixture(t);
  const base = ['--area', 'client app/forma'];
  const show = ({ cmd, result, selection }) => print(cmd, result, selection);
  assert.match(show(await run([...base, 'init', 'delivery', '--example'])), /Try it · forma --project \. trial 'client app\/delivery'/);
  assert.match(show(await run([...base, 'review'])), /forma --project \. trial 'client app\/delivery' once/);
  assert.match(show(await run([...base, 'run', '--name', 'lost-reply', 'delivery'])), /Run lost-reply · client app\/delivery/);
  const saved = await run([...base, ...finding]);
  assert.match(show(saved), /^Saved client app\/forma\/delivery\/findings\/keep-the-key.json/);
  assert.equal(saved.result.theory, 'delivery');
  const { proposal } = buildGraph(root).theories[0].findings[0];
  assert.equal(proposal.layers.length, 5);
  for (const { name, command, heading } of proposal.layers) {
    assert.equal(command, `forma --project . propose --layer ${name} 'client app/delivery' keep-the-key`);
    const draft = await doIt('propose', '--layer', name, 'client app/delivery', 'keep-the-key');
    assert.equal(heading + proposal.body, draft.markdown);
  }
  assert.deepEqual(saved.result, JSON.parse(read('client app/forma/delivery/findings/keep-the-key.json')));
});

test('a batch records exact inputs and a finding pins histories, including a fault', native, async (t) => {
  const { doIt, root, read, write, run } = fixture(t);
  // The first theory makes its folder a project. Name that file too,
  // because it belongs in the same commit.
  const first = await doIt('init', 'delivery', '--example');
  assert.equal(first.view, 'forma/view.json');
  assert.match(print('init', first), /\nCreated forma\/view\.json, which marks the root of this project\n/);
  await assert.rejects(doIt(...finding), /Record a run/);
  const result = await doIt('run', '--name', 'lost-reply', 'delivery');
  assert.equal(result.answers.length, 3);
  assert.deepEqual(result.answers.map((a) => a.outcome), ['no-counterexample', 'witness', 'counterexample']);
  assert.ok(result.answers.every((a) => a.asExpected));
  assert.equal(result.answers[0].input.models[0].source, read('forma/delivery/designs/delivery.spock'));
  const [binding] = result.answers[0].input.subjects[0].bindings;
  const lines = read('forma/delivery/designs/delivery.spock').split('\n');
  assert.deepEqual(binding.lines, [lines.findIndex((line) => line.includes(binding.term)) + 1]);
  const saved = await doIt(...finding);
  assert.ok(saved.pins.every((p) => !('basis' in p)));
  assert.deepEqual(saved.pins.map((p) => p.digest), [result.digest, result.digest, result.digest]);
  await assert.rejects(doIt(...finding), /--replace/);
  const diff = await doIt('compare', 'delivery', 'retry', 'delivery', 'forget');
  assert.equal(diff.comparable, true);
  assert.deepEqual(diff.firstDifference.fields, ['seen']);
  assert.equal(diff.firstDifference.step, 2);
  const absent = await doIt('compare', 'delivery', 'once', 'delivery', 'forget');
  assert.equal(absent.comparable, false);
  assert.equal(absent.firstDifference, null);
  assert.match(print('compare', absent), /At least one answer has no recorded history/);
  const proposal = await doIt('propose', 'delivery', 'keep-the-key', '--layer', 'behavior', '--text', 'One change per request.');
  // The reasoning argues for the conclusion, so other words cannot replace it.
  const { conclusion } = (await doIt('read', 'delivery')).findings[0];
  assert(proposal.markdown.includes('\nOne change per request.\n\n## Conclusion\n\n' + conclusion + '\n\n## Reasoning\n'), proposal.markdown);
  assert.match(proposal.markdown, /One change per request/);
  assert.match(proposal.markdown, /run lost-reply · counterexample/);
  // An owner reads what happened, not only what the outcome is called.
  assert.deepEqual(proposal.histories.map((h) => [h.id, h.label, h.steps]), [
    ['once', 'Under test', []],
    ['retry', 'Under test', ['Initial state', 'Server::apply', 'Server::lose_reply', 'Server::apply']],
    ['forget', 'Expected to fail', ['Initial state', 'Server::apply', 'Server::lose_reply', 'Server::apply']],
  ]);
  assert.match(proposal.markdown, /What happened\n\n1\. Initial state\n2\. Server::apply\n/);
  assert.match(proposal.markdown, /\n- Assumes — The server can recognise[^\n]*\n  Fails when — A retry can arrive after the key expires/);
  // A handoff carries the exact property to somebody without the source.
  const given = await doIt('handoff', 'delivery'), [handed] = given.experiments;
  // It also says which statement its author expected to see refuted.
  assert.match(print('handoff', given), /^forget [^\n]*\n(?: {4}[^\n]*\n)* {2}Expected to fail · The server applies the change at most once even/m);
  assert.deepEqual(handed.checked.map((d) => [d.name, d.kinds, d.text.split('(')[0]]), [['Server::at_most_once', ['invariant'], 'fn at_most_once']]);
  assert.equal(existsSync(join(root, 'intent')), false);
  assert.equal((await run(['review', '--strict'])).exit, 0);
  const before = buildGraph(root);
  assert.deepEqual(buildGraph(root), before);
  await doIt('run', '--name', 'repeated', 'delivery', 'once');
  assert.notEqual(buildGraph(root).generation, before.generation);
  const t2 = await doIt('read', 'delivery');
  assert.equal(t2.findings[0].state, 'current');
  assert.equal((await run(['review', '--strict'])).exit, 0);
  assert.equal(t2.findings[0].pins[0].run, result.id);
  // The same outcome can cover a different property. Keep the old
  // citation open for review even after another matching repetition.
  const next = t2.runs.at(-1);
  next.answers[0].properties[0].name = 'Another::property';
  unlinkSync(join(root, 'forma/delivery/runs/' + next.id + '.json'));
  write('forma/delivery/runs/repeated.json', sealed(next));
  const latest = await doIt('run', '--name', 'agreed', 'delivery', 'once');
  const revised = await doIt('read', 'delivery');
  assert.match(revised.findings[0].reasons[0], /different evidence/);
  const { proposal: pending } = buildGraph(root).theories[0].findings[0];
  assert.match(pending.body, /Reconsider the evidence first.*different evidence/);
  assert.equal(pending.layers[1].heading + pending.body,
    (await doIt('propose', 'delivery', 'keep-the-key', '--layer', 'assurance')).markdown);
  assert.deepEqual(t2.experiments.map((q) => q.run), [next.id, result.id, result.id]);
  assert.equal((await run(['review', '--strict'])).exit, 1);
  assert.match((await doIt('propose', 'delivery', 'keep-the-key', '--layer', 'assurance')).markdown, /Reconsider/);
  await doIt(...finding, '--replace');
  assert.equal((await run(['review', '--strict'])).exit, 0);
  assert.equal((await doIt('handoff', 'delivery')).findings[0].evidence[0].run, latest.id);
  assert.deepEqual(await doIt('read', 'delivery', '--run', 'lost-reply'), result);
});

test('a build label records provenance while reporting and protocol changes affect the result', native, async (t) => {
  const { doIt, write, read } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const run = await doIt('run', '--name', 'original', 'delivery');
  const path = 'forma/delivery/runs/' + run.id + '.json';
  const install = (edit) => {
    const copy = structuredClone(run);
    edit(copy, copy.answers[0]);
    write(path, sealed(copy));
  };
  install((record) => { record.build = '0.3.1+123456abcdef'; });
  const previous = read(path);
  assert.deepEqual((await doIt('review')).work, []);
  assert.equal(read(path), previous);
  install((_, a) => { a.outcome = 'counterexample'; });
  const report = (await doIt('review')).work;
  assert.equal(report.length, 1);
  assert.equal(report[0].state, 'stale');
  assert.match(report[0].reasons[0], /interprets the saved report differently/);
  install((_, a) => { a.native.model = 'other'; });
  assert.match((await doIt('review')).work[0].reasons[0], /cannot verify/);
  install((_, a) => { a.basis = basis(a.input, { spock: a.version, protocol: 2 }); });
  assert.deepEqual((await doIt('review')).work[0].reasons, ['execution protocol']);
  for (const omit of [
    (a) => { delete a.basis.run.protocol; },
    (a) => { delete a.input.experiment; },
    (a) => { delete a.input.experiment.statement; },
  ]) {
    install((_, a) => omit(a));
    await assert.rejects(doIt('read', 'delivery', '--run', 'original'), /Invalid experiment or execution protocol/);
  }
});

test('a partial checkout reserves cited runs and a different run with the same name cannot answer a finding', native, async (t) => {
  const { doIt, read, write, root } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await doIt('init', 'delivery', '--area', 'other/forma', '--example');
  const original = await doIt('run', '--name', 'baseline', 'forma/delivery');
  await doIt('--area', 'forma', ...finding);
  const file = 'forma/delivery/runs/' + original.id + '.json';
  const before = read(file);
  unlinkSync(join(root, file));
  const fresh = await doIt('run', '--name', 'fresh', 'forma/delivery', 'once');
  assert.equal(fresh.id, 'fresh');
  await assert.rejects(doIt('run', 'forma/delivery', '--name', 'baseline'), /reserves/);
  assert.equal(existsSync(join(root, file)), false);
  const other = await doIt('run', '--name', 'baseline', 'other/forma/delivery', 'once');
  const parallel = 'forma/delivery/runs/' + other.id + '.json';
  write(parallel, read('other/' + parallel));
  const invalid = await doIt('read', 'forma/delivery');
  assert.equal(invalid.findings[0].state, 'reopen');
  assert.ok(invalid.findings[0].pins.every((p) => !p.available));
  assert.match(print('read', invalid), /once @ baseline · missing or changed/);
  const map = await doIt('map', 'forma/delivery');
  assert.ok(map.theories[0].findings[0].evidence.every((p) => !p.available));
  assert.match(print('map', map), /once @ baseline · missing or changed/);
  const handoff = await doIt('handoff', 'forma/delivery');
  assert.match(print('handoff', handoff), /keep-the-key \[reopen\]/);
  assert.match(print('handoff', handoff), /once @ baseline · missing or changed/);
  const draft = await doIt('propose', 'forma/delivery', 'keep-the-key', '--layer', 'behavior');
  assert.match(draft.markdown, /cited answer unavailable/);
  assert.ok(draft.histories.every((h) => !h.available && !h.scope && !h.outcome));
  write(file, before);
  const [restored] = (await doIt('read', 'forma/delivery')).findings;
  assert.ok(restored.pins.every((p) => p.available));
  assert.deepEqual(restored.reasons, []);
  assert.equal(restored.state, 'current');
});

test('one changed assumption or watched implementation preserves a model search but reopens relevant conclusions', native, async (t) => {
  const { doIt, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const doc = JSON.parse(read('forma/delivery/vocabulary.json'));
  doc.subjects.find((s) => s.id === 'assumption:retention').dependsOn = ['assumption:time'];
  doc.subjects.push({ id: 'assumption:time', meaning: 'Retries stay within one hour.', watch: ['src/timer.js'] });
  write('forma/delivery/vocabulary.json', doc);
  write('src/timer.js', 'timeout = 1');
  await doIt('run', '--name', 'timer', 'delivery');
  await doIt(...finding);
  const affected = await doIt('impact', 'src/timer.js');
  assert.deepEqual(affected.affected.map((v) => v.experiment), ['once', 'retry']);
  assert.ok(affected.affected.every((a) => a.effect === 'review' && a.findings.includes('keep-the-key')));
  write('src/timer.js', 'timeout = 2');
  const t1 = await doIt('read', 'delivery');
  assert.deepEqual(t1.experiments.map((q) => q.state), ['review', 'review', 'current']);
  assert.equal(t1.experiments[0].outcome, 'no-counterexample');
  assert.match(t1.findings[0].reasons[0], /timer.js/);
  write('src/timer.js', 'timeout = 1');
  assert.deepEqual((await doIt('review')).work, []);
  doc.subjects.at(-1).meaning = 'Retries stay within two hours.';
  write('forma/delivery/vocabulary.json', doc);
  assert.match((await doIt('review')).work[0].reasons.join(' '), /assumption:time/);
  await assert.rejects(doIt(...finding, '--replace'), /once needs a judgement first. See forma .*review, then confirm/);
  await doIt('run', '--name', 'two-hours', 'delivery');
  assert.equal((await doIt('read', 'delivery')).findings[0].state, 'reopen');
});

test('a changed model locates the first edit against the last run and preserves the previous answers', native, async (t) => {
  const { doIt, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const file = 'forma/delivery/designs/delivery.spock';
  const model = read(file);
  const { id } = await doIt('run', '--name', 'before-edit', 'delivery');
  const before = read('forma/delivery/runs/' + id + '.json');
  const from = model.split('\n').find((s) => s.includes('attempts < 2'));
  const after = from.replace('< 2', '< 3');
  write(file, model.replace(from, after));
  const reading = await doIt('read', 'delivery');
  const first = reading.experiments[0].sourceChanges[0];
  assert.deepEqual(first, { ref: 'forma/delivery#service', path: file, previousPath: file,
    line: model.split('\n').indexOf(from) + 1, before: from, after });
  assert.equal(print('read', reading).split('First source change').length, 2);
  assert.ok(reading.experiments.every((q) => q.state === 'stale' && q.previous === id));
  write(file, model.trimEnd());
  const end = (await doIt('read', 'delivery')).experiments[0].sourceChanges[0];
  assert.notEqual(end.before, end.after);
  write(file, model + '// ' + 'x'.repeat(9000));
  const long = (await doIt('read', 'delivery')).experiments[0].sourceChanges[0];
  assert.ok(long.after.length <= 150 && long.after.endsWith('…'));
  write(file, model);
  assert.ok((await doIt('read', 'delivery')).experiments.every((q) => !q.sourceChanges && q.run === id));
  assert.equal(read('forma/delivery/runs/' + id + '.json'), before);
});

test('reverting model inputs recovers the matching run, and removed experiments leave evidence readable', native, async (t) => {
  const { doIt, save, read, write, root } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const file = 'forma/delivery/designs/delivery.spock';
  const original = read(file);
  const first = await doIt('run', '--name', 'original', 'delivery');
  await doIt(...finding);
  write(file, '// Commentary\n' + original);
  assert.deepEqual((await doIt('read', 'delivery')).experiments.map((q) => q.state), ['stale', 'stale', 'stale']);
  await doIt('run', '--name', 'updated', 'delivery', 'once');
  write(file, original);
  assert.equal((await doIt('read', 'delivery')).experiments[0].run, first.id);
  for (const entry of readdirSync(join(root, 'forma/delivery/analysis'))) {
    unlinkSync(join(root, 'forma/delivery/analysis', entry));
  }
  unlinkSync(join(root, 'forma/delivery/vocabulary.json'));
  save('forma/delivery', { format: 4, title: 'A change after a lost reply' });
  assert.match((await doIt('read', 'delivery')).findings[0].reasons[0], /missing/);
  write('forma/delivery/theory.json', '{');
  unlinkSync(join(root, file));
  assert.equal((await doIt('read', 'delivery', '--run', 'original')).answers[0].input.models[0].source, original);
});

test('temporary variation, failed batch and writer contention leave no new run', native, async (t) => {
  const { doIt, write, read, root } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const folder = join(root, 'forma/delivery');
  const before = readdirSync(folder);
  // Another source owes nothing to the roles of the declared one.
  const theory = JSON.parse(read('forma/delivery/theory.json'));
  theory.models[0].variants = { forget: 'fault' };
  write('forma/delivery/theory.json', theory);
  write('variant.spock', read('forma/delivery/designs/delivery.spock').replace('self.changes <= 1', 'self.changes <= 0').replace('model forget', 'model other'));
  const trial = await doIt('trial', 'delivery', 'once', '--source', 'variant.spock');
  assert.equal(trial.answers[0].outcome, 'counterexample');
  assert.equal(trial.answers[0].asExpected, false);
  assert.equal((await doIt('trial', 'delivery', 'once', '--target', 'forget')).answers[0].outcome, 'counterexample');
  const path = 'forma/delivery/analysis/forget.json';
  const damaged = JSON.parse(read(path));
  damaged.target = 'absent';
  write(path, damaged);
  await assert.rejects(doIt('run', '--name', 'missing-input', 'delivery'), /absent/);
  assert.deepEqual(readdirSync(folder), before);
  write('forma/delivery/.write.lock', 'another process');
  await assert.rejects(doIt('run', '--name', 'busy', 'delivery', 'once'), /Another writer/);
  assert.equal(existsSync(join(folder, 'runs')), false);
});

test('a changed seal is visible in review and does not hide healthy theories', native, async (t) => {
  const { doIt, write, read } = fixture(t);
  await doIt('init', 'delivery', '--example');
  assert.equal('view' in await doIt('init', 'second'), false);
  const first = await doIt('run', '--name', 'initial', 'delivery', 'once');
  const path = 'forma/delivery/runs/' + first.id + '.json';
  write(path, read(path).replace('no-counterexample', 'counterexample'));
  await assert.rejects(doIt('read', 'delivery'), /digest/);
  const all = await doIt('read');
  assert.equal(all.theories.length, 1);
  assert.equal(all.theories[0].name, 'second');
  assert.match(all.issues[0].reasons[0], /digest/);
});

test('cross-area refinement binds the actual native mapping and tracks the imported assumptions', native, async (t) => {
  const { doIt, define, write, save } = fixture(t);
  const base = define('forma/count', [], counter.replace('model count', 'spec count').replace(/^    (invariants|deadlock).*$/gm, ''), 'specifications/count.spock');
  base.subjects = [{ id: 'assumption:bound', meaning: 'Two calls at most.' }];
  base.models[0].assumes = ['bound'];
  save('forma/count', base);
  const against = 'forma/count#main';
  const refinement = { against, spec: 'count', via: 'Impl::view', preserves: 'The count.', hides: 'The internal name.' };
  const source = `use count {}
struct Impl { n: Nat, }
impl Impl {
    action init() -> Impl { Impl { n: 0 } }
    action inc(self) -> Impl { require self.n < 2; Self { ..self, n: self.n + 1 } }
    fn view(self) -> count::State { count::State { v: self.n } }
}
model detail {
    init = Impl::init;
    next = Impl::inc;
    refines = [count::count via Impl::view];
    deadlock = false;
}
`;
  const folder = 'editor/forma/detailed';
  const doc = { format: 4, title: 'A renamed counter',
    models: [{ id: 'main', file: 'designs/detail.spock', meaning: 'Renamed state', imports: [against] }],
    experiments: [request('compatible', 'refine', { target: 'detail', refinement })] };
  save(folder, doc);
  write(folder + '/designs/detail.spock', source);
  const run = await doIt('run', '--name', 'bound', 'detailed', '--area', 'editor/forma');
  const answer = run.answers[0];
  assert.deepEqual(answer.input.models.map((m) => m.file), ['designs/detail.spock', 'specifications/count.spock']);
  assert.equal(answer.outcome, 'no-counterexample');
  base.subjects[0].meaning = 'A new interpretation.';
  save('forma/count', base);
  const q = (await doIt('read', 'detailed')).experiments[0];
  assert.equal(q.state, 'review');
  assert.match(q.reasons[0], /assumption:bound/);
  assert.equal((await doIt('impact', 'forma/count/specifications/count.spock')).affected[0].effect, 'rerun');
  assert.deepEqual((await doIt('impact', 'forma/count/theory.json')).affected.map((v) => [v.theory, v.effect]), [[folder, 'review']]);
  const term = await doIt('subject', 'assumption:bound');
  const imports = [{ theory: folder, experiments: ['compatible'] }];
  assert.deepEqual(term.meanings[0].consumers, imports);
  assert.deepEqual(term.meanings[0].experiments, []);
  assert.match(print('subject', term), /Used in editor\/detailed · compatible/);
  const map = await doIt('map');
  assert.deepEqual(map.subjects[0].meanings[0].consumers, imports);
  assert.ok(map.files.some((f) => f.path === 'forma/count/vocabulary.json'));
  const change = await doIt('impact', 'forma/count/vocabulary.json', '--area', 'editor/forma');
  assert.deepEqual(change.affected.map((row) => [row.theory, row.effect]), [[folder, 'review']]);
  write(folder + '/designs/detail.spock', source.replace('n + 1', 'n + 2'));
  const mismatch = (await doIt('run', '--name', 'mismatch', 'detailed')).answers[0];
  assert.equal(mismatch.outcome, 'counterexample');
  assert.equal(mismatch.native.outcome.name, 'refines count::count via Impl::view');
  refinement.via = 'Impl::different';
  save(folder, doc);
  await assert.rejects(doIt('run', '--name', 'invalid', 'detailed'), /did not lower/);
  base.models[0].imports = [folder + '#main'];
  save('forma/count', base);
  await assert.rejects(doIt('run', '--name', 'cycle', 'detailed'), /cycle/);
  assert.match((await doIt('impact', 'forma/count/specifications/count.spock')).unresolved[0].reason, /cycle/);
});

test('human and agent handoffs identify inherited properties and fairness on the selected model', native, async (t) => {
  const { doIt, define } = fixture(t);
  const code = counter.replace('    fn safe', '    fn finishes() -> Temporal { eventually(fn(s: State) { s.v == 2 }) }\n    fn safe') + [
    'model progress {',
    '    ..count;',
    '    fairness = [weakly_fair(State::inc)];',
    '    properties = [State::finishes];',
    '}',
  ].join('\n');
  define('forma/fair', [request('progress', 'check', { target: 'progress' })], code);
  const answer = (await doIt('run', '--name', 'fair', 'fair')).answers[0];
  assert.equal(answer.outcome, 'no-counterexample');
  assert.deepEqual(answer.properties, [
    { name: 'State::safe', kind: 'invariant' },
    { name: 'State::finishes', kind: 'liveness · eventually' },
  ]);
  assert.deepEqual(answer.fairness, [{ action: 'State::inc', kind: 'weak' }]);
  const experiment = (await doIt('handoff', 'fair')).experiments[0];
  assert.deepEqual(experiment.properties, answer.properties);
  assert.deepEqual(experiment.fairness, answer.fairness);
});
