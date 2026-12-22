import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { discover } from '../../../library/src/project.mjs';
import { system } from '../../../library/src/system.mjs';
import { print } from '../src/print.mjs';
import { counter, fixture, native, request } from './fixture.mjs';

const base = 'api/forma/components/counter';
const words = base + '/vocabulary.json';
const behaviour = base + '/behaviours/increment.json';
const propertyFile = base + '/properties/limit.json';
const assumptionFile = base + '/assumptions/one-writer.json';
const key = 'counter/limit', writer = 'counter/one-writer';
const def = 'forma/theories/bounds';
const vocabulary = { subjects: [
  { id: 'state:ready', title: 'Ready', meaning: 'The counter can accept another increment.' },
  { id: 'state:full', title: 'Full', meaning: 'The next increment is refused.' },
  { id: 'action:add', title: 'Increment', meaning: 'Increase the counter.' },
  { id: 'entity:other', meaning: 'A different counter.' },
] };
const response = { title: 'Increment', description: 'The counter refuses further increments when full.',
  interactions: ['add'], files: ['count.js'], transitions: [
    { from: 'state:ready', action: 'action:add', when: 'One place remains.', to: 'state:full', effect: 'The counter reaches two.' },
  ] };
const property = { title: 'A limit of two', statement: 'The counter never exceeds two.',
  behaviours: ['increment'], assumes: ['one-writer'], origin: 'constraint' };
const assumption = { title: 'One writer', statement: 'One process changes the counter at a time.',
  failsWhen: 'Two processes read the same count and both increment it.', participants: ['person'] };

async function sample(t) {
  const f = fixture(t);
  await f.doIt('root', 'Counting');
  f.write('forma/system.json', { format: 1, participants: [{ kind: 'actor', name: 'Person', id: 'person' }],
    interactions: [{ id: 'add', title: 'Request an increment', from: 'person', to: 'counter' }] });
  f.write('api/forma/system.json', { format: 1, participants: [{ kind: 'component', name: 'Counter', id: 'counter' }] });
  f.write('api/count.js', 'export const limit = 2;');
  f.write(base + '/component.json', { responsibility: 'Count accepted requests.' });
  f.write(words, vocabulary);
  f.write(behaviour, response);
  f.write(propertyFile, property);
  f.write(assumptionFile, assumption);
  return f;
}

function experiments(f) {
  const doc = f.define(def, [request('limit', 'check'), request('control', 'check'), request('again', 'check', { examines: [key] })]);
  doc.subjects = [
    { id: 'property:bound', meaning: 'A counter is bounded by two.', refersTo: key,
      bindings: [{ file: 'implementations/count.spock', term: 'State::safe', experiments: ['limit'] }] },
    { id: 'state:done', meaning: 'A terminal count.', refersTo: 'counter/state:full' },
  ];
  f.save(def, doc);
}

// A second component with a property of its own, for reliance between owners.
function store(f, assumes, id = 'store') {
  f.write('forma/system.json', { format: 1, participants: [
    { kind: 'actor', name: 'Person', id: 'person' }, { kind: 'component', name: 'Store', id },
  ], interactions: [{ id: 'add', title: 'Request an increment', from: 'person', to: 'counter' }] });
  f.write('forma/components/' + id + '/behaviours/commit.json', { title: 'Commit a count', description: 'The store replaces the count.' });
  f.write('forma/components/' + id + '/properties/one-commit.json', { title: 'One commit at a time',
    statement: 'Two commits never overlap.', behaviours: ['commit'], ...(assumes && { assumes }) });
}

const issues = async (f) => (await f.doIt('review')).work.filter((w) => w.kind === 'system').flatMap((w) => w.reasons);

test('a changed property needs interpretation only for the experiments using it', native, async (t) => {
  const f = await sample(t);
  const { doIt, read, write } = f;
  experiments(f);
  const saved = await doIt('run', 'bounds', '--name', 'two');
  const limit = saved.answers.find((a) => a.id === 'limit');
  assert.deepEqual(limit.input.structure.map((p) => p.id), ['add', 'counter', 'person']);
  assert.deepEqual(limit.input.account.map((p) => [p.ref, p.role]), [
    [writer, 'assumes'], ['counter/increment', undefined], [key, 'examines'],
    ['counter/action:add', undefined], ['counter/state:full', undefined], ['counter/state:ready', undefined],
  ]);
  assert.equal(saved.answers.find((a) => a.id === 'control').input.account, undefined);
  const original = read(def + '/runs/two.json');
  const args = ['find', 'bounds', 'bounded', '--conclusion', 'The model respects the limit.', '--because', 'Each step is guarded.', '--reopen', 'An increment can skip the guard.'];
  await assert.rejects(doIt(...args, '--on', 'control', '--supports', key), /No selected experiment examines counter\/limit/);
  await assert.rejects(doIt(...args, '--on', 'limit', '--supports', key, '--challenges', key), /one relationship/);
  await doIt(...args, '--on', 'limit', '--supports', key);
  write(words, { subjects: vocabulary.subjects.slice(0, -1) });
  write(base + '/properties/other.json', { ...property, origin: 'hypothesis' });
  write(base + '/component.json', { responsibility: 'Count each request.' });
  assert.deepEqual((await doIt('review')).work, []);
  write(propertyFile, { ...property, origin: 'requirement' });
  const check = async (reason) => {
    const reading = await doIt('read', 'bounds');
    const [limit, control, again] = reading.experiments;
    assert.equal(control.state, 'current');
    assert.equal(limit.state, 'review');
    assert.deepEqual(limit.reasons, [reason]);
    assert.equal(again.state, 'review');
    assert.equal(reading.findings[0].state, 'reopen');
  };
  await check('component property counter/limit');
  write(propertyFile, property);
  write(behaviour, { ...response, description: 'A full counter reports the current count.' });
  await check('component behaviour counter/increment');
  write(behaviour, response);
  write(assumptionFile, { ...assumption, failsWhen: 'A second process starts.' });
  await check('component assumption counter/one-writer');
  await doIt('confirm', 'bounds', 'experiment', 'limit', 'again', '--because', 'The guard is unchanged.');
  await doIt('confirm', 'bounds', 'finding', 'bounded', '--because', 'Each increment still observes the guard.');
  assert.deepEqual((await doIt('handoff', 'bounds')).findings[0].supports, [key]);
  assert.deepEqual((await doIt('review')).work, []);
  assert.equal(read(def + '/runs/two.json'), original);
  await doIt(...args, '--on', 'limit', '--replace', '--challenges', key);
  const finding = (await doIt('read', 'bounds')).findings[0];
  assert.deepEqual(finding.challenges, [key]);
  assert.equal(finding.supports, undefined);
});

test('a broken account affects only its consumers, without admitting unsafe paths', async (t) => {
  const f = await sample(t);
  const { doIt, root, write } = f;
  experiments(f);
  const blocked = async (pattern) => {
    const { result, exit } = await f.run(['review', '--strict']);
    assert.equal(exit, 1);
    assert.match(JSON.stringify(result.work), pattern);
    const { experiments } = await doIt('read', 'bounds');
    assert.equal(experiments[0].state, 'blocked');
    assert.equal(experiments[1].state, 'unanswered');
  };
  write(propertyFile, { ...property, behaviours: ['missing'] });
  await blocked(/Unknown behaviours entry/);
  write(propertyFile, { ...property, condition: 'today' });
  await blocked(/Unknown field/);
  write(propertyFile, property);
  write(behaviour, { ...response, interactions: ['counter'] });
  await blocked(/Unknown interactions/);
  write(behaviour, { ...response, transitions: [{ ...response.transitions[0], to: 'action:add' }] });
  await blocked(/local state/);
  // A name that can never be a path makes the entry unavailable. A file that
  // nobody can use is reported beside it.
  write(behaviour, { ...response, files: ['../up.js'] });
  await blocked(/Unsafe path/);
  symlinkSync(join(root, 'api/count.js'), join(root, 'api/link.js'));
  write('other/forma/view.json', { format: 1 });
  for (const [name, reason] of [['gone.js', 'No regular file at api/gone.js.'], ['link.js', 'Refusing symbolic link api/link.js.'],
    ['project:other/a.js', 'other/a.js crosses into a separate Forma project. Run Forma from its own root.']]) {
    write(behaviour, { ...response, files: [name] });
    assert.deepEqual([await issues(f), (await doIt('read', 'bounds')).experiments[0].state], [[reason], 'unanswered']);
  }
  write(behaviour, response);
  write(words, { subjects: [...vocabulary.subjects, vocabulary.subjects[0]] });
  await blocked(/Duplicate ID/);
  write(words, vocabulary);
  renameSync(join(root, propertyFile), join(root, 'target.json'));
  symlinkSync(join(root, 'target.json'), join(root, propertyFile));
  await blocked(/Refusing symbolic link api\/forma\/components\/counter\/properties\/limit\.json\./);
  write('forma/components/person/component.json', { responsibility: 'Act.' });
  assert.match(JSON.stringify((await doIt('review')).work), /Declare person as a component/);
  // A second account of one component would be lost without a word.
  write('forma/components/counter/component.json', { responsibility: 'Count twice.' });
  assert.match(JSON.stringify((await doIt('review')).work), /Declare counter as a component in forma\/system\.json\. Keep its account in that area/);
  rmSync(join(root, base, 'assumptions'), { recursive: true });
  write(base + '/assumptions', 'A file in place of the folder.');
  const { work } = await doIt('review');
  assert.match(JSON.stringify(work), /api\/forma\/components\/counter\/assumptions must be a folder\./);
  assert(!JSON.stringify(work).includes(root), 'a reading can be passed on without the path of this machine');
});

