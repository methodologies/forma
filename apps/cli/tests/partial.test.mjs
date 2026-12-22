// Part of a project can be out of reach. A reading keeps everything else,
// says what it could not see and never takes that for an absence. See
// spec/project.md#tree and spec/map.md.
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { projectReader, readNavigation, readProject } from '../../../library/src/index.mjs';
import { print } from '../src/print.mjs';
import { fixture, repository, request } from './fixture.mjs';

const theory = 'forma/counts', lib = 'forma/lib', components = 'forma/components';
const source = 'forma/counts/implementations/count.spock';

// A model that takes something for granted by itself, through a component and
// through an import. Two experiments reach the component in different ways.
async function counting(t) {
  const f = fixture(t), { doIt, write, define, save } = f;
  await doIt('root', 'Counting');
  write('forma/system.json', { format: 1, participants: [
    { kind: 'component', name: 'Counter', id: 'counter' }, { kind: 'component', name: 'Store', id: 'store' }] });
  const entry = (path, value) => write(components + '/' + path + '.json', value);
  entry('counter/behaviours/count', { title: 'Count', description: 'The counter counts.' });
  entry('counter/properties/limit', { title: 'A limit', statement: 'The counter never exceeds two.', behaviours: ['count'] });
  entry('counter/properties/order', { title: 'In order', statement: 'No number is left out.', behaviours: ['count'], assumes: ['one-writer'] });
  entry('counter/assumptions/one-writer', { title: 'One writer', statement: 'One process writes.', failsWhen: 'Two processes write.' });
  entry('store/behaviours/keep', { title: 'Keep', description: 'The store keeps a count.' });
  entry('store/properties/whole', { title: 'Whole', statement: 'A count is stored whole.', behaviours: ['keep'] });
  entry('store/assumptions/power', { title: 'Power', statement: 'The power stays on.', failsWhen: 'A power cut.' });
  const core = define(lib, [], 'model core { }', 'designs/core.spock');
  core.subjects = [{ id: 'assumption:silent', meaning: 'Nobody else counts.' }];
  core.models[0].assumes = ['silent'];
  save(lib, core);
  const doc = define(theory, [request('bound', 'check'), request('both', 'check', { examines: ['counter/limit', 'counter/order'] })]);
  doc.subjects = [
    { id: 'property:narrow', meaning: 'Two at most.', refersTo: 'counter/limit',
      bindings: [{ file: 'implementations/count.spock', term: 'fn safe(self)', experiments: ['bound'] }] },
    { id: 'assumption:alone', meaning: 'The disk keeps it.', failsWhen: 'The disk is full.', dependsOn: ['assumption:dry'] },
    { id: 'assumption:dry', meaning: 'The room is dry.' },
  ];
  Object.assign(doc.models[0], { assumes: ['alone', 'store/power'], imports: [lib + '#main'] });
  save(theory, doc);
  const show = async (...args) => { const { cmd, result, selection } = await f.run(args); return print(cmd, result, selection); };
  const experiment = async (id) => (await doIt('read', 'counts')).experiments.find((q) => q.id === id);
  return { ...f, entry, doc, show, experiment };
}
const names = (q) => q.assumptions.map((a) => a.name);
const doubt = /Assumes · The declaration needs a repair, so something may be missing here\./;

