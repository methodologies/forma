import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { cpSync, readFileSync } from 'node:fs';
import { fixture, native } from './fixture.mjs';
import { command } from '../src/commands.mjs';
import { projectReader, readProject } from '../../../library/src/index.mjs';
import { print } from '../src/print.mjs';
import { runCache } from '../../../library/src/record/history.mjs';

test('the live history cache retains a bounded subset without evicting it on every pass', () => {
  const load = (theory, name) => readFileSync(new URL('../../../examples/reminders/forma/' + theory + '/runs/' + name + '.json', import.meta.url));
  const a = load('attempts', 'retry-after-stop'), b = load('occurrences', 'worker-restart');
  const begin = runCache(Math.max(a.length, b.length));
  const first = begin();
  const one = first(a, 'attempts');
  const two = first(b, 'occurrences');
  const second = begin();
  assert.equal(second(a, 'attempts'), one);
  assert.notEqual(second(b, 'occurrences'), two);
  const third = begin();
  const kept = third(b, 'occurrences');
  const fourth = begin();
  assert.equal(fourth(b, 'occurrences'), kept);
  assert.notEqual(fourth(a, 'attempts'), one);
});

test('a reusable reading retains only immutable verified runs and rechecks the address and the surrounding records', (t) => {
  const { root, read, write } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true });
  const collect = projectReader();
  const first = collect(root);
  const run = first.theories[0].runs[0];
  assert.throws(() => { run.answers[0].native.detail = 'changed'; }, TypeError);
  first.theories[0].findings[0].conclusion = 'edited in memory';
  const second = collect(root);
  assert.equal(run, second.theories[0].runs[0]);
  assert.deepEqual(second, readProject(root));
  write('src/scheduler/scheduler.js', read('src/scheduler/scheduler.js') + ' ');
  const changed = collect(root);
  assert.notEqual(first.generation, changed.generation);
  assert.equal(run, changed.theories[0].runs[0]);
  assert.deepEqual(changed, readProject(root));
  const dir = 'forma/attempts/runs/';
  const text = read(dir + 'retry-after-stop.json');
  write(dir + 'unrelated-run.json', text);
  assert.match(collect(root).issues[0].reasons[0], /Wrong record/);
  write(dir + 'retry-after-stop.json', text.replace('{', '{"id":"retry-after-stop",'));
  assert.match(collect(root).issues[0].reasons[0], /digest/);
});