test('an assumption states the event that would make it false', async (t) => {
  const f = await sample(t);
  const { failsWhen, ...silent } = assumption;
  f.write(assumptionFile, silent);
  assert.match((await issues(f)).join(), /failsWhen needs text/);
  f.write(assumptionFile, assumption);
  assert.deepEqual(await issues(f), []);
  const { doIt } = f;
  assert.match(print('assumption', await doIt('assumption', writer)), /Fails when · Two processes read/);
  assert.match(print('assumptions', await doIt('assumptions')), /One writer[\s\S]+Fails when · Two processes read/);
});

test('one ID names one entry of a component, whichever folder holds it', async (t) => {
  const f = await sample(t);
  experiments(f);
  // The property asks for a behaviour called increment. An assumption
  // under the same name would leave the address with two answers.
  f.write(base + '/assumptions/limit.json', { ...assumption, title: 'A second limit' });
  const found = await issues(f);
  assert.equal(found.length, 2);
  for (const path of [propertyFile, base + '/assumptions/limit.json']) assert(found.every((reason) => reason.includes(path)));
  const account = system(discover(f.root)).accounts.get('counter');
  assert.deepEqual([account.properties, account.assumptions.map((a) => a.id)], [[], ['one-writer']]);
  assert.equal((await f.doIt('read', 'bounds')).experiments.find((q) => q.id === 'again').state, 'blocked');
});

test('Forma names every folder and file of a component that it does not read', async (t) => {
  const f = await sample(t);
  // A folder from an earlier contract loses its entries, so say so.
  f.write(base + '/claims/limit.json', { title: 'Old', statement: 'Old', behaviours: ['increment'] });
  assert.match((await issues(f)).join(), /does not read .*counter\/claims. A component holds component.json, .*assumptions/);
  rmSync(join(f.root, base, 'claims'), { recursive: true });
  f.write(base + '/assumption.json', assumption);
  assert.match((await issues(f)).join(), /does not read .*counter\/assumption.json/);
  rmSync(join(f.root, base, 'assumption.json'));
  f.write(base + '/notes.md', 'Working notes.');
  mkdirSync(join(f.root, base, '.cache'));
  assert.deepEqual(await issues(f), []);
  // Name them all at once, however deep, and leave other files alone.
  for (const path of ['/behavior/one.json', '/extra.json', '/behaviours/more/two.json', '/behaviours/three.JSON', '.json']) f.write(base + path, response);
  f.write(base + '/behaviours/notes.md', 'Working notes.');
  assert.deepEqual((await issues(f)).map((s) => s.split('. ')[0].replace('Forma does not read api/forma/components/', '')).sort(),
    ['counter.json', 'counter/behavior', 'counter/behaviours/more', 'counter/behaviours/three.JSON', 'counter/extra.json']);
  for (const path of ['/behavior', '/extra.json', '/behaviours/more', '/behaviours/three.JSON', '.json']) rmSync(join(f.root, base + path), { recursive: true });
  f.write(words, { subjects: [...vocabulary.subjects, { id: 'assumption:other', meaning: 'Something else.' }] });
  assert.match((await issues(f)).join(), /state, action or entity.*folders of their own/);
});

test('a property loses its place when a reason it gives cannot be read', async (t) => {
  const f = await sample(t);
  const { write } = f;
  for (const [assumes, reason] of [
    [['missing'], /No property or assumption at counter\/missing for limit to assume/],
    [['store/one-commit'], /No property or assumption at store\/one-commit/],
    [['increment'], /counter\/increment is a behaviour/], [['limit'], /cannot assume itself/],
    [['counter/state:full'], /component entry/],
  ]) {
    write(propertyFile, { ...property, assumes });
    assert.match((await issues(f)).join(), reason);
    assert.deepEqual(system(discover(f.root)).accounts.get('counter').properties, []);
  }
  // Losing one property removes the reason beneath the next one, also when
  // the first was lost only after both had been read.
  write(propertyFile, { ...property, assumes: ['missing'] });
  write(base + '/properties/total.json', { ...property, title: 'A total', assumes: ['limit'] });
  assert.equal((await issues(f)).length, 2);
  write(propertyFile, property);
  assert.deepEqual(await issues(f), []);
  // A route towards support is a different matter. The assumption reads on.
  write(assumptionFile, { ...assumption, properties: ['store/missing'] });
  assert.match((await issues(f)).join(), /No property at store\/missing to support one-writer/);
  assert.equal(system(discover(f.root)).accounts.get('counter').assumptions.length, 1);
  write(assumptionFile, { ...assumption, properties: [key] });
  assert.match((await issues(f)).join(), /cannot vouch for its own assumption/);
  // An assumption of another component supports nothing.
  store(f);
  write('forma/components/store/assumptions/alone.json', { title: 'Alone', statement: 'Nothing else commits.', failsWhen: 'A second store starts.' });
  write(assumptionFile, { ...assumption, properties: ['store/alone', 'store/one-commit'] });
  assert.match((await issues(f)).join(), /No property at store\/alone to support one-writer/);
  assert.deepEqual((await f.doIt('assumption', writer)).supportedBy.map((v) => v.ref), ['store/one-commit']);
  // One entry has one spelling inside its own component.
  write(assumptionFile, assumption);
  write(propertyFile, { ...property, assumes: ['one-writer', writer] });
  assert.match((await issues(f)).join(), /Write one-writer for an entry of counter itself/);
  assert.equal((await f.doIt('index')).counts.properties, 1);
});

test('a selected area narrows who uses an entry, and nothing of what the entry rests on', async (t) => {
  const f = await sample(t);
  store(f, [writer]);
  f.write(propertyFile, { ...property, assumes: ['one-writer', 'store/one-commit'] });
  f.write(assumptionFile, { ...assumption, properties: ['store/one-commit'] });
  const read = async (list, ...args) => (await f.doIt(...args))[list].map((v) => v.ref);
  const area = ['--area', 'api/forma'], single = ['assumption', writer];
  assert.deepEqual([await read('assumedBy', ...single), await read('assumedBy', ...area, ...single)], [[key, 'store/one-commit'], [key]]);
  assert.deepEqual(await read('supportedBy', ...area, ...single), ['store/one-commit']);
  assert.deepEqual(await read('assumes', ...area, 'property', key), [writer, 'store/one-commit']);
});

test('a damaged file is the only thing to repair, and what it leaves readable stays', async (t) => {
  const f = await sample(t);
  const { doIt, write, read } = f;
  const declared = read('api/forma/system.json');
  write('api/forma/system.json', '{');
  const [issue, ...others] = (await doIt('review')).work.filter((w) => w.kind === 'system' && w.theory.startsWith('api/'));
  assert.deepEqual(others, []);
  assert.match(issue.action, /Repair api\/forma\/system.json first. The components in api\/forma\/components need the participants/);
  assert.match(print('gaps', await doIt('gaps')), /Part of this project cannot be read. Repair it to see what nobody examined/);
  write('api/forma/system.json', declared);
  assert.equal((await doIt('gaps')).incomplete, undefined);
});

