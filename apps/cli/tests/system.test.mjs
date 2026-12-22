import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readNavigation, readProject } from '../../../library/src/index.mjs';
import { print } from '../src/print.mjs';
import { fixture, native } from './fixture.mjs';

const app = { id: 'app', name: 'Editor', kind: 'component' };
const client = { id: 'client', name: 'Mobile client', kind: 'component', within: 'app' };
const user = { id: 'user', name: 'Author', kind: 'actor' };
const provider = { id: 'provider', name: 'Storage service', kind: 'external' };
const submit = { id: 'submit', title: 'The author saves a file', from: 'user', to: 'client' };
const store = { id: 'store', title: 'The client uploads a revision', from: 'client', to: 'provider' };
const entries = (participants = [], interactions = []) => ({ format: 1, participants, interactions });
const key = 'forma/delivery';
const file = key + '/theory.json';
const source = 'forma/system.json';

async function project(t) {
  const f = fixture(t);
  await f.doIt('root', 'Editor');
  f.write(source, entries([app, user, provider], [submit]));
  f.write('mobile/' + source, entries([client], [store]));
  await f.doIt('init', 'delivery', '--example', '--about', 'store');
  return f;
}

test('an area can contribute a participant before it has a theory', async (t) => {
  const { root, doIt, write } = await project(t);
  const all = await doIt('system');
  assert.deepEqual(all.participants.map((p) => [p.id, p.theories]), [
    ['app', [key]], ['client', [key]], ['provider', [key]], ['user', []],
  ]);
  assert.deepEqual(all.interactions.map((p) => p.theories), [[key], []]);
  assert.match(print('system', all), /Author · no theory here/);
  assert.deepEqual((await doIt('areas')).areas[1], { area: 'mobile/forma', theories: [] });
  const focus = await doIt('system', 'client');
  assert.equal(focus.focus.within, 'app');
  assert.equal(focus.interactions.length, 2);
  assert.equal(focus.theories[0].via.find((v) => v.kind === 'model').id, 'service');
  assert.deepEqual(await doIt('system', 'store'), readNavigation(root, { kind: 'system', id: 'store' }));
  assert.equal((await doIt('system', 'app')).theories.length, 1);
  assert.deepEqual((await doIt('system', 'submit')).theories, []);
  assert.equal((await doIt('system', 'provider', '--area', 'mobile/forma')).theories.length, 0);
  assert.equal((await doIt('index')).state, 'reused');
  assert.ok((await doIt('view', '--tree')).branches.some((b) => b.path === 'Participants/Editor/Mobile client'));
  assert.deepEqual((await doIt('map', 'delivery')).system.interactions.map((e) => e.id), ['store']);
  await assert.rejects(doIt('init', 'bad', '--about', 'typo'), /invalid system declaration/);
  assert(!existsSync(join(root, 'forma/bad')));
  const sub = 'app/forma';
  write(sub + '/view.json', { format: 1 });
  write(sub + '/system.json', entries([{ ...client, within: 'host' }, { ...app, id: 'host' }]));
  const child = readNavigation(join(root, 'app'), { kind: 'system', id: 'client' });
  assert.equal(child.focus.within, 'host');
  assert.deepEqual(child.theories, []);
  assert.deepEqual(await doIt('system', 'client'), focus);
  assert.equal(readProject(root).map.system.participants.length, 4);
  await assert.rejects(doIt('system', 'host'), /No participant/);
});

test('a route through a participant names only the interactions it takes part in', async (t) => {
  const { doIt, write, read } = await project(t);
  const local = { ...submit, to: 'app' };
  write(source, entries([app, user, provider], [local]));
  write(file, { ...JSON.parse(read(file)), about: ['store', 'submit'] });
  write('forma/view.json', { format: 1, views: { Exchanges: { by: ['participant', 'interaction', 'stage'] } } });
  const paths = (await doIt('view', '--tree')).branches.map((b) => b.path);
  assert(paths.includes('Exchanges/Editor/Mobile client/The client uploads a revision/Design models'));
  assert(paths.includes('Exchanges/Editor/The author saves a file/Design models'));
  assert(!paths.some((p) => p.startsWith('Exchanges/Author/The client') || p.startsWith('Exchanges/Storage service/The author')));
  assert(!paths.some((p) => p.includes('No interaction yet')));
  const group = (await doIt('view', 'files', '--under', 'Exchanges/Storage service')).groups;
  assert(group.flatMap((g) => g.items).some((i) => i.id === 'mobile/forma/system.json'));
});