test('an entry that has gone keeps its address, and every other connection stays', async (t) => {
  const { root, doIt, show, experiment } = await counting(t);
  const everything = ['dry', 'alone', 'silent', 'counter/one-writer', 'store/power'];
  const whole = await experiment('both');
  assert.deepEqual(names(whole), everything);
  assert.equal('incomplete' in whole, false);
  rmSync(join(root, components, 'counter/properties/order.json'));
  const both = await experiment('both');
  assert.deepEqual([both.state, both.incomplete, both.account], ['blocked', true, {
    behaviours: ['counter/count'], examines: ['counter/order', 'counter/limit'], assumes: ['store/power'] }]);
  // The reason that only the property gave has gone with it.
  assert.deepEqual(names(both), everything.filter((name) => name !== 'counter/one-writer'));
  assert.deepEqual(both.examined, [{ ref: 'counter/order' }, { ref: 'counter/limit', kind: 'property', title: 'A limit' }]);
  for (const args of [['read', 'counts', 'both'], ['read', 'counts'], ['handoff', 'counts'], ['property', 'counter/limit', '--details']]) {
    const page = await show(...args);
    assert.match(page, /Assumes · alone · The disk keeps it\.\n +Fails when · The disk is full\./, args.join(' '));
    assert.match(page, doubt, args.join(' '));
    assert.doesNotMatch(page, /No assumption is named here/, args.join(' '));
  }
  assert.match(await show('read', 'counts', 'both'), /Examines · counter\/order · its words cannot be read here\nExamines · A limit · /);
  // The neighbour lists both experiments, one of them through a binding.
  const { evidence: [{ experiments }], ...page } = await doIt('property', 'counter/limit');
  assert.deepEqual([experiments.map((q) => q.id), page.property.id], [['both', 'bound'], 'limit']);
  assert.deepEqual((await doIt('behaviour', 'counter/count')).evidence[0].experiments.map((q) => q.id), ['both', 'bound']);
  assert.deepEqual((await doIt('assumption', 'store/power')).assumedIn[0].experiments, ['both', 'bound']);
  // An edit to the source still leads to both.
  assert.deepEqual((await doIt('impact', source)).affected.map((v) => v.experiment), ['both', 'bound']);
  // Without an assumption only its address is left.
  rmSync(join(root, components, 'store/assumptions/power.json'));
  const bound = await experiment('bound');
  assert.deepEqual(bound.assumptions.find((a) => a.name === 'store/power'), { name: 'store/power' });
  assert.match(await show('read', 'counts', 'bound'), /Assumes · store\/power · its words cannot be read here/);
  assert.deepEqual((await experiment('both')).reasons.map((s) => /invalid ([\w/-]+)/.exec(s)[1]), ['counter/order', 'store/power']);
});

test('a damaged import leaves what a model says for itself', async (t) => {
  const { write, doIt, show, experiment } = await counting(t);
  const gap = async () => (await doIt('gaps', 'counts')).gaps.filter((g) => g.kind === 'assumption').map((g) => [g.id, g.owner]);
  assert.deepEqual(await gap(), [['assumption:dry', undefined], ['assumption:silent', lib]]);
  write(lib + '/theory.json', '{');
  const bound = await experiment('bound');
  assert.deepEqual([bound.state, bound.incomplete, names(bound)], ['blocked', true, ['dry', 'alone', 'store/power']]);
  assert.deepEqual(await gap(), [['assumption:dry', undefined]]);
  for (const args of [['read', 'counts', 'bound'], ['read', 'counts', '--model', 'main']]) {
    const page = await show(...args);
    assert.match(page, /Assumes · store\/power · The power stays on\.\n +Fails when · A power cut\./);
    assert.match(page, doubt);
  }
  // Each part has its own place in the review, under its own name.
  assert.deepEqual((await doIt('review')).work.map((w) => [w.theory, w.kind, w.id, w.state]), [
    [lib, 'theory', 'lib', 'blocked'], [theory, 'experiment', 'both', 'blocked'], [theory, 'experiment', 'bound', 'blocked'],
    [theory, 'model', 'main', 'blocked']]);
});