test('the list decides whether an experiment tests an entry or takes it for granted', async (t) => {
  const f = await sample(t);
  const { doIt, define } = f;
  store(f);
  define(def, [
    request('tests', 'check', { examines: [writer] }),
    request('takes', 'check', { assumes: ['store/one-commit'] }),
    request('both', 'check', { examines: [key, writer] }),
  ]);
  const [both, takes, tests] = (await doIt('read', 'bounds')).experiments;
  assert.deepEqual(tests.account, { examines: [writer] });
  assert.equal(tests.assumptions, undefined);
  // An assumed property counts for its statement. Its own behaviours and
  // reasons belong to whoever examines it.
  assert.deepEqual(takes.account, { assumes: ['store/one-commit'] });
  assert.deepEqual(takes.assumptions, [{ name: 'store/one-commit', kind: 'property', title: 'One commit at a time', statement: 'Two commits never overlap.' }]);
  // The property assumes one-writer. This experiment puts it under test.
  assert.deepEqual(both.account.examines, [writer, key]);
  assert.equal(both.account.assumes, undefined);
  const refusal = async (lists) => {
    define(def, [request('one', 'check', lists)]);
    return (await doIt('read', 'bounds')).experiments.find((q) => q.id === 'one').reasons[0];
  };
  assert.match(await refusal({ examines: [key], assumes: [key] }), /one cannot examine and assume counter\/limit. Choose one/);
  // The property that is examined brings its behaviour along. That gives the
  // behaviour no other part.
  for (const lists of [{ assumes: ['counter/increment'] }, { examines: [key], assumes: ['counter/increment'] }]) {
    assert.match(await refusal(lists), /counter\/increment is a behaviour. Assume a property or an assumption/);
  }
  // The theory names the property, and that brings its reason along. Only the
  // experiment says what happens to the reason.
  const doc = { ...define(def, [request('one', 'check', { examines: [writer] })]), examines: [key] };
  const resting = async (subjects) => {
    f.save(def, { ...doc, ...subjects });
    return (await doIt('assumption', writer)).assumedIn.map((v) => [v.theory, v.experiments]);
  };
  assert.deepEqual(await resting(), []);
  assert.deepEqual(await resting({ subjects: [{ id: 'assumption:alone', meaning: 'One process counts.', refersTo: writer }] }), [[def, []]]);
});

test('an entry keeps its part whichever list, name or order leads to it', async (t) => {
  const f = await sample(t);
  const { doIt, write } = f;
  store(f, ['alone']);
  write('forma/components/store/assumptions/alone.json', { title: 'Alone', statement: 'Nothing else commits.', failsWhen: 'A second store starts.' });
  // One property under test takes the other for granted.
  write(propertyFile, { ...property, assumes: ['one-writer', 'store/one-commit'] });
  const terms = [{ id: 'property:narrow', meaning: 'It never exceeds two.', refersTo: key, dependsOn: ['assumption:alone', 'property:other'] },
    { id: 'property:other', meaning: 'Commits never overlap.', refersTo: 'store/one-commit' },
    { id: 'assumption:alone', meaning: 'One process counts.', failsWhen: 'A second one starts.', refersTo: writer }];
  const read = async (experiment, model = {}) => {
    const doc = f.define(def, [request('one', 'check', experiment)]);
    Object.assign(doc.models[0], model);
    f.save(def, { ...doc, subjects: terms });
    const { account, reasons, state } = (await doIt('read', 'bounds')).experiments.find((q) => q.id === 'one');
    return state === 'blocked' ? reasons[0] : { examines: account.examines, assumes: account.assumes };
  };
  const both = { examines: [key, 'store/one-commit'], assumes: [writer, 'store/alone'] };
  assert.deepEqual(await read({ examines: [key, 'store/one-commit'] }), both);
  assert.deepEqual(await read({ examines: ['store/one-commit', key] }), both, 'the order of the list changes nothing');
  assert.deepEqual(await read({ examines: ['other', 'narrow'] }), both, 'neither does a name of its own');
  // Whatever another term brings along is taken for granted.
  assert.deepEqual(await read({ examines: ['narrow'] }), { examines: [key], assumes: [writer, 'store/one-commit'] });
  terms.push({ id: 'state:done', meaning: 'It is full.', dependsOn: ['property:narrow'] });
  assert.deepEqual(await read({ uses: ['state:done'] }), { examines: undefined, assumes: [key] });
  // One entry in both lists, under two names.
  assert.match(await read({ examines: ['narrow'], assumes: [key] }), /one cannot examine and assume counter\/limit/);
  assert.match(await read({ examines: [writer] }, { assumes: ['alone'] }), /one examines counter\/one-writer, which its own model takes for granted/);
  // A name can stand for a behaviour. Examining it takes nothing for granted.
  terms.push({ id: 'property:reply', meaning: 'It refuses when full.', refersTo: 'counter/increment' });
  assert.deepEqual(await read({ examines: ['reply'] }), { examines: undefined, assumes: undefined });
  terms.pop();
  // A fault takes a reason away. What its model has built in stays.
  const broken = { examines: ['narrow'], control: { for: 'limit', kind: 'fault', name: 'State::safe' } };
  f.define(def, [request('limit', 'check')]);
  assert.deepEqual(await read(broken), { examines: [key], assumes: undefined });
  assert.deepEqual(await read(broken, { assumes: ['store/alone'] }), { examines: [key], assumes: ['store/alone'] });
});

test('a model never counts as evidence for what it takes for granted', async (t) => {
  const f = await sample(t);
  const { doIt, save, define, write } = f;
  const doc = define(def, [request('limit', 'check', { examines: [writer] })]);
  doc.models[0].assumes = [writer];
  save(def, doc);
  const reason = async () => (await doIt('read', 'bounds')).experiments[0].reasons[0];
  assert.match(await reason(), /limit examines counter\/one-writer, which its own model takes for granted/);
  // Whoever relies on the model reads it there, with the event that would end it.
  const page = async () => print('read', await doIt('read', 'bounds', '--model', 'main'));
  assert.match(await page(), /\nBuilt into the model\n  Assumes · counter\/one-writer · One process changes[^\n]*\n +Fails when · Two processes read/);
  // Without the entry its address is left, and the page says what it lacks.
  rmSync(join(f.root, assumptionFile));
  assert.match(await page(), /\nBuilt into the model\n  Assumes · counter\/one-writer · its words cannot be read here\n/);
  write(assumptionFile, assumption);
  // The same circle through a name in the theory's own vocabulary.
  doc.models[0].assumes = ['alone'];
  doc.subjects = [{ id: 'assumption:alone', meaning: 'One writer.', refersTo: writer }];
  save(def, doc);
  assert.match(await reason(), /which its own model takes for granted/);
  assert.match(await page(), /\nBuilt into the model\n  Assumes · alone · One writer\.\n +Fails when · Two processes read/);
  // And through a word that rests on that name.
  delete doc.models[0].assumes;
  doc.models[0].uses = ['state:full'];
  doc.subjects.push({ id: 'state:full', meaning: 'No place is left.', dependsOn: ['assumption:alone'] });
  save(def, doc);
  assert.match(await reason(), /which its own model takes for granted/);
  // Software can disagree with the model, so observing it is no circle.
  write(def + '/conformance/saved.ndjson', '{}\n');
  rmSync(join(f.root, def, 'analysis/limit.json'));
  save(def, { ...doc, experiments: [request('limit', 'trace', { examines: [writer], trace: 'conformance/saved.ndjson', observes: ['v'] })] });
  const [observed] = (await doIt('read', 'bounds')).experiments;
  assert.equal(observed.state, 'unanswered');
  assert.deepEqual(observed.account.examines, [writer]);
});