test('an invalid reference blocks its consumers while the rest of the system stays readable', async (t) => {
  const { root, doIt, write } = await project(t);
  await doIt('init', 'local', '--example', '--about', 'user');
  const cases = [
    [entries([app, user, provider, client]), /Duplicate system ID/],
    [entries([{ ...app, within: 'client' }, user, provider]), /cycle/],
    [entries([{ ...app, within: 'user' }, user, provider]), /must be a component/],
    [entries([app, user]), /provider/],
    [entries([app, user, { ...provider, within: 'app' }]), /Only a component/],
    [entries([app, user, { ...provider, title: 'Unused' }]), /Unknown field/],
    [entries([app, user, { ...provider, name: 'two\nlines' }]), /single line/],
  ];
  for (const [data, reason] of cases) {
    write(source, data);
    const result = await doIt('system');
    assert.match(JSON.stringify(result.issues), reason);
    assert.equal((await doIt('read', 'delivery')).experiments[0].state, 'blocked');
    assert.equal((await doIt('read', 'local')).experiments[0].state, 'unanswered');
    assert((await doIt('review')).work.some((item) => item.kind === 'system'));
    await assert.rejects(doIt('trial', 'delivery'), /system|cycle|component/);
  }
  write(source, '{"format":1,"format":1}');
  assert.match(JSON.stringify((await doIt('system')).issues), /duplicate/i);
  rmSync(join(root, source));
  symlinkSync(join(root, 'mobile', source), join(root, source));
  assert.match(JSON.stringify((await doIt('system')).issues), /symbolic link/);
});

test('only the selected meaning travels with an experiment and its finding', native, async (t) => {
  const { doIt, write, read } = await project(t);
  const doc = JSON.parse(read(file)), m = doc.models[0];
  const q = (await doIt('read', 'delivery')).experiments[0];
  m.represents = 'proposal';
  const model = key + '/' + m.file;
  write(model, read(model) + '\n// No experiment here uses this one.\nmodel unused {\n    ..delivery;\n}\n');
  m.variants = { [q.target]: 'alternative', unused: 'existing' };
  write(file, doc);
  const result = await doIt('run', '--name', 'alternative', 'delivery');
  const input = result.answers[0].input;
  assert.equal(input.models[0].represents, 'alternative');
  assert(!('variants' in input.models[0]));
  assert.deepEqual(input.structure.map((p) => p.id), ['app', 'client', 'provider', 'store']);
  assert.equal(result.answers.at(-1).input.models[0].represents, 'fault');
  await doIt('find', 'delivery', 'key', '--on', 'once', '--conclusion', 'The server remembers the key.',
    '--because', 'Each replay uses that key.', '--reopen', 'The server loses its memory.');
  m.variants.unused = 'proposal';
  write(file, doc);
  write(source, entries([app, { ...user, name: 'Editor user' }, provider]));
  write('forma/view.json', { format: 1, views: { Teams: { groups: { Apps: ['delivery'] } } } });
  assert.deepEqual((await doIt('review')).work, []);
  const changed = async (item) => {
    const reading = await doIt('read', 'delivery');
    assert.equal(reading.experiments[0].state, 'review');
    assert(reading.experiments[0].reasons.includes(item));
    assert.equal(reading.findings[0].state, 'reopen');
  };
  m.variants[q.target] = 'prototype';
  write(file, doc);
  await changed('model forma/delivery#service');
  m.variants[q.target] = 'alternative';
  write(file, doc);
  write('mobile/' + source, entries([client], [{ ...store, from: 'app' }]));
  await changed('system store');
  write('mobile/' + source, entries([client], [store]));
  write(source, entries([{ ...app, name: 'Other app' }, user, provider]));
  await changed('system app');
  write(source, entries([app, user, provider, client], [store]));
  write('mobile/' + source, entries());
  assert.deepEqual((await doIt('review')).work, []);
  assert.equal((await doIt('impact', source)).affected[0].effect, 'review');
  assert((await doIt('handoff', 'delivery')).experiments[0].structure.some((s) => s.id === 'app'));
});