test('the Library and map follow explicit relationships, grouping Checks without merging meanings', async (t) => {
  const { root, doIt, read, write } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true });
  const map = await doIt('map');
  const graph = readProject(root);
  assert.deepEqual(map, graph.map);
  assert.deepEqual(map.issues, []);
  const key = 'behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes';
  assert.deepEqual(map.checks.find((c) => c.check === key).theories, ['forma/attempts', 'forma/occurrences']);
  const receipt = map.theories.find((item) => item.name === 'occurrences');
  const stable = receipt.experiments.find((q) => q.id === 'stable');
  assert.equal(stable.from, 'forma/occurrences#provider');
  assert.equal(stable.refinement.against, 'forma/occurrences#promise');
  assert.equal(stable.refinement.via, 'Service::visible');
  assert.equal(stable.refinement.spec, 'delivery');
  const edge = receipt.experiments.find((q) => q.id === 'worker');
  assert.equal(stable.boundary, undefined);
  const pending = await doIt('gaps', 'occurrences');
  assert.equal(pending.gaps.find((g) => g.id === 'worker').message, edge.boundary.message);
  assert.deepEqual((await doIt('read', 'occurrences', 'worker')).gaps.map((g) => [g.kind, g.id]), [['boundary', 'worker']]);
  assert.deepEqual((await doIt('read', 'occurrences', '--model', 'worker')).gaps.map((g) => [g.kind, g.id]), [['boundary', 'volatile-key'], ['boundary', 'worker']]);
  assert.deepEqual((await doIt('read', 'occurrences', '--model', 'provider')).gaps, []);
  assert.deepEqual((await doIt('handoff', key)).links.map((l) => l.gaps.map((g) => [g.kind, g.id])), [[], [['boundary', 'worker']]]);
  assert.equal(edge.boundary.path, 'forma/occurrences/designs/receipt.spock');
  assert.ok(edge.boundary.next.some((entry) => entry.id === 'stable' && entry.target === 'conforms'));
  for (const cmd of ['read', 'map', 'handoff']) {
    const result = await doIt(cmd, 'occurrences');
    const { experiments } = cmd === 'map' ? result.theories[0] : result;
    assert.deepEqual(experiments.find((q) => q.id === 'worker').boundary, edge.boundary);
    assert.match(print(cmd, result), /other targets in the same file.*stable \(conforms\)/);
  }
  const attempt = (id) => map.theories[0].experiments.find((q) => q.id === id), calls = attempt('one-call');
  assert.match(calls.observation.path, /driver.mjs$/);
  assert.deepEqual(calls.observation.fields, ['due', 'fired', 'calls', 'late']);
  assert.equal(attempt('after-stop').observation.recorder?.entry, 'forma/attempts/conformance/record.mjs');
  assert.equal(attempt('duplicate').refutes, 'Queue::one_call_per_occurrence');
  assert.deepEqual([attempt('snoozed').reaches, attempt('snoozed').steps], ['Queue::late_snooze', 4]);
  assert.match(print('map', map), /model provider · target conforms → promise · spec delivery via Service::visible/);
  assert.equal(JSON.stringify(map).includes('native":'), false);
  assert.deepEqual(map.unresolved, []);
  const scheduler = map.files.find((f) => f.path === 'src/scheduler/scheduler.js');
  assert.ok(scheduler.experiments.some((q) => q.effect === 'rerun' && q.id === 'driver'));
  assert.ok(scheduler.experiments.some((q) => q.effect === 'review' && q.id === 'after-stop'));
  assert.ok(map.files.some((f) => f.links.some((l) => l.roles.includes('tied test'))));
  for (const file of map.files) {
    const { affected, links, unresolved, declarations } = await doIt('impact', file.path);
    assert.deepEqual(declarations, file.declarations.map((d) => ({ path: file.path, ...d })));
    assert.deepEqual(file.experiments, affected.map(({ theory, experiment, roles, effect }) => ({ theory, id: experiment, roles, effect })));
    assert.deepEqual(file.links, links.map(({ theory, root, check, roles }) => ({ theory, roles, id: map.checks.find(
      (c) => c.root === root && c.check === check).id })));
    assert.deepEqual(map.unresolved, unresolved);
  }
  // Two entries can describe one file. The comparison ends there for both.
  const path = 'forma/occurrences/theory.json', header = JSON.parse(read(path)), next = 'forma/occurrences/refinements/stable.json';
  header.models.push({ ...header.models.find((m) => m.id === 'provider'), id: 'receipt' });
  write(path, header);
  write(next, { ...JSON.parse(read(next)), model: 'receipt' });
  const { boundary } = (await doIt('read', 'occurrences')).experiments.find((q) => q.id === 'worker');
  assert.deepEqual(boundary.next, edge.boundary.next);
});

test('a clean review points to gaps in the same selection without affecting strict mode', async (t) => {
  const { root } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), join(root, 'the app'), { recursive: true });
  const args = ['--project', 'the app', '--area', 'forma', 'review', '--strict'];
  const scoped = await command([...args, 'occurrences'], root);
  assert.equal(scoped.exit, 0);
  assert.deepEqual(scoped.result, { theories: 1, work: [] });
  assert.match(print('review', scoped.result, scoped.selection),
    /Left open · 2 comparisons that end at another · forma --project 'the app' --area=forma gaps occurrences/);
  const single = await command([...args, 'attempts'], root);
  assert.doesNotMatch(print('review', single.result, single.selection), /Left open/);
});

test('a gap in one area keeps a repeated theory name qualified for the next command', native, async (t) => {
  const { run, doIt } = fixture(t);
  const area = ['--area', 'the app/forma'];
  await doIt('init', 'delivery', '--example');
  await doIt(...area, 'init', 'delivery', '--example');
  await doIt(...area, 'run', '--name', 'restart', 'delivery');
  const { result, selection, exit } = await run([...area, 'review', 'delivery', '--strict']);
  assert.equal(exit, 0);
  assert.ok(print('review', result, selection).includes(
    "Left open · 1 model without a comparison · forma --project . --area='the app/forma' gaps 'the app/delivery'"));
  const { gaps } = await doIt('--area=the app/forma', 'gaps', 'the app/forma/delivery');
  assert.deepEqual(gaps.map((g) => g.theory), ['the app/forma/delivery']);
});