test('a deliberate fault takes nothing for granted on behalf of the property it breaks', async (t) => {
  const f = await sample(t);
  const { doIt, save, define } = f;
  const doc = define(def, [request('limit', 'check', { examines: [key] }),
    request('broken', 'check', { examines: [key], control: { for: 'limit', kind: 'fault', name: 'State::safe' } })]);
  save(def, doc);
  const [limit, broken] = (await doIt('read', 'bounds')).experiments;
  assert.deepEqual(limit.account.assumes, [writer]);
  assert.deepEqual(broken.account, { examines: [key], behaviours: ['counter/increment'], subjects: ['counter/action:add', 'counter/state:full', 'counter/state:ready'] });
  assert.equal(broken.assumptions, undefined);
});

test('a finding takes a position only on what its experiments examined', native, async (t) => {
  const f = await sample(t);
  const { doIt } = f;
  experiments(f);
  await doIt('run', 'bounds', '--name', 'two');
  const save = (...position) => doIt('find', 'bounds', 'bounded', '--on', 'limit,control', '--conclusion', 'The count stays bounded.',
    '--because', 'The guard holds.', '--reopen', 'The guard goes.', ...position);
  // An experiment that takes one writer for granted finds one writer.
  await assert.rejects(save('--supports', writer), /take counter\/one-writer for granted. Cite one that examines it/);
  await assert.rejects(save('--challenges', 'counter/increment'), /counter\/increment is a behaviour\. A finding takes a position on a property or an assumption/);
  await assert.rejects(save('--supports', 'bound'), /written COMPONENT\/ID. To take one on bound, record it as a property/);
  const saved = await save('--supports', key);
  assert.deepEqual(saved.supports, [key]);
  const [finding] = (await doIt('read', 'bounds')).findings;
  assert.deepEqual(finding.positions, [{ relationship: 'supports', ref: key, kind: 'property', title: 'A limit of two' }]);
  // One new list replaces both, and the reply names what that removes.
  const { result, selection } = await f.run(['find', 'bounds', 'bounded', '--replace', '--on', 'limit,control', '--conclusion', 'The count can grow.',
    '--because', 'The guard went.', '--reopen', 'The guard returns.', '--challenges', key]);
  assert.deepEqual([result.supports, result.challenges], [undefined, [key]]);
  assert.match(print('find', result, selection), /\nPositions removed · supports counter\/limit\n$/);
  // A position stays on the page of its property when every experiment has
  // turned to something else.
  const turned = async () => {
    f.define(def, [request('limit', 'check'), request('control', 'check'), request('again', 'check')]);
    rmSync(join(f.root, def, 'vocabulary.json'));
    return print('property', await doIt('property', key));
  };
  assert.match(await turned(), /\n  Challenges \[reopen\] · The count can grow\.\n    Cites · Model check\n/);
  experiments(f);
  await save('--replace', '--supports', key);
  assert.match(await turned(), /\n  Supports \[reopen\] · The count stays bounded\.\n    Cites · Model check\n/);
  // The address outlives the entry. Say that plainly.
  rmSync(join(f.root, propertyFile));
  assert.match(print('read', await doIt('read', 'bounds', '--finding', 'bounded')), /Supports · counter\/limit · no longer recorded/);
});

test('reviewing context requires the right area and an intact account, even with a valid Check', async (t) => {
  const { doIt, write, read, root } = await sample(t);
  for (const name of ['intent', 'src', 'tests']) cpSync(new URL('../../../examples/reminders/' + name, import.meta.url), join(root, name),
    { recursive: true, filter: (path) => !path.endsWith('/.index') });
  const ref = { record: 'behavior:reminder-fires-time-once-even', check: 'fires-once-after-restart', relationship: 'formalises' };
  write(propertyFile, { ...property, intent: [ref] });
  const save = () => doIt('--area', 'api/forma', 'context', 'counter', '--save');
  await assert.rejects(doIt('--area', 'forma', 'context', 'counter', '--save'), /No component account/);
  write('forma/components/other/component.json', { responsibility: 'Missing its declaration.' });
  assert((await doIt('review')).work.some((w) => w.theory === 'forma/components/other' && w.state === 'blocked'));
  await doIt('context', 'counter', '--save');
  const path = base + '/intent.json';
  // The saved words lead to the account, and to the entry that refers to them.
  assert.deepEqual((await doIt('impact', path)).accounts.map((v) => v.kind + '/' + v.id), ['component/counter', 'property/limit']);
  const before = read(path);
  write(behaviour, { ...response, files: ['absent.js'] });
  assert.equal((await doIt('context', 'counter')).references[0].state, 'current');
  await assert.rejects(save(), /Restore the component/);
  write(behaviour, response);
  write(words, { subjects: [{ id: 'state:ready' }] });
  await assert.rejects(save(), /Restore the component/);
  write(words, vocabulary);
  assert.equal(read(path), before);
  // Lost words leave the references. Only the comparison is gone.
  write(path, before + ' ');
  await assert.rejects(save(), /Restore the component/);
  assert.equal(read(path), before + ' ');
  const [lost] = (await doIt('context', 'counter')).references;
  assert.deepEqual([lost.state, lost.saved, lost.current.claim], ['unsaved', undefined, JSON.parse(before).references[0].words.claim]);
  assert.match(print('property', await doIt('property', key)), /Intent · Review needed\n  formalises · behavior:reminder-fires-time-once-even/);
  const damage = (await doIt('review')).work.filter((w) => w.theory === path);
  assert.deepEqual(damage.map((w) => w.action.split('. ')[0]), ['Restore the file from Git']);
  write(path, before);
  await save();
  assert.equal(read(path), before);
  // A Check says what must hold. Taking it for granted would hide the gap.
  write(assumptionFile, { ...assumption, intent: [{ ...ref, relationship: 'formalises' }] });
  assert.match(JSON.stringify((await doIt('review')).work), /Use described-by for an assumption/);
  // The same ID in another collection is another Check.
  for (const name of ['intent', 'src', 'tests']) cpSync(join(root, name), join(root, 'other', name), { recursive: true });
  write(propertyFile, { ...property, intent: [{ ...ref, root: 'other' }] });
  const named = async (collection) => (await doIt('handoff', ref.record + ':' + ref.check, '--intent-root', collection)).accounts?.map((v) => v.ref);
  assert.deepEqual([await named('.'), await named('other')], [undefined, [key]]);
});

test('Intent can arrive, change and leave without erasing the local account or changing a native result', native, async (t) => {
  const f = await sample(t);
  const { root, doIt, write, read } = f;
  experiments(f);
  await doIt('run', 'bounds', '--name', 'limit');
  for (const name of ['intent', 'src', 'tests']) cpSync(new URL('../../../examples/reminders/' + name, import.meta.url), join(root, name),
    { recursive: true, filter: (path) => !path.endsWith('/.index') });
  const record = 'behavior:reminder-fires-time-once-even';
  const ref = { record, check: 'fires-once-after-restart', relationship: 'formalises' };
  write(behaviour, { ...response, intent: [{ record, relationship: 'realises' }] });
  write(propertyFile, { ...property, intent: [ref] });
  write(base + '/component.json', { intent: [{ record: 'blueprint:only-scheduler-fires-reminders', relationship: 'described-by' }] });
  const context = () => doIt('context', 'counter');
  const save = () => doIt('context', 'counter', '--save');
  assert.deepEqual((await context()).references.map((r) => r.state), ['unsaved', 'unsaved', 'unsaved']);
  await save();
  assert.deepEqual((await doIt('review')).work, []);
  const before = read(base + '/intent.json');
  write(propertyFile, { ...property, statement: 'A different limit.', intent: [ref] });
  assert.match(print('context', await context()), /local account changed/);
  write(propertyFile, { ...property, intent: [ref] });
  const live = (await context()).references.at(-1);
  assert.equal(live.state, 'current');
  const target = record + ':' + ref.check;
  const byCheck = await doIt('checks', target);
  assert.deepEqual(byCheck.checks[0].accounts.map((v) => v.ref), [key]);
  assert.deepEqual((await doIt('checks', target, '--linked')).checks, []);
  assert.match(print('handoff', await doIt('handoff', target)), /formalises.*property counter\/limit/);
  // The promise stands beside the exact statement, without another command.
  assert.match(print('property', await doIt('property', key)), new RegExp('formalises · ' + target + ' · .*exactly'));
  const { path } = live.current;
  write(path, read(path).replace('notifies exactly', 'notifies at least'));
  const changed = await context();
  assert.equal(changed.references.at(-1).state, 'changed');
  assert.match(print('context', changed), /Saved .*exactly[\s\S]*Current .*at least/);
  // Check wording belongs to the named Check. The record's own words are intact.
  assert.deepEqual((await doIt('review')).work.map((v) => v.id), ['property/limit']);
  write(path, read(path).replace('notifies at least', 'notifies exactly').replace('within a few seconds', 'within five seconds'));
  assert.match((await context()).references.at(-1).current.holdsWhen, /five seconds/);
  assert.equal((await context()).references.at(-1).state, 'changed');
  assert(!existsSync(join(root, 'intent/.index')));
  rmSync(join(root, 'intent'), { recursive: true });
  const unavailable = (await context()).references.at(-1);
  assert.equal(unavailable.state, 'unavailable');
  assert.match(print('handoff', await doIt('handoff', target)), /Saved claim .*exactly/);
  assert.equal(unavailable.saved.claim, live.current.claim);
  await assert.rejects(save(), /Restore/);
  assert.equal(read(base + '/intent.json'), before);
  assert.equal((await doIt('read', 'bounds')).experiments[0].state, 'current');
  assert.equal(system(discover(root)).accounts.get('counter').properties[0].statement, property.statement);
  write(propertyFile, { ...property, intent: [{ ...ref, relationship: 'realises' }] });
  assert.match(JSON.stringify((await doIt('review')).work), /formalises/);
});