test('a broken name takes a theory off no other page, and its item says where to repair it', async (t) => {
  const { root, doIt, write, define, save, show } = await counting(t);
  const doc = { format: 4, title: 'Two terms', subjects: [
    { id: 'property:small', meaning: 'Two at most.', refersTo: 'counter/limit' }, { id: 'property:whole', meaning: 'Stored whole.', refersTo: 'store/whole' }] };
  save('forma/terms', doc);
  rmSync(join(root, components, 'counter/properties/limit.json'));
  assert.deepEqual((await doIt('property', 'store/whole')).evidence.map((v) => v.theory), ['forma/terms']);
  assert.doesNotMatch(await show('system', 'store'), /No theory refers/);
  const about = async (key) => (await doIt('review', key)).work.filter((w) => w.state === 'blocked' && w.kind !== 'experiment');
  const [item] = await about('terms');
  assert.deepEqual([item.kind, item.id, item.reasons], ['theory', 'terms', ['Missing or invalid counter/limit. See forma component counter and forma review.']]);
  assert.match(item.action, /refersTo in forma\/terms\/vocabulary\.json/);
  // A model that names nobody known is no problem of its neighbour.
  const two = define('forma/two', [], 'model count { }', 'designs/one.spock');
  two.models = [{ id: 'one', file: 'designs/one.spock', meaning: 'One.', about: ['nobody'] },
    { id: 'other', file: 'designs/other.spock', meaning: 'Other.' }, { id: 'sound', file: 'designs/sound.spock', meaning: 'Sound.' }];
  save('forma/two', two);
  write('forma/two/designs/sound.spock', 'model count { }');
  assert.deepEqual((await about('two')).map((w) => [w.kind, w.id, w.reasons[0]]), [
    ['model', 'one', 'Missing or invalid system declaration “nobody”. See forma system.'], ['model', 'other', 'No regular file at designs/other.spock.']]);
  assert.deepEqual((await doIt('view', 'review')).groups.map((g) => g.name), ['Theories', 'Models', 'Experiments', 'Gaps in the argument']);
  assert.deepEqual((await doIt('read', 'two', '--model', 'sound')).review, []);
  assert.equal((await doIt('read', 'two', '--model', 'other')).review.length, 1);
});

test('what is built into a model and leads nowhere is work to do before any experiment starts from it', async (t) => {
  const { root, run, doIt, write, define, save, show } = await counting(t);
  const hall = define('forma/hall', [], 'model count { }', 'designs/hall.spock');
  hall.models[0].assumes = ['store/power'];
  save('forma/hall', hall);
  const reasons = async () => (await doIt('review', 'hall')).work.filter((w) => w.kind === 'model').flatMap((w) => w.reasons);
  assert.deepEqual(await reasons(), []);
  rmSync(join(root, components, 'store/assumptions/power.json'));
  assert.deepEqual(await reasons(), ['Missing or invalid store/power. See forma component store and forma review.']);
  assert.equal((await run(['review', 'hall', '--strict'])).exit, 1);
  // A model needs every source behind it, also one that another theory owns.
  const chain = { format: 4, title: 'Three', models: ['high', 'middle', 'low'].map((id, i, all) =>
    ({ id, file: `designs/${id}.spock`, meaning: id, imports: all[i + 1] ? [all[i + 1]] : [lib + '#main'] })) };
  save('forma/chain', chain);
  for (const id of ['high', 'middle', 'low']) write(`forma/chain/designs/${id}.spock`, 'model count { }');
  assert.doesNotMatch(await show('read', 'chain', '--model', 'high'), /No regular file/);
  rmSync(join(root, 'forma/chain/designs/low.spock'));
  rmSync(join(root, lib, 'designs/core.spock'));
  const page = await show('read', 'chain', '--model', 'high');
  assert.match(page, /chain  model low  \[blocked\]\n    No regular file at designs\/low\.spock\./);
  assert.match(page, /lib  model main  \[blocked\]\n    No regular file at designs\/core\.spock\./);
});

test('one entry that a declaration reaches twice counts once, whatever else has gone', async (t) => {
  const { root, doIt, save, doc } = await counting(t);
  doc.subjects.push({ id: 'assumption:mains', meaning: 'The mains hold.', failsWhen: 'A power cut.', refersTo: 'store/power' });
  doc.experiments[0].assumes = ['mains', 'store/power', 'counter/one-writer'];
  save(theory, doc);
  rmSync(join(root, components, 'counter/assumptions/one-writer.json'));
  for (const args of [['system'], ['assumptions'], ['map'], ['impact', source], ['assumption', 'store/power']]) await doIt(...args);
  assert.deepEqual((await doIt('assumption', 'store/power')).assumedIn, [{ theory, title: doc.title, experiments: ['both', 'bound'] }]);
});

