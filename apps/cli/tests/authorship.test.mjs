import assert from 'node:assert/strict';
import { test } from 'node:test';
import { print } from '../src/print.mjs';
import { fixture } from './fixture.mjs';

test('the guides and starter teach the same statement, separately from a finding', async (t) => {
  const { read, doIt } = fixture(t);
  const { text } = await doIt('guide', 'agent');
  assert.match(text, /declarative titles, headings and prose by default/i);
  assert.match((await doIt('guide')).text, /Use declarative titles/);
  await doIt('init', 'delivery', '--example');
  const { title, context, experiments } = await doIt('read', 'delivery');
  assert.ok(text.includes(title));
  assert.match((await doIt('help')).text, /New independent project in an empty folder\n  forma root\n  forma init delivery --example/);
  assert.match((await doIt('guide', 'accounts')).text, /omit .title.*forma guide checks/);
  assert.doesNotMatch(title + context, /\?/);
  for (const { id, statement, state } of experiments) {
    const file = JSON.parse(read('forma/delivery/analysis/' + id + '.json'));
    assert.equal(file.statement, statement);
    assert.doesNotMatch(statement, /\?$/);
    assert.equal(state, 'unanswered');
  }
  const once = experiments.find((q) => q.id === 'once');
  assert.ok(text.includes(once.statement));
  const model = (await doIt('guide', 'model')).text;
  assert.deepEqual(JSON.parse(model.split('```json\n')[1].split('\n```')[0]),
    JSON.parse(read('forma/delivery/analysis/once.json')));
  assert.deepEqual((await doIt('handoff', 'delivery')).experiments.map((q) => q.statement),
    experiments.map((q) => q.statement));
});

test('authors can look up formats, outcomes, layers and limits from the command line', async (t) => {
  const { doIt, write, save } = fixture(t);
  const { text } = await doIt('guide', 'checks');
  assert.match(text, /Allowed .expect. values/);
  assert.match((await doIt('guide', 'evidence')).text, /candidate states/);
  const { text: topics } = await doIt('help', 'guide');
  for (const topic of (await doIt('guide')).topics) assert.ok(topics.includes(topic));
  for (const cmd of (await doIt('help')).text.matchAll(/^  forma (\w+)/gm)) {
    const { text } = await doIt('help', cmd[1]);
    assert.ok(text.split('\n').length >= 5, cmd[1]);
  }
  assert.match((await doIt('help', 'propose')).text, /behavior, assurance, blueprint, description, discipline/);
  assert.match((await doIt('help', 'trial')).text, /guide checks/);
  assert.match((await doIt('help', 'observe')).text, /guide observe/);
  assert.match((await doIt('guide', 'observe')).text, /Saved.*Fresh.*first difference[\s\S]*Fresh recordings/);
  const examples = [...(await doIt('guide', 'implementation')).text.matchAll(/```json\n([\s\S]+?)\n```/g)];
  assert.equal(examples.length, 2);
  save('forma/dispatch', { format: 3, title: 'Messages after a restart', models: [
    { id: 'worker', file: 'implementations/worker.spock', meaning: 'A worker with one store.' },
  ] });
  for (const [, source] of examples) {
    const q = JSON.parse(source);
    write('forma/dispatch/conformance/' + q.operation + '.json', q);
  }
  const handoff = await doIt('handoff', 'dispatch');
  assert.deepEqual(handoff.experiments.map((q) => q.operation), ['test', 'trace']);
  const summary = print('handoff', handoff);
  for (const q of handoff.experiments) {
    assert.ok(summary.includes(q.scope));
    assert.ok(summary.includes(q.limits[0]));
  }
});

test('agents can choose a single task without opening a project', async (t) => {
  const { doIt } = fixture(t);
  const index = await doIt('guide', 'flows');
  assert.deepEqual(index.flows, ['analysis', 'change', 'conformance', 'discovery', 'formalisation', 'refinement']);
  assert.match((await doIt('help')).text, /forma guide flows/);
  assert.match((await doIt('guide', 'agent')).text, /forma guide flows/);
  for (const name of index.flows) {
    assert.ok(index.text.includes('](flows/' + name + '.md)'));
    const { flow, text } = await doIt('guide', 'flows', name);
    assert.equal(flow, name);
    assert.match(text, /\*\*Decision\.\*\*[\s\S]+\*\*Read\.\*\*[\s\S]+\*\*Write with authority\.\*\*[\s\S]+\*\*Stop\.\*\*/);
  }
  await assert.rejects(doIt('guide', 'flows', '../agent'), /Choose a flow/);
  await assert.rejects(doIt('guide', 'agent', 'discovery'), /Only forma guide flows/);
});

test('a statement belongs to the experiment, a conclusion to the finding', async (t) => {
  const { read, write, doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const file = 'forma/delivery/analysis/once.json';
  const { statement, ...body } = JSON.parse(read(file));
  write(file, { ...body, statement, conclusion: 'The server applied the change once.' });
  await assert.rejects(doIt('read', 'delivery'), /Unknown field once.conclusion/);
  write(file, body);
  await assert.rejects(doIt('read', 'delivery'), /once.statement needs text/);
});

test('authoring errors name the file with the field, including a component title used in a theory', async (t) => {
  const { doIt, read, write, define } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const vocabulary = 'forma/delivery/vocabulary.json';
  const words = JSON.parse(read(vocabulary));
  const reject = (pattern) => assert.rejects(doIt('read', 'delivery'), pattern);
  write(vocabulary, { subjects: [{ ...words.subjects[0], title: 'Retention' }] });
  await reject(/forma\/delivery\/vocabulary\.json — Remove premise:retention\.title and keep its meaning\. Only a component term can have a title/);
  write(vocabulary, { subjects: words.subjects, transitions: [{ from: 'state:unknown' }] });
  await reject(/vocabulary\.json — Expected a local state subject at transition\.from/);
  write(vocabulary, '{');
  await reject(/forma\/delivery\/vocabulary\.json — /);
  write(vocabulary, words);
  const experiment = 'forma/delivery/analysis/once.json';
  const initial = read(experiment);
  write(experiment, { ...JSON.parse(initial), claims: ['once'] });
  await reject(/forma\/delivery\/analysis\/once\.json — Use component\/name in once.claims/);
  write(experiment, initial);
  assert.equal((await doIt('read', 'delivery')).experiments.length, 3);
  define('forma/counter', []);
  write('forma/counter/vocabulary.json', { subjects: [{ id: 'state:invalid' }] });
  await assert.rejects(doIt('read', 'counter'), /forma\/counter\/vocabulary\.json — state:invalid.meaning needs text/);
});