test('a file leads to behaviour before a theory exists, then to just the experiments affected', async (t) => {
  const f = await sample(t);
  const { doIt, root, write } = f;
  const entries = async (path = 'api/count.js') => (await doIt('impact', path)).accounts?.map((v) => v.kind + '/' + v.id);
  assert.deepEqual(await entries(), ['behaviour/increment', 'property/limit']);
  // A word leads to whatever uses it, and a file of the component to its account.
  const all = ['component/counter', 'behaviour/increment', 'property/limit'];
  assert.deepEqual(await entries(words), all);
  write('api/forma/system.json', { format: 1, participants: [{ kind: 'component', name: 'Counter', id: 'counter', files: ['count.js'] }] });
  assert.deepEqual(await entries(), all);
  const first = await doIt('index');
  assert.deepEqual([first.counts.behaviours, first.counts.properties, first.counts.assumptions], [1, 1, 1]);
  assert.equal(first.state, 'reused');
  const answers = (path = propertyFile) => doIt('impact', path);
  assert.deepEqual((await answers()).affected, []);
  // An assumption that points at a file is there to be read before the file
  // changes, whether a component or a theory states it.
  assert.equal((await doIt('impact', 'api/count.js')).assumptions, undefined);
  write(assumptionFile, { ...assumption, files: ['count.js'] });
  const relied = await doIt('impact', 'api/count.js');
  assert.deepEqual(relied.assumptions, [{ name: writer, title: assumption.title, statement: assumption.statement, failsWhen: assumption.failsWhen }]);
  assert.match(print('impact', relied), /Taken for granted about these files\n.*one-writer · One process changes[^\n]*\n +Fails when · Two processes read/);
  write(assumptionFile, assumption);
  experiments(f);
  // A term that stands for the assumption has the event of the entry.
  const terms = JSON.parse(f.read(def + '/vocabulary.json'));
  terms.subjects.push({ id: 'assumption:single', meaning: 'Nobody else counts.', refersTo: writer, watch: ['project:api/count.js'] });
  write(def + '/vocabulary.json', terms);
  assert.deepEqual((await doIt('impact', 'api/count.js')).assumptions,
    [{ theory: def, name: 'single', statement: 'Nobody else counts.', failsWhen: assumption.failsWhen, refersTo: writer, title: assumption.title }]);
  assert.match(print('subject', await doIt('subject', 'property:bound')), /Component entry · counter\/limit · forma --project \. component counter/);
  const effects = [['again', 'review'], ['limit', 'review']];
  // An edited assumption reaches every experiment that rests on it.
  for (const path of [propertyFile, assumptionFile]) assert.deepEqual((await answers(path)).affected.map((v) => [v.experiment, v.effect]), effects);
  const account = async () => (await doIt('map')).system.accounts[0];
  const [limit] = (await account()).properties, [alone] = (await account()).assumptions;
  assert.deepEqual(limit.treatments, [{ theory: def, experiments: ['again', 'limit'] }]);
  assert.deepEqual([alone.treatments, alone.assumedBy, alone.assumedIn], [[], [key], [{ theory: def, experiments: ['again', 'limit'] }]]);
  assert.equal((await doIt('map')).theories[0].experiments.find((e) => e.id === 'limit').bindings[0].term, 'State::safe');
  write(base + '/properties/new.json', { ...property, title: 'Other' });
  assert.equal((await doIt('index')).counts.properties, 2);
  assert.deepEqual((await account()).properties[1].treatments, []);
  rmSync(join(root, base, 'properties/new.json'));
  assert.equal((await account()).properties.length, 1);
  assert.deepEqual((await doIt('map', 'bounds')).system.accounts[0], await account());
  // A second owner rests on the same assumption. Every reading has one order.
  store(f, [writer], 'counter-log');
  const relying = async (...args) => (await doIt('map', ...args)).system.accounts[0].assumptions[0].assumedBy;
  assert.deepEqual([await relying(), await relying('bounds')], Array(2).fill(['counter-log/one-commit', key]));
  rmSync(join(root, 'forma/components'), { recursive: true });
  // A theory leads to the entries it names before it has an experiment.
  write('forma/theories/plan/theory.json', { format: 4, title: 'A plan', examines: [key] });
  assert.deepEqual(await entries('forma/theories/plan/theory.json'), ['property/limit', 'behaviour/increment']);
  write('api/forma/view.json', { format: 1 });
  const parent = await doIt('map');
  assert.equal(parent.system.accounts, undefined);
  assert.equal(parent.theories[0].experiments.find((e) => e.id === 'limit').state, 'blocked');
});

test('a reader moves from the response to a challenge and back, without inheriting every experiment', native, async (t) => {
  const f = await sample(t);
  const { doIt, write } = f;
  const show = async (cmd, ...args) => {
    const { result, selection } = await f.run([cmd, ...args]);
    return print(cmd, result, selection);
  };
  const first = await show('component', 'counter');
  assert.match(first, /Count accepted requests[\s\S]*Behaviours[\s\S]*behaviour counter\/increment[\s\S]*Properties[\s\S]*property counter\/limit[\s\S]*Assumptions[\s\S]*assumption counter\/one-writer/);
  assert.doesNotMatch(first, /model|experiment|Spock/i);
  assert.match(await show('behaviours', 'counter'), /Increment/);
  assert.match(await show('properties', 'counter'), /A limit of two · Design constraint · no finding yet/);
  const response = await show('behaviour', 'counter/increment');
  assert.match(response, /property counter\/limit/);
  assert.doesNotMatch(response, /Ready → Increment/);
  assert.match(await show('behaviour', 'counter/increment', '--details'), /Ready → Increment → Full/);
  const alone = await show('property', key);
  assert.match(alone, /No investigation[\s\S]*Assumes[\s\S]*One writer|Assumes[\s\S]*One writer[\s\S]*No investigation/);
  assert.match(await show('assumption', writer), /Participants[\s\S]*Person[\s\S]*Assumed by[\s\S]*A limit of two[\s\S]*No experiment here examines this assumption/);
  // The other side can see what is expected of it.
  assert.match(await show('system', 'person'), /Expected by others[\s\S]*One writer/);
  assert.match(await show('system', 'counter'), /component counter/);
  await assert.rejects(doIt('component', 'person'), /No component/);
  await assert.rejects(doIt('property', 'limit'), /COMPONENT\/ID/);
  await assert.rejects(doIt('behaviour', key), /No behaviour/);
  await assert.rejects(doIt('assumption', key), /No assumption/);
  await assert.rejects(doIt('component'), /forma component COMPONENT/);
  experiments(f);
  write('other/forma/theories/limit/theory.json', { format: 4, title: 'Another route', examines: [key] });
  const result = await doIt('property', key);
  assert.equal(result.evidence.length, 2);
  assert.deepEqual(result.evidence[0].experiments.map((e) => e.id), ['again', 'limit']);
  assert.equal(result.evidence[1].experiments.length, 0);
  assert.match(print('property', result), /No experiment selected/);
  assert.equal((await doIt('--area', 'forma', 'property', key)).evidence.length, 1);
  await doIt('run', 'bounds', '--name', 'guarded');
  // The words and the exact version meet before anyone has judged them.
  assert.match(await show('property', key), /Checked as · State::safe · .*count\.spock:5[\s\S]*fn safe\(self\) -> Bool/);
  await doIt('find', 'bounds', 'guard', '--on', 'limit', '--conclusion', 'The guard keeps the counter below three.',
    '--because', 'The invariant holds.', '--reopen', 'The guard changes.', '--supports', key);
  const answer = await show('property', key);
  assert.match(answer, /Supports · The guard/);
  assert.match(answer, /Cites · Model check/);
  assert.doesNotMatch(answer, /run guarded/);
  assert.match(await show('property', key, '--details'), /Model check · limit.*run guarded[\s\S]*One counter/);
  assert.doesNotMatch(answer, /control/);
  assert.match(await show('properties'), /A limit of two · Design constraint · supported by 1 finding/);
  assert.match(await show('read', 'bounds', '--finding', 'guard'), /Supports .*property counter\/limit/);
});