test('a locator leads to the owner without making its contents an assumption', native, async (t) => {
  const { doIt, root, write, read } = await project(t);
  for (const name of ['intent', 'src', 'tests']) cpSync(new URL('../../../examples/reminders/' + name, import.meta.url), join(root, name),
    { recursive: true, filter: (path) => !path.endsWith('/.index') });
  const path = 'src/scheduler/scheduler.js';
  const reference = { root: '.', record: 'blueprint:only-scheduler-fires-reminders' };
  write(source, entries([{ ...app, files: [path, 'project:' + path], intent: [reference] }, provider]));
  await doIt('run', '--name', 'boundaries', 'delivery');
  const p = (await doIt('system', 'app')).focus;
  assert.equal(p.files.length, 1);
  assert.equal(p.intent[0].title, 'Only the scheduler fires reminders');
  // The collection at the project root needs no address, here as in an account.
  write(source, entries([{ ...app, files: [path], intent: [{ record: reference.record }] }, provider]));
  assert.deepEqual((await doIt('system', 'app')).focus.intent, p.intent);
  assert(!existsSync(join(root, 'intent/.index')));
  const change = await doIt('impact', path);
  assert.deepEqual(change.affected, []);
  assert.equal(change.declarations[0].file, source);
  const db = new DatabaseSync(join(root, 'forma/.index/forma.sqlite'), { readOnly: true });
  try {
    assert.equal(db.prepare('SELECT owner FROM context_records').get().owner, 'app');
    assert.equal(db.prepare("SELECT parent FROM participants WHERE id='client'").get().parent, 'app');
  } finally { db.close(); }
  write(path, 'changed\n');
  assert.deepEqual((await doIt('review')).work, []);
  const record = p.intent[0].path;
  write(record, read(record).replace(p.intent[0].title, 'The scheduler fires every reminder'));
  assert.equal((await doIt('system', 'app')).focus.intent[0].title, 'The scheduler fires every reminder');
  assert.deepEqual((await doIt('review')).work, []);
  renameSync(join(root, path), join(root, path + '.new'));
  assert.equal((await doIt('system', 'app')).focus.files[0].available, false);
  assert((await doIt('review')).work.some((w) => w.kind === 'system'));
  mkdirSync(join(root, 'other/forma'), { recursive: true });
  write('other/forma/view.json', { format: 1 });
  write('other/key', 'data');
  write(source, entries([{ ...app, files: ['other/key'], intent: [{ ...reference, root: 'other' }] }, provider]));
  const result = await doIt('system', 'app');
  assert.deepEqual(result.focus.files, []);
  assert.deepEqual(result.focus.intent, []);
  assert.match(result.issues[0].reasons[0], /separate Forma project/);
});

test('a prediction, a recording and the program under test have separate owners', async (t) => {
  const { root, doIt, write, read } = await project(t);
  const doc = JSON.parse(read(file));
  doc.models[0].about = ['user'];
  doc.models[0].represents = 'alternative';
  write(file, doc);
  const q = { statement: 'The service acknowledges each request.', scope: 'One call.', model: 'service',
    target: 'delivery', program: 'client', limits: ['One client.'], observes: ['count'] };
  write(key + '/conformance/sample.json', { ...q, operation: 'trace', trace: 'conformance/call.ndjson' });
  write(key + '/conformance/call.ndjson', '{"state":{"count":0}}\n');
  write(key + '/conformance/test.json', { ...q, operation: 'test', test: 'deliver', driver: 'call.mjs', watch: ['app.js'] });
  write('app.js', '/* app */');
  write('call.mjs', 'throw Error("No execution during navigation")');
  const clientInfo = await doIt('system', 'client');
  const routes = clientInfo.theories[0].via.filter((v) => v.kind === 'program');
  assert.deepEqual(routes.map((v) => [v.operation, v.represents, v.state]),
    [['trace', 'alternative', 'unanswered'], ['test', 'alternative', 'unanswered']]);
  const lines = print('system', clientInfo);
  assert.match(lines, /Recording · sample.*alternative/);
  assert.match(lines, /Drive test · test.*alternative/);
  assert.doesNotMatch(lines, /forma\/delivery/);
  assert.equal((await doIt('system', 'user')).theories[0].via[0].kind, 'model');
  const theory = (await doIt('map', 'delivery')).theories[0];
  assert.equal(theory.experiments.at(-1).observation.program, 'client');
  assert.deepEqual(theory.models[0].about, ['user']);
  const app = readProject(root);
  assert.deepEqual(app.theories[0].experiments.at(-1).structure.map((p) => p.id), ['app', 'client', 'user']);
  const path = key + '/conformance/sample.json';
  write(path, { ...JSON.parse(read(path)), program: 'user' });
  assert.match((await doIt('read', 'delivery')).experiments.at(-2).reasons[0], /must be a component/);
  write(path, { ...JSON.parse(read(path)), program: 'client' });
  for (const fields of [{ represents: 'deployed' }, { about: [] }, { variants: { 'not a target': 'proposal' } }]) {
    write(file, { ...doc, models: [{ ...doc.models[0], ...fields }] });
    await assert.rejects(doIt('read', 'delivery'), /must be existing|nonempty|Invalid Spock/);
  }
});