test('a property that a theory states and never examines is a gap of that theory, until an experiment names it or is bound to it', async (t) => {
  const { doIt, read, write, run } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const words = 'forma/delivery/vocabulary.json', vocabulary = JSON.parse(read(words)), once = 'forma/delivery/analysis/once.json', q = JSON.parse(read(once));
  const state = (more) => write(words, { ...vocabulary, subjects: [...vocabulary.subjects, { id: 'property:reply', meaning: 'The shopper gets a reply in the end.', ...more }] });
  const open = async () => (await doIt('gaps')).gaps.filter((g) => g.kind === 'property').map((g) => [g.theory, g.id, g.message]);
  assert.deepEqual(await open(), []);
  state();
  const gap = ['forma/delivery', 'property:reply', 'This theory states the property, and no experiment here examines it.'];
  assert.deepEqual(await open(), [gap]);
  const { result, selection } = await run(['review']);
  assert.match(print('review', result, selection), /Left open · 1 property nobody examined · /);
  // One that another component could settle is still a sentence of this theory.
  write(once, { ...q, examines: ['reply'] });
  assert.deepEqual(await open(), []);
  write(once, q);
  state({ bindings: [{ file: 'designs/delivery.spock', term: 'fn at_most_once', experiments: ['once'] }] });
  assert.deepEqual(await open(), []);
  // Only a complete reading says what else it leaves out.
  const show = async (...args) => { const r = await run(args); return print(r.cmd, r.result, r.selection); };
  const note = /\nWhat a theory assumes for itself alone is not in the list, because nothing could examine it\. See forma --project \. assumptions\.\n$/;
  assert.match(await show('gaps'), note);
  assert.doesNotMatch(await show('gaps', 'delivery'), note);
});

test('intentional limits of a model appear as gaps without creating review work', async (t) => {
  const { doIt, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const path = 'forma/delivery/theory.json';
  const doc = JSON.parse(read(path));
  doc.models.push({ id: 'mailer', file: 'implementations/notifier.spock', meaning: 'The notifier.' });
  write(path, doc);
  write('forma/delivery/implementations/notifier.spock', '// A future observation.');
  const { gaps } = await doIt('gaps');
  assert.deepEqual(gaps.map((g) => [g.kind, g.id]).sort(), [['conformance', 'mailer'], ['refinement', 'service']]);
  const { review, gaps: open } = await doIt('read', 'delivery');
  assert.deepEqual(review.map((w) => w.kind), ['experiment', 'experiment', 'experiment']);
  assert.deepEqual((await doIt('handoff', 'delivery')).gaps, open);
  assert.deepEqual((await doIt('map')).theories[0].gaps, open);
  assert.match(print('gaps', await doIt('gaps')), /A gap can be intentional/);
  // The map says which experiment is there to fail.
  assert.match(print('map', await doIt('map')), /\n  forget · [^\n]* · fault for once · Expected to fail · /);
});

test('a scoped map keeps external imports, alternative targets and unreadable work separate', async (t) => {
  const { doIt, write, root } = fixture(t);
  await doIt('init', 'main', '--example');
  await doIt('init', 'main', '--example', '--area', 'editor/forma');
  const file = 'editor/forma/main/theory.json';
  const other = JSON.parse(readFileSync(join(root, file)));
  other.models[0].imports = ['forma/main#service'];
  write(file, other);
  write('forma/bad/theory.json', '{');
  const full = await doIt('map');
  assert.equal(full.issues[0].theory, 'forma/bad');
  assert.equal(full.subjects.find((s) => s.id === 'assumption:retention').meanings.length, 2);
  assert.deepEqual(full.theories[0].models[0].imports, ['forma/main#service']);
  assert.equal(full.unresolved.length, 3);
  assert.equal(print('map', full).match(/Incomplete · editor\/main · \w+ · /g).length, 3);
  assert.equal(full.files.find((f) => f.path === file).experiments.length, 3);
  assert.ok(full.theories[0].experiments.every((q) => q.state === 'blocked' && !q.refinement));
  await assert.rejects(doIt('map', 'main'), /Ambiguous/);
  const part = await doIt('map', 'main', '--area', 'editor/forma');
  assert.equal(part.theories.length, 1);
  assert.equal(part.theories[0].key, 'editor/forma/main');
  assert.deepEqual(part.issues, []);
  assert.equal(full.selection, undefined);
  assert.equal(part.selection.theory, 'editor/forma/main');
  assert.equal(part.selection.area, 'editor/forma');
  assert.match(print('map', part), /omits other consumers and issues/);
  const narrowed = await doIt('impact', file, '--area', 'editor/forma');
  assert.match(print('impact', narrowed), /omits other consumers and issues/);
});