test('a response leads to a finding without giving the rejected prediction a property', native, async (t) => {
  const { doIt, root, define, write } = await sample(t);
  rmSync(join(root, propertyFile));
  define(def, [request('limit', 'check', { examines: ['counter/increment'] }), request('other', 'check')]);
  await doIt('run', 'bounds', '--name', 'guarded');
  await doIt('find', 'bounds', 'bounded', '--on', 'limit', '--conclusion', 'The counter stops at two.',
    '--because', 'The guard is present.', '--reopen', 'The guard changes.');
  const response = () => doIt('behaviour', 'counter/increment');
  const r = await response();
  assert.deepEqual(r.properties, []);
  assert.deepEqual(r.evidence[0].experiments.map((q) => [q.id, q.checked?.map((d) => d.name)]), [['limit', ['State::safe']]]);
  assert.match(print('behaviour', r), /Related finding · The counter stops at two/);
  // Replacing a check with a different kind of experiment must not
  // change which operation the conclusion actually cites.
  const replace = request('limit', 'prove', { examines: ['counter/increment'] });
  define(def, [replace]);
  const changed = await response();
  assert.equal(changed.evidence[0].findings[0].state, 'reopen');
  assert.equal(changed.evidence[0].findings[0].evidence[0].operation, 'check');
  assert.match(print('behaviour', changed), /Cites · Model check/);
  write(propertyFile, property);
  assert.deepEqual((await doIt('property', key)).evidence, []);
});

test('a project reading names properties and assumptions nobody examined, and reasons that run in a circle', native, async (t) => {
  const f = await sample(t);
  const { doIt, write } = f;
  const open = async () => {
    const { gaps, unexamined, circular } = await doIt('gaps');
    const refs = (kind) => unexamined?.filter((v) => v.kind === kind).map((v) => v.ref) ?? [];
    return { gaps, stated: refs('property'), unexamined: refs('assumption'), circular };
  };
  assert.deepEqual((await open()).unexamined, [writer]);
  assert.deepEqual((await open()).stated, [key]);
  assert.match(print('gaps', await doIt('gaps')), /Stated, and examined nowhere here\n  A limit of two · forma .*property counter\/limit\n/);
  assert.match(print('gaps', await doIt('gaps')), /Taken for granted, and examined nowhere here[\s\S]*One writer[\s\S]*Fails when · Two processes read/);
  store(f);
  write(assumptionFile, { ...assumption, properties: ['store/one-commit'] });
  assert.deepEqual((await open()).unexamined, [writer], 'a property nobody judged gives no support');
  store(f, [writer]);
  assert.deepEqual((await open()).circular, [[writer, 'store/one-commit', writer]]);
  assert.match(print('gaps', await doIt('gaps')), /Each of these rests on the next[\s\S]*counter\/one-writer → store\/one-commit → counter\/one-writer/);
  // An open question never turns into outstanding review work.
  assert.deepEqual((await doIt('review')).work, []);
  store(f);
  f.save(def, { ...f.define(def, [request('limit', 'check', { examines: ['store/one-commit'] })]), about: ['counter'] });
  await doIt('run', 'bounds', '--name', 'two');
  assert.deepEqual((await open()).unexamined, [writer], 'an answer alone takes no position');
  assert.deepEqual((await open()).stated, [key], 'an experiment examines the other property');
  // One theory or area cannot show that nobody else examined it, and says so.
  assert.deepEqual((await doIt('map')).unexamined.map((v) => v.ref), [key, writer]);
  for (const narrow of [['bounds'], ['--area', 'api/forma']]) {
    const map = await doIt('map', ...narrow);
    assert.deepEqual([map.incomplete, map.unexamined], [true, undefined]);
    const { result, selection } = await f.run(['gaps', ...narrow]);
    assert.deepEqual([result.incomplete, result.unexamined], [true, undefined]);
    assert.match(print('gaps', result, selection), /Use forma --project \. gaps without (?:a theory|--area) for the whole project\.\n[\s\S]*\n\nWhat nobody examined shows only in the whole project\.\n/);
  }
  await doIt('find', 'bounds', 'commits', '--on', 'limit', '--conclusion', 'Commits never overlap.', '--because', 'One at a time.',
    '--reopen', 'A second store.', '--supports', 'store/one-commit');
  assert.deepEqual((await open()).unexamined, []);
  assert.match(print('assumption', await doIt('assumption', writer)), /Would follow from[\s\S]*One commit at a time · Hypothesis · supported by 1 finding/);
});

test('what a theory states for itself appears where a maintainer looks for it', async (t) => {
  const f = await sample(t);
  const { doIt } = f;
  const show = async (...args) => print(args[0], await doIt(...args));
  const doc = f.define(def, [request('limit', 'check', { examines: ['small'], assumes: ['alone', 'named'] })]);
  doc.models[0].assumes = ['kept', writer];
  f.save(def, { ...doc, about: ['counter'], subjects: [
    { id: 'property:small', meaning: 'It stays small.' }, { id: 'state:full', meaning: 'Two increments have arrived.' },
    { id: 'assumption:alone', meaning: 'Nobody else counts.', failsWhen: 'A second counter starts.' },
    { id: 'assumption:named', meaning: 'One writer.', refersTo: writer }, { id: 'assumption:kept', meaning: 'Two at most.', refersTo: key },
  ] });
  const [stated] = (await doIt('assumptions')).theories;
  assert.deepEqual(stated, { theory: def, assumptions: [{ id: 'alone', statement: 'Nobody else counts.', failsWhen: 'A second counter starts.', experiments: ['limit'] }] });
  assert.match(await show('assumptions'), /One writer[^\n]*\n[\s\S]*Stated in bounds\n  alone · Nobody else counts. · forma [^\n]*subject assumption:alone\n    Fails when · A second counter starts/);
  assert.match(await show('properties', 'counter'), /Stated in bounds\n  small · It stays small/);
  assert.deepEqual((await doIt('gaps', 'bounds')).gaps.filter((g) => g.kind === 'assumption'), [], 'the entry has an event');
  assert.equal((await doIt('assumptions', 'person').catch((e) => e.message)), 'No component “person” here. See forma --project . system and forma --project . review.');
  assert.equal((await doIt('behaviours')).theories, undefined);
  // The same word can have a home in a component.
  const full = await doIt('subject', 'state:full');
  assert.deepEqual(full.components, [{ component: 'counter', title: 'Full', meaning: 'The next increment is refused.' }]);
  assert.match(print('subject', full), /Component counter · The next increment is refused. · forma [^\n]*component counter\n  bounds · Two increments have arrived/);
  // A theory is easy to take for a component. Say where its words are.
  await assert.rejects(doIt('assumption', 'bounds/alone'), /bounds is a theory. Use forma --project \. subject assumption:alone/);
  for (const args of [['component', 'bounds'], ['behaviour', 'bounds/alone']]) await assert.rejects(doIt(...args), /bounds is a theory. Use forma --project \. read bounds\.$/);
  // Another theory of that name has nothing to do with this component.
  f.save('other/forma/theories/bounds', { format: 4, title: 'Something else', subjects: [{ id: 'property:far', meaning: 'It stays far.' }] });
  assert.deepEqual((await doIt('properties', 'counter')).theories.map((v) => v.theory), [def]);
  await assert.rejects(doIt('component', 'bounds'), /bounds is a theory\. Use forma --project \. read \.\/bounds or forma --project \. read other\/bounds\.$/);
  // Where a component has the name as well, it comes first.
  f.save('other/forma/theories/counter', { format: 4, title: 'Something else' });
  assert.equal((await doIt('component', 'counter')).responsibility, 'Count accepted requests.');
  // A word of an imported model can stand for a property. Findings judge that
  // one, so nobody has to say what would end it.
  const near = f.define('forma/theories/near', [request('limit', 'check')], 'model count {}', 'designs/near.spock');
  near.models[0].imports = [def + '#main'];
  f.save('forma/theories/near', near);
  const { experiments: [limit], gaps } = await doIt('read', 'near');
  assert.deepEqual([limit.assumptions.map((a) => a.refersTo ?? a.name), gaps.filter((g) => g.kind === 'assumption')], [[key, writer], []]);
  // The word belongs to that theory. The entry beside it belongs to none.
  assert.deepEqual((await doIt('read', 'near', '--model', 'main')).assumptions.map((a) => [a.name, a.theory]), [['kept', def], [writer, undefined]]);
});