test('a comparison keeps its boundary while one of its sources is missing', async (t) => {
  const { root, doIt, write, save } = fixture(t);
  const step = (against, spec) => ({ against, spec, via: 'State::up', preserves: 'The count.', hides: 'Nothing.' });
  save('forma/levels', { format: 4, title: 'Three levels', models: [
    { id: 'low', file: 'implementations/low.spock', meaning: 'Low.', imports: ['mid'] },
    { id: 'mid', file: 'designs/mid.spock', meaning: 'Middle.', imports: ['promise'] },
    { id: 'promise', file: 'specifications/promise.spock', meaning: 'Promise.' },
  ], experiments: [request('lower', 'refine', { model: 'low', target: 'bottom', refinement: step('mid', 'middle') }),
    request('upper', 'refine', { model: 'mid', target: 'high', refinement: step('promise', 'grows') })] });
  const files = { low: 'implementations/low.spock', mid: 'designs/mid.spock', promise: 'specifications/promise.spock' };
  const text = { low: 'model bottom { }', mid: 'model middle { } model high { }', promise: 'model grows { }' };
  const put = (id) => write('forma/levels/' + files[id], text[id]);
  Object.keys(files).forEach(put);
  const seen = async () => [(await doIt('gaps', 'levels')).gaps.filter((g) => g.kind === 'boundary').map((g) => g.id),
    !!(await doIt('map')).theories[0].experiments.find((q) => q.id === 'lower').boundary,
    (await doIt('read', 'levels', '--model', 'low')).gaps.some((g) => g.kind === 'boundary')];
  assert.deepEqual(await seen(), [['lower'], true, true]);
  for (const id of Object.keys(files)) {
    rmSync(join(root, 'forma/levels', files[id]));
    assert.deepEqual(await seen(), [['lower'], true, true], id);
    put(id);
  }
});

// Root can open every folder, so nothing is closed to it.
const closing = { skip: process.getuid?.() === 0 && 'root can open every folder' };

test('a folder nobody can search is named by every reading that looks through the project', closing, async (t) => {
  const { root, doIt, write, show, close, open } = await counting(t);
  write('data/db/state', 'binary');
  write('services/far/forma/counting/theory.json', { format: 4, title: 'Far', examines: ['store/whole'] });
  for (const name of ['src', 'tests', 'intent']) cpSync(new URL('../../../examples/reminders/' + name, import.meta.url), join(root, name), { recursive: true });
  // A program that stays open learns of a closed folder as well, although
  // no file of the record changes with it.
  const again = projectReader(), before = again(root);
  assert.equal(before.map.closed, undefined);
  close('data/db');
  assert.deepEqual(again(root, undefined, [before.generation]).map.closed, ['data/db']);
  // An empty answer from a program is one only without this list.
  assert.deepEqual(readNavigation(root, { kind: 'impact', paths: ['src/none.js'] }).closed, ['data/db']);
  const note = 'Not searched, because it cannot be opened · data/db\n';
  const everywhere = [['areas'], ['read'], ['review'], ['gaps'], ['map'], ['view'], ['view', 'review'], ['system'], ['system', 'store'], ['component', 'store'],
    ['properties'], ['property', 'store/whole'], ['subject', 'assumption:silent'], ['subject', 'assumption:other'], ['impact', source], ['read', 'counts', '--model', 'main'],
    ['index'], ['checks'], ['checks', '--linked'], ['handoff', 'behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes']];
  for (const args of everywhere) assert.ok((await show(...args)).endsWith(note), args.join(' '));
  // One theory says nothing about the rest of the project.
  for (const args of [['gaps', 'counts'], ['map', 'counts'], ['review', 'counts'], ['read', 'counts'], ['read', 'counts', 'both']]) {
    assert.ok(!(await show(...args)).includes('Not searched'), args.join(' '));
  }
  // What a closed folder may hold leaves the lists as they are, with the
  // folder beside them.
  close('services/far');
  const gaps = await doIt('gaps');
  assert.deepEqual([gaps.closed, gaps.incomplete], [['data/db', 'services/far'], undefined]);
  assert.ok(gaps.unexamined.some((v) => v.ref === 'store/whole'));
  assert.match(await show('property', 'store/whole'), /No investigation refers to this property\.[\s\S]*Not searched, because they cannot be opened · data\/db, services\/far\n$/);
  assert.deepEqual(readProject(root).map.closed, ['data/db', 'services/far']);
  // One that can be listed and not entered is closed as well, and so is one
  // that can be entered and not listed.
  for (const mode of [0o444, 0o111]) {
    open('data/db');
    close('data/db', mode);
    assert.deepEqual((await doIt('areas')).closed, ['data/db', 'services/far']);
  }
  open('data/db');
  open('services/far');
  assert.equal('closed' in await doIt('gaps'), false);
});

