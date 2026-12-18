import assert from 'node:assert/strict';
import { cpSync, existsSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { discover } from '../../../library/src/project.mjs';
import { system } from '../../../library/src/system.mjs';
import { print } from '../src/print.mjs';
import { fixture, native, request } from './fixture.mjs';

const base = 'api/forma/components/counter';
const subject = base + '/vocabulary.json';
const behaviour = base + '/behaviours/increment.json';
const claimFile = base + '/claims/limit.json';
const key = 'counter/limit';
const def = 'forma/theories/bounds';
const vocabulary = { subjects: [
  { id: 'state:ready', title: 'Ready', meaning: 'The counter can accept another increment.' },
  { id: 'state:full', title: 'Full', meaning: 'The next increment is refused.' },
  { id: 'action:add', title: 'Increment', meaning: 'Increase the counter.' },
  { id: 'premise:single', meaning: 'There is one writer.' },
  { id: 'entity:other', meaning: 'A different counter.' },
] };
const response = { title: 'Increment', description: 'The counter refuses further increments when full.',
  interactions: ['add'], files: ['count.js'], transitions: [
    { from: 'state:ready', action: 'action:add', when: 'One place remains.', to: 'state:full', effect: 'The counter reaches two.' },
  ] };
const claim = { title: 'A limit of two', statement: 'The counter never exceeds two.',
  behaviours: ['increment'], uses: ['premise:single'], origin: 'constraint' };

async function sample(t) {
  const f = fixture(t);
  await f.doIt('root', 'Counting');
  f.write('forma/system.json', { format: 1, participants: [{ kind: 'actor', name: 'Person', id: 'person' }],
    interactions: [{ id: 'add', title: 'Request an increment', from: 'person', to: 'counter' }] });
  f.write('api/forma/system.json', { format: 1, participants: [{ kind: 'component', name: 'Counter', id: 'counter' }] });
  f.write('api/count.js', 'export const limit = 2;');
  f.write(base + '/component.json', { responsibility: 'Count accepted requests.' });
  f.write(subject, vocabulary);
  f.write(behaviour, response);
  f.write(claimFile, claim);
  return f;
}

function experiments(f) {
  const doc = f.define(def, [request('limit', 'check'), request('control', 'check'), request('again', 'check', { claims: [key] })]);
  doc.subjects = [
    { id: 'claim:bound', meaning: 'A counter is bounded by two.', refersTo: key,
      bindings: [{ file: 'implementations/count.spock', term: 'State::safe', experiments: ['limit'] }] },
    { id: 'state:done', meaning: 'A terminal count.', refersTo: 'counter/state:full' },
  ];
  f.save(def, doc);
}

test('a changed claim needs interpretation only for the experiments using it', native, async (t) => {
  const f = await sample(t);
  const { doIt, read, write } = f;
  experiments(f);
  const saved = await doIt('run', 'bounds', '--name', 'two');
  const limit = saved.answers.find((a) => a.id === 'limit');
  assert.deepEqual(limit.input.structure.map((p) => p.id), ['add', 'counter', 'person']);
  assert.deepEqual(limit.input.account.map((p) => p.ref), [
    'counter/increment', key, 'counter/action:add', 'counter/premise:single', 'counter/state:full', 'counter/state:ready',
  ]);
  assert.equal(saved.answers.find((a) => a.id === 'control').input.account, undefined);
  const original = read(def + '/runs/two.json');
  const args = ['find', 'bounds', 'bounded', '--conclusion', 'The model respects the limit.', '--because', 'Each step is guarded.', '--reopen', 'An increment can skip the guard.'];
  await assert.rejects(doIt(...args, '--on', 'control', '--supports', key), /No selected experiment/);
  await assert.rejects(doIt(...args, '--on', 'limit', '--supports', key, '--challenges', key), /one relationship/);
  await doIt(...args, '--on', 'limit', '--supports', key);
  write(subject, { subjects: vocabulary.subjects.slice(0, -1) });
  write(base + '/claims/other.json', { ...claim, origin: 'hypothesis' });
  write(base + '/component.json', { responsibility: 'Count each request.' });
  assert.deepEqual((await doIt('review')).work, []);
  write(claimFile, { ...claim, origin: 'requirement' });
  const check = async (reason) => {
    const reading = await doIt('read', 'bounds');
    const [limit, control, again] = reading.experiments;
    assert.equal(control.state, 'current');
    assert.equal(limit.state, 'review');
    assert.deepEqual(limit.reasons, [reason]);
    assert.equal(again.state, 'review');
    assert.equal(reading.findings[0].state, 'reopen');
  };
  await check('component claim counter/limit');
  write(claimFile, claim);
  write(behaviour, { ...response, description: 'A full counter reports the current count.' });
  await check('component behaviour counter/increment');
  write(behaviour, response);
  write(subject, { subjects: vocabulary.subjects.map((s) => s.id === 'premise:single' ? { ...s, meaning: 'At most one writer.' } : s) });
  await check('component subject counter/premise:single');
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
  write(claimFile, { ...claim, behaviours: ['missing'] });
  await blocked(/Unknown behaviours entry/);
  write(claimFile, { ...claim, condition: 'today' });
  await blocked(/Unknown field/);
  write(claimFile, claim);
  write(behaviour, { ...response, interactions: ['counter'] });
  await blocked(/Unknown interactions/);
  write(behaviour, { ...response, transitions: [{ ...response.transitions[0], to: 'action:add' }] });
  await blocked(/local state/);
  write(behaviour, response);
  write(subject, { subjects: [...vocabulary.subjects, vocabulary.subjects[0]] });
  await blocked(/Duplicate ID/);
  write(subject, vocabulary);
  renameSync(join(root, claimFile), join(root, 'target.json'));
  symlinkSync(join(root, 'target.json'), join(root, claimFile));
  await blocked(/symbolic link/);
  write('forma/components/person/component.json', { responsibility: 'Act.' });
  assert.match(JSON.stringify((await doIt('review')).work), /Declare person as a component/);
});

test('reviewing context requires the right area and an intact account, even with a valid Check', async (t) => {
  const { doIt, write, read, root } = await sample(t);
  for (const name of ['intent', 'src', 'tests']) cpSync(new URL('../../../examples/reminders/' + name, import.meta.url), join(root, name),
    { recursive: true, filter: (path) => !path.endsWith('/.index') });
  const ref = { record: 'behavior:reminder-fires-time-once-even', check: 'fires-once-after-restart', relationship: 'formalises' };
  write(claimFile, { ...claim, intent: [ref] });
  const save = () => doIt('--area', 'api/forma', 'context', 'counter', '--save');
  await assert.rejects(doIt('--area', 'forma', 'context', 'counter', '--save'), /No component account/);
  write('forma/components/other/component.json', { responsibility: 'Missing its declaration.' });
  assert((await doIt('review')).work.some((w) => w.theory === 'forma/components/other' && w.state === 'blocked'));
  await doIt('context', 'counter', '--save');
  const path = base + '/intent.json';
  const before = read(path);
  write(behaviour, { ...response, files: ['absent.js'] });
  assert.equal((await doIt('context', 'counter')).references[0].state, 'current');
  await assert.rejects(save(), /Restore the component/);
  write(behaviour, response);
  write(subject, { subjects: [{ id: 'state:ready' }] });
  await assert.rejects(save(), /Restore the component/);
  write(subject, vocabulary);
  assert.equal(read(path), before);
  write(path, before + ' ');
  await assert.rejects(save(), /Restore the component/);
  assert.equal(read(path), before + ' ');
  write(path, before);
  await save();
  assert.equal(read(path), before);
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
  write(claimFile, { ...claim, intent: [ref] });
  write(base + '/component.json', { intent: [{ record: 'blueprint:only-scheduler-fires-reminders', relationship: 'described-by' }] });
  const context = () => doIt('context', 'counter');
  const save = () => doIt('context', 'counter', '--save');
  assert.deepEqual((await context()).references.map((r) => r.state), ['unsaved', 'unsaved', 'unsaved']);
  await save();
  assert.deepEqual((await doIt('review')).work, []);
  const before = read(base + '/intent.json');
  write(claimFile, { ...claim, statement: 'A different limit.', intent: [ref] });
  assert.match(print('context', await context()), /local account changed/);
  write(claimFile, { ...claim, intent: [ref] });
  const live = (await context()).references.at(-1);
  assert.equal(live.state, 'current');
  const target = record + ':' + ref.check;
  const byCheck = await doIt('checks', target);
  assert.deepEqual(byCheck.checks[0].accounts.map((v) => v.ref), [key]);
  assert.deepEqual((await doIt('checks', target, '--linked')).checks, []);
  assert.match(print('handoff', await doIt('handoff', target)), /formalises.*claim counter\/limit/);
  const { path } = live.current;
  write(path, read(path).replace('notifies exactly', 'notifies at least'));
  const changed = await context();
  assert.equal(changed.references.at(-1).state, 'changed');
  assert.match(print('context', changed), /Saved .*exactly[\s\S]*Current .*at least/);
  // Check wording belongs to the named Check. The record's own words are intact.
  assert.deepEqual((await doIt('review')).work.map((v) => v.id), ['claim/limit']);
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
  assert.equal(system(discover(root)).accounts.get('counter').claims[0].statement, claim.statement);
  write(claimFile, { ...claim, intent: [{ ...ref, relationship: 'realises' }] });
  assert.match(JSON.stringify((await doIt('review')).work), /formalises/);
});

test('a file leads to behaviour before a theory exists, then to just the experiments affected', async (t) => {
  const f = await sample(t);
  const { doIt, root, write } = f;
  const paths = async () => (await doIt('impact', 'api/count.js')).accounts.map((v) => v.kind + '/' + v.id);
  assert.deepEqual(await paths(), ['behaviour/increment', 'claim/limit']);
  const first = await doIt('index');
  assert.equal(first.counts.claims, 1);
  assert.equal(first.state, 'reused');
  const answers = () => doIt('impact', claimFile);
  assert.deepEqual((await answers()).affected, []);
  experiments(f);
  assert.match(print('subject', await doIt('subject', 'claim:bound')), /Component claim · forma --project \. claim counter\/limit/);
  const effects = (await answers()).affected;
  assert.deepEqual(effects.map((v) => [v.experiment, v.effect]), [['again', 'review'], ['limit', 'review']]);
  const account = async () => (await doIt('map')).system.accounts[0];
  assert.deepEqual((await account()).claims[0].treatments, [{ theory: def, experiments: ['again', 'limit'] }]);
  assert.equal((await doIt('map')).theories[0].experiments.find((e) => e.id === 'limit').bindings[0].term, 'State::safe');
  write(base + '/claims/new.json', { ...claim, title: 'Other' });
  assert.equal((await doIt('index')).counts.claims, 2);
  assert.deepEqual((await account()).claims[1].treatments, []);
  rmSync(join(root, base, 'claims/new.json'));
  assert.equal((await account()).claims.length, 1);
  assert.deepEqual((await doIt('map', 'bounds')).system.accounts[0], await account());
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
  assert.match(first, /Count accepted requests[\s\S]*behaviour counter\/increment/);
  assert.doesNotMatch(first, /model|experiment|Spock|limit of two/i);
  assert.match(await show('behaviours', 'counter'), /Increment/);
  assert.match(await show('claims', 'counter'), /Design constraint/);
  const response = await show('behaviour', 'counter/increment');
  assert.match(response, /claim counter\/limit/);
  assert.doesNotMatch(response, /Ready → Increment/);
  assert.match(await show('behaviour', 'counter/increment', '--details'), /Ready → Increment → Full/);
  assert.match(await show('claim', key), /No investigation/);
  assert.match(await show('system', 'counter'), /component counter/);
  await assert.rejects(doIt('component', 'person'), /No component/);
  await assert.rejects(doIt('claim', 'limit'), /COMPONENT\/ID/);
  await assert.rejects(doIt('behaviour', 'counter/limit'), /No behaviour/);
  experiments(f);
  write('other/forma/theories/limit/theory.json', { format: 3, title: 'Another route', claims: [key] });
  const result = await doIt('claim', key);
  assert.equal(result.evidence.length, 2);
  assert.deepEqual(result.evidence[0].experiments.map((e) => e.id), ['again', 'limit']);
  assert.equal(result.evidence[1].experiments.length, 0);
  assert.match(print('claim', result), /No experiment selected/);
  assert.equal((await doIt('--area', 'forma', 'claim', key)).evidence.length, 1);
  await doIt('run', 'bounds', '--name', 'guarded');
  await doIt('find', 'bounds', 'guard', '--on', 'limit', '--conclusion', 'The guard keeps the counter below three.',
    '--because', 'The invariant holds.', '--reopen', 'The guard changes.', '--supports', key);
  const answer = await show('claim', key);
  assert.match(answer, /Supports · The guard/);
  assert.match(answer, /Cites · Model check/);
  assert.doesNotMatch(answer, /State::safe|run guarded/);
  assert.match(await show('claim', key, '--details'), /Model check · limit.*run guarded[\s\S]*State::safe[\s\S]*One counter/);
  assert.doesNotMatch(answer, /control/);
  assert.match(await show('read', 'bounds', '--finding', 'guard'), /Supports .*claim counter\/limit/);
});

test('a response leads to a finding without giving the rejected prediction a claim', native, async (t) => {
  const { doIt, root, define, write } = await sample(t);
  rmSync(join(root, claimFile));
  define(def, [request('limit', 'check', { behaviours: ['counter/increment'] }), request('other', 'check')]);
  await doIt('run', 'bounds', '--name', 'guarded');
  await doIt('find', 'bounds', 'bounded', '--on', 'limit', '--conclusion', 'The counter stops at two.',
    '--because', 'The guard is present.', '--reopen', 'The guard changes.');
  const response = () => doIt('behaviour', 'counter/increment');
  const r = await response();
  assert.deepEqual(r.claims, []);
  assert.deepEqual(r.evidence[0].experiments.map((q) => q.id), ['limit']);
  assert.match(print('behaviour', r), /Related finding · The counter stops at two/);
  // Replacing a check with a different kind of experiment must not
  // change which operation the conclusion actually cites.
  const replace = request('limit', 'prove', { behaviours: ['counter/increment'] });
  define(def, [replace]);
  const changed = await response();
  assert.equal(changed.evidence[0].findings[0].state, 'reopen');
  assert.equal(changed.evidence[0].findings[0].evidence[0].operation, 'check');
  assert.match(print('behaviour', changed), /Cites · Model check/);
  write(claimFile, claim);
  assert.deepEqual((await doIt('claim', key)).evidence, []);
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
  assert.deepEqual(client.behaviours, []);
  assert.deepEqual(client.claims, []);
  assert.match(print('component', client), /Related behaviours[\s\S]+behaviour counter\/increment/);
  assert.deepEqual((await doIt('behaviours', 'client')).participatesIn, [counter]);
  for (const id of ['peer', 'read', 'counter']) {
    assert.equal((await doIt('system', id)).focus.participatesIn, undefined);
  }
  write(behaviour, { ...response, interactions: ['read'] });
  assert.equal((await doIt('system', 'client')).focus.participatesIn, undefined);
  assert.deepEqual((await doIt('system', 'peer')).focus.participatesIn, [counter]);
});