test('each named participant and both ends of an exchange lead to the owning behaviour only once', async (t) => {
  const { write, doIt } = await sample(t);
  const file = 'forma/system.json';
  const counter = { component: 'counter', id: 'increment', title: 'Increment' };
  write(file, { format: 1, participants: [
    { kind: 'component', id: 'client', name: 'Client' },
    { kind: 'actor', id: 'person', name: 'Operator' },
    { kind: 'component', id: 'peer', name: 'Peer' },
  ], interactions: [
    { id: 'add', title: 'Request an increment', from: 'client', to: 'counter' },
    { id: 'read', title: 'Read the total', from: 'peer', to: 'counter' },
  ] });
  write(behaviour, { ...response, participants: ['person', 'client'] });
  for (const id of ['client', 'person', 'add']) {
    const located = await doIt('system', id);
    assert.deepEqual(located.focus.participatesIn, [counter]);
    assert.match(print('system', located), /Related behaviours[\s\S]+behaviour counter\/increment/);
  }
  const client = await doIt('component', 'client');
  assert.deepEqual([client.behaviours, client.properties, client.assumptions], [[], [], []]);
  assert.match(print('component', client), /Related behaviours[\s\S]+behaviour counter\/increment/);
  assert.deepEqual((await doIt('behaviours', 'client')).participatesIn, [counter]);
  for (const id of ['peer', 'read', 'counter']) {
    assert.equal((await doIt('system', id)).focus.participatesIn, undefined);
  }
  // An assumption reaches whoever has to keep it, by the same rule.
  const expected = { component: 'counter', id: 'one-writer', title: 'One writer' };
  write(assumptionFile, { ...assumption, participants: ['client'], interactions: ['read'] });
  for (const id of ['client', 'peer', 'read']) assert.deepEqual((await doIt('system', id)).focus.expectedBy, [expected]);
  assert.deepEqual((await doIt('assumptions', 'client')).expectedBy, [expected]);
  assert.equal((await doIt('system', 'counter')).focus.expectedBy, undefined);
  write(behaviour, { ...response, interactions: ['read'] });
  assert.equal((await doIt('system', 'client')).focus.participatesIn, undefined);
  assert.deepEqual((await doIt('system', 'peer')).focus.participatesIn, [counter]);
  // Only the assumption still names the client. A narrow reading keeps it.
  assert.deepEqual((await doIt('--area', 'api/forma', 'system')).participants.map((p) => p.id), ['client', 'counter', 'peer']);
});

// One property in words can have several exact versions, or none.
const bounded = counter + `impl State {
    fn small(self) -> Bool { self.v < 2 }
    fn done() -> Temporal { eventually(fn(s: State) { s.v == 2 }) }
}
model cut { ..count; constraints = [State::small]; deadlock = true; }
model steady { ..count; invariants = []; properties = [State::done]; fairness = [weakly_fair(State::inc)]; }
model proof { ..steady; inductive = [State::safe]; }
`;

test('a component page says how far each search went, what it took for granted and what nobody checked', native, async (t) => {
  const f = await sample(t), { doIt } = f;
  const doc = f.define(def, [request('cut', 'check', { target: 'cut', examines: [key] }),
    request('steady', 'check', { target: 'steady', examines: [key], expect: 'no-counterexample' }),
    request('proof', 'prove', { target: 'proof', examines: ['done'] }),
    request('fails', 'check', { target: 'cut', examines: [key], expect: 'counterexample' })], bounded);
  f.write(base + '/properties/arrives.json', { title: 'It gets there', statement: 'The counter reaches two.', behaviours: ['increment'], assumes: ['one-writer'] });
  doc.subjects = [{ id: 'property:done', meaning: 'It ends.', refersTo: 'counter/arrives',
    bindings: [{ file: 'implementations/count.spock', term: 'fn done()', experiments: ['proof'] }] }];
  f.save(def, doc);
  await doIt('run', 'bounds', '--name', 'all');
  const show = async (...args) => { const { cmd, result, selection } = await f.run(args); return print(cmd, result, selection); };
  const property = await show('property', key, '--details');
  assert.match(property, /Model check · cut \[no-counterexample · restricted by State::small · run all\]\n    Under test · The counter never exceeds two\./);
  assert.match(property, /Model check · fails \[no-counterexample · restricted by State::small · unexpected · run all\]\n    Expected to fail · /);
  assert.match(property, /Checked as · State::done · [^\n]*\n      fn done[^\n]*\n    In · [a-z, ]+\n    Assumes weak fairness · State::inc\n    Broken by · nothing here today/);
  // The constraint ended the search early. Nobody checked it. A deadlock was
  // looked for, and that says nothing about the property.
  assert.doesNotMatch(property, /Checked as · (?:State::small|deadlock)/);
  assert.match(property, /\n  Assumes · counter\/one-writer · One process changes[^\n]*\n +Fails when · Two processes read/);
  assert.match(await show('behaviour', 'counter/increment', '--details'), /cut \[no-counterexample · restricted by State::small · run all\]/);
  // The proof was about another property. This one it left alone.
  assert.match(await show('property', 'counter/arrives'), /  Not decided · State::done · /);
  assert.doesNotMatch(await show('property', 'counter/arrives'), /Checked as/);
  assert.match(await show('read', 'bounds', 'proof'), /Examines · It gets there · forma --project \. property counter\/arrives\n[\s\S]*Not decided\n  liveness · eventually · State::done[^\n]*\n    property:done · It ends\.\n      Stands for · It gets there · counter\/arrives/);
  assert.match(await show('handoff', 'bounds'), /  Under test · [^\n]*\n  Examines · It gets there · counter\/arrives/);
  assert.match(await show('runs', 'bounds'), /cut no-counterexample \(restricted by State::small\)/);
});