test('a new theory never lands beside a collection that nobody can open', closing, async (t) => {
  const { root, doIt, write, close, open } = fixture(t);
  await doIt('init', 'first');
  mkdirSync(join(root, 'forma/theories'));
  renameSync(join(root, 'forma/first'), join(root, 'forma/theories/first'));
  close('forma/theories');
  await assert.rejects(doIt('init', 'first'), (error) => error.message === 'Cannot open forma/theories. EACCES.');
  open('forma/theories');
  assert.deepEqual((await doIt('areas')).areas, [{ area: 'forma', theories: ['forma/theories/first'] }]);
  rmSync(join(root, 'forma/theories'), { recursive: true });
  write('forma/components/server/properties/one.json', '{}');
  close('forma/components');
  assert.equal((await doIt('init', 'second')).theory, 'forma/theories/second');
  // The system names a place on this machine. A refusal names the project's.
  close('forma/theories', 0o555);
  await assert.rejects(doIt('init', 'third'), (error) => /^EACCES: permission denied, mkdir 'forma\/theories\/\.creating-/.test(error.message));
});

test('a closed folder of the record is work to do, and the rest stays readable', closing, async (t) => {
  const { root, run, doIt, write, show, close, open } = await counting(t);
  write('forma/theories/grouped/theory.json', { format: 4, title: 'Grouped' });
  write('api/forma/remote/theory.json', { format: 4, title: 'Remote' });
  const blocked = async () => (await doIt('review')).work.filter((w) => w.state === 'blocked').map((w) => [w.theory, w.kind, w.id, w.reasons.join(' ')]);
  for (const [path, found, readable = 'counts'] of [
    [theory, [theory, 'theory', 'counts', 'forma/counts/theory.json — Cannot open theory.json. EACCES.'], 'grouped'],
    ['forma/theories/grouped', ['forma/theories/grouped', 'theory', 'grouped', 'forma/theories/grouped/theory.json — Cannot open theory.json. EACCES.']],
    ['forma/theories', ['forma/theories', 'system', 'theories', 'Cannot open forma/theories.']],
    ['api/forma', ['api/forma', 'system', 'forma', 'Cannot open api/forma.']],
  ]) {
    close(path);
    assert.deepEqual((await blocked())[0], found, path);
    assert.equal((await run(['review', '--strict'])).exit, 1);
    assert.equal((await doIt('read', readable)).name, readable);
    assert.ok(!JSON.stringify(await doIt('map')).includes(root), 'the path of this machine stays here');
    // Nobody can say what was never examined while a part is missing.
    assert.equal((await doIt('gaps')).incomplete, true);
    open(path);
  }
  close(components);
  assert.match(await show('review'), /^components  system components  \[blocked\]\n    Cannot open forma\/components\.\n    Check its permissions\./);
  // What cannot be opened is no absence, for one component or for all.
  const silent = 'What is recorded for it cannot be read here.';
  assert.ok((await show('component', 'store')).includes(silent));
  open(components);
  close(components + '/store');
  assert.ok((await show('component', 'store')).includes(silent));
  open(components + '/store');
  assert.ok(!(await show('component', 'store')).includes(silent));
  close(components);
  assert.equal((await doIt('read', 'lib')).name, 'lib');
  await assert.rejects(doIt('review', '--area', 'forma/components'), /area ending in forma/);
});

test('neither a file in place of a folder nor a closed one carries the path of this machine into a reading', closing, async (t) => {
  const { root, doIt, write, save, doc, close, open } = await counting(t);
  const reasons = async () => {
    const review = await doIt('review');
    assert.ok(!JSON.stringify([review, await doIt('map')]).includes(root), 'the path of this machine stays here');
    return review.work.flatMap((w) => w.reasons).join(' ');
  };
  for (const kind of ['runs', 'findings', 'links', 'reviews', 'contrasts']) {
    write(theory + '/' + kind, 'x');
    assert.match(await reasons(), new RegExp('forma/counts/' + kind + ' must be a folder\\.'));
    rmSync(join(root, theory, kind));
    mkdirSync(join(root, theory, kind));
    close(theory + '/' + kind);
    assert.match(await reasons(), new RegExp('Cannot open ' + kind + '\\. EACCES\\.'));
    open(theory + '/' + kind);
    rmSync(join(root, theory, kind), { recursive: true });
  }
  // A folder of somebody else's notes beside the theory is no concern of it.
  mkdirSync(join(root, theory, 'notes'));
  close(theory + '/notes');
  assert.equal((await doIt('read', 'counts')).experiments.length, 2);
  write('data/db/state', 'binary');
  doc.experiments[0].watch = ['data/db/state'];
  save(theory, doc);
  close('data/db');
  assert.match(await reasons(), /Cannot open data\/db\. EACCES\. Declared in forma\/counts\/analysis\/bound\.json · bound · watch\./);
  await assert.rejects(doIt('impact', 'data/db/state'), (error) => error.message === 'Cannot open data/db. EACCES.');
  rmSync(join(root, components, 'store/assumptions'), { recursive: true });
  write(components + '/store/assumptions', 'x');
  assert.match(await reasons(), /forma\/components\/store\/assumptions must be a folder\./);
});

test('a theory that cannot be read may name the file somebody asks about', async (t) => {
  const { root, doIt, write, show } = await counting(t);
  const git = repository(root);
  write('.gitignore', '.index\n');
  write('src/loose.js', 'one');
  git('add', '-A');
  git('commit', '-m', 'Before');
  const careful = /No dependency was found\. A part below could not be read, and it may lead here\./;
  assert.match(await show('impact', 'src/loose.js'), /No declared dependency in the selected areas/);
  write(lib + '/theory.json', '{');
  for (const args of [['impact', 'src/loose.js'], ['impact', 'src/loose.js', 'src/none.js'], ['impact']]) {
    const text = await show(...args);
    assert.doesNotMatch(text, /No declared dependency/, args.join(' '));
    if (args.length > 1) assert.match(text, careful, args.join(' '));
  }
  assert.match(await show('impact'), /No dependency was found for 1 file\n  "forma\/lib\/theory\.json"|affected experiment/);
});

test('the notice of a narrowed reading names the command that answers for the whole project', async (t) => {
  const f = await counting(t), { show, write } = f;
  write('api/forma/remote/theory.json', { format: 4, title: 'Remote' });
  for (const args of [['subject', 'assumption:silent'], ['property', 'store/whole'], ['system', 'store'], ['view', 'review'], ['gaps'], ['map'],
    ['read', 'counts', '--model', 'main']]) {
    assert.ok((await show(...args, '--area', 'forma')).startsWith('This selection omits other consumers and issues. Use forma --project . ' +
      args.join(' ') + ' without --area for the whole project.\n'), args.join(' '));
  }
  // The files belong to the question. Git is asked again where it named them.
  const again = async (...args) => /Use (.*) without/.exec(await show(...args, '--area', 'forma'))[1];
  assert.equal(await again('impact', source, 'src/a b.js'), `forma --project . impact ${source} 'src/a b.js'`);
  repository(f.root)('commit', '--allow-empty', '-m', 'Before');
  assert.equal(await again('impact'), 'forma --project . impact');
  assert.equal(await again('impact', '--base', 'HEAD~0'), "forma --project . impact --base 'HEAD~0'");
  assert.equal(readNavigation(f.root, { kind: 'impact', paths: [source, '-x'], area: 'forma' }).selection.notice.split(' without')[0],
    `This selection omits other consumers and issues. Use forma --project . impact -- ${source} -x`);
  assert.match(await show('gaps', 'counts', '--area', 'forma'), /Use forma --project \. gaps without a theory or --area for the whole project\./);
  // What an entry rests on is shown with any selection. Nobody looked there
  // for a finding.
  write('api/forma/system.json', { format: 1, participants: [{ kind: 'component', name: 'Remote', id: 'remote' }] });
  write('api/forma/components/remote/properties/kept.json', { title: 'Kept', statement: 'A copy is kept.', behaviours: ['copy'], assumes: ['store/power'] });
  write('api/forma/components/remote/behaviours/copy.json', { title: 'Copy', description: 'It copies.' });
  assert.match(await show('property', 'remote/kept', '--area', 'api/forma'), /Power · findings outside this selection · /);
  assert.match(await show('property', 'remote/kept'), /Power · no finding yet · /);
});