test('a result about one entry is not read as a result about its neighbour', native, async (t) => {
  const f = await sample(t), { doIt } = f;
  f.write(base + '/properties/even.json', { title: 'Even', statement: 'The count is even.', behaviours: ['increment'], assumes: ['one-writer'] });
  const doc = f.define(def, [request('limit', 'check', { examines: ['bound', 'counter/even'] })]);
  doc.subjects = [{ id: 'property:bound', meaning: 'Two at most.', refersTo: key,
    bindings: [{ file: 'implementations/count.spock', term: 'fn safe(self)', experiments: ['limit'] }] }];
  f.save(def, doc);
  await doIt('run', 'bounds', '--name', 'all');
  const page = async (ref) => print('property', await doIt('property', ref));
  assert.match(await page(key), /  Checked as · State::safe · /);
  assert.match(await page('counter/even'), /  Checked for counter\/limit, not for these words · State::safe · /);
  // An answer that leaves the property open still speaks about the neighbour.
  f.write(def + '/implementations/count.spock', 'const TOP: Nat;\nfn enough() -> Bool { TOP > 5 }\n' +
    counter.replace('model count {', 'model count {\n    const TOP = 2;\n    assumptions = [enough];'));
  await doIt('run', 'bounds', '--name', 'open');
  assert.match(await page(key), /  Not decided · State::safe · /);
  assert.match(await page('counter/even'), /  Not decided for counter\/limit, not for these words · State::safe · /);
  // A search stops at the first violation. It settles nothing about the other
  // property, and the page of each one says which it was.
  doc.subjects.push({ id: 'property:even', meaning: 'Never one.', refersTo: 'counter/even',
    bindings: [{ file: 'implementations/count.spock', term: 'fn even(self)', experiments: ['limit'] }] });
  Object.assign(doc.experiments[0], { examines: ['bound', 'even'], expect: 'counterexample' });
  doc.experiments.push(request('other', 'check', { target: 'other', examines: ['bound'] }));
  f.save(def, doc);
  f.write(def + '/implementations/count.spock', counter.replace('invariants = [State::safe]', 'invariants = [State::safe, State::even]') +
    'impl State { fn even(self) -> Bool { self.v != 1 } }\nmodel other { ..count; invariants = [State::safe]; }\n');
  await doIt('run', 'bounds', '--name', 'broken');
  assert.match(await page('counter/even'), /\n  Checked as · State::even · [^\n]*\n      fn even[^\n]*\n    In · limit\n    Broken by · limit\n/);
  // A second search went on to the end. It hides nothing of the first one,
  // and each says which experiment it was. Their one text stands once.
  assert.match(await page(key), /\n  Not decided · State::safe · [^\n]*\n      fn safe[^\n]*\n    In · limit\n    Broken by · nothing here today\n  Checked as · State::safe · [^\n]*\n    In · other\n    Broken by/);
});

test('a behaviour that an experiment examines is named beside its result, and one that a property brings along is not', native, async (t) => {
  const f = await sample(t), { doIt } = f, title = JSON.parse(f.read(base + '/behaviours/increment.json')).title;
  f.define(def, [request('happens', 'check', { examines: ['counter/increment'] }), request('limit', 'check', { examines: [key] })]);
  const show = async (...args) => { const { cmd, result, selection } = await f.run(args); return print(cmd, result, selection); };
  const examined = (text) => text.split('\n').filter((line) => /^ *Examines · /.test(line)).map((line) => line.trim());
  assert.deepEqual(examined(await show('trial', 'bounds')), ['Examines · ' + title + ' · counter/increment', 'Examines · A limit of two · ' + key]);
  assert.deepEqual(examined(await show('read', 'bounds', 'happens')), ['Examines · ' + title + ' · forma --project . behaviour counter/increment']);
  await doIt('run', 'bounds', '--name', 'both');
  assert.deepEqual(examined(await show('read', 'bounds', 'happens')), ['Examines · ' + title + ' · forma --project . behaviour counter/increment']);
  assert.deepEqual(examined(await show('handoff', 'bounds')), ['Examines · ' + title + ' · counter/increment', 'Examines · A limit of two · ' + key]);
});

test('a blocked experiment still counts for what it was meant to address', async (t) => {
  const f = await sample(t), { doIt, root, write } = f;
  // The theory says nothing about its scope. Only the experiment does.
  const doc = f.define(def, [request('limit', 'check', { examines: ['bound'], assumes: ['alone'], watch: ['project:rules.md'] })]);
  doc.subjects = [{ id: 'property:bound', meaning: 'Two at most.', refersTo: key }, { id: 'assumption:alone', meaning: 'Nobody else counts.', failsWhen: 'Two do.' }];
  f.save(def, doc);
  write('rules.md', 'Two at most.');
  const show = async (...args) => { const { cmd, result, selection } = await f.run(args); return print(cmd, result, selection); };
  const outside = (await doIt('gaps')).outside.map((p) => p.id);
  assert(!outside.includes('counter'));
  rmSync(join(root, 'rules.md'));
  const gaps = await doIt('gaps');
  assert.deepEqual([gaps.incomplete, gaps.unexamined, gaps.outside], [true, undefined, undefined]);
  assert.match(await show('gaps'), /Part of this project cannot be read\. Repair it to see what nobody examined\./);
  assert.doesNotMatch(await show('review'), /nobody examined/, 'the count after a review follows the same list');
  assert.equal((await doIt('map')).unexamined, undefined);
  assert.doesNotMatch(await show('system', 'counter'), /No theory refers to this part/);
  assert.match(await show('property', key), /\n  forma --project \. read bounds\n/);
  assert.deepEqual((await doIt('property', key)).evidence.map((v) => v.experiments.map((q) => q.id)), [['limit']]);
  // Only the answer is out of reach. What it was to rest on can be read, and
  // so can the entries that an edit to its source would concern.
  const words = /Assumes · alone · Nobody else counts\.\n +Fails when · Two do\.[\s\S]*Assumes · counter\/one-writer · One process changes/;
  for (const args of [['read', 'bounds', 'limit'], ['read', 'bounds'], ['handoff', 'bounds']]) assert.match(await show(...args), words, args.join(' '));
  assert.match(await show('read', 'bounds', 'limit'), /\nExamines · A limit of two · forma --project \. property counter\/limit\n/);
  assert.deepEqual((await doIt('impact', def + '/implementations/count.spock')).accounts.map((a) => a.component + '/' + a.id), [key, 'counter/increment']);
  // Without the property its reasons are out of reach. The rest is not.
  rmSync(join(root, propertyFile));
  for (const args of [['read', 'bounds', 'limit'], ['read', 'bounds'], ['handoff', 'bounds']]) {
    const page = await show(...args);
    assert.match(page, /Assumes · alone · Nobody else counts\.\n +Fails when · Two do\./, args.join(' '));
    assert.doesNotMatch(page, /No assumption is named here/);
  }
  assert.doesNotMatch(await show('system', 'counter'), /No theory refers to this part/);
  // No model is at fault, so the advice leads to the two files that name it.
  assert.deepEqual((await doIt('review')).work.filter((w) => w.kind === 'theory').map((w) => [w.reasons[0].split('. ')[0], w.action]),
    [['Missing or invalid counter/limit', 'Repair about or examines in ' + def + '/theory.json, or refersTo in ' + def + '/vocabulary.json.']]);
  // A theory that lost one entry stays on the page of the other one. So does
  // an experiment that takes the other one for granted.
  f.save('forma/theories/plan', { format: 4, title: 'A plan', examines: [key, writer] });
  doc.experiments[0].assumes.push(writer);
  f.save(def, doc);
  const { evidence, assumedIn } = await doIt('assumption', writer);
  assert.deepEqual([evidence, assumedIn].map((list) => list.map((v) => v.theory)), [['forma/theories/plan'], [def]]);
  // A file that nobody could connect is not a file without a connection.
  const gone = await show('impact', propertyFile);
  assert.match(gone, /No dependency was found\. A part below could not be read, and it may lead here\.\n  Incomplete · bounds · limit · Missing or invalid counter\/limit/);
  assert.doesNotMatch(gone, /No declared dependency/);
});

test('an observation that examines what its model takes for granted keeps the event that would end it', async (t) => {
  const f = await sample(t), { doIt, write } = f;
  const doc = f.define(def, [request('limit', 'check'), request('seen', 'trace', { trace: 'conformance/seen.ndjson', observes: ['v'], examines: [writer] })]);
  doc.subjects = [{ id: 'assumption:single', meaning: 'One tick, one step.', refersTo: writer }];
  doc.models[0].assumes = ['single'];
  f.save(def, doc);
  write(def + '/conformance/seen.ndjson', '{"state":{"v":0}}\n');
  const [limit, seen] = (await doIt('read', 'bounds')).experiments;
  assert.deepEqual(seen.assumptions, limit.assumptions);
  assert.equal(seen.assumptions[0].failsWhen, assumption.failsWhen);
});
