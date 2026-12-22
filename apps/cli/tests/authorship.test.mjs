import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { print } from '../src/print.mjs';
import { fixture } from './fixture.mjs';

test('the guides and starter teach the same statement, separately from a finding', async (t) => {
  const { read, doIt } = fixture(t);
  const { text } = await doIt('guide', 'agent');
  assert.match(text, /State the subject in titles, and what must hold in statements/);
  assert.match((await doIt('guide', 'operating')).text, /Use declarative titles/);
  await doIt('init', 'delivery', '--example');
  const { title, context, experiments } = await doIt('read', 'delivery');
  assert.ok(text.includes(title));
  assert.match((await doIt('help')).text, /A model to try +forma init delivery --example, then forma trial delivery/);
  // One component term can have a title, and a theory's own word never does.
  assert.match((await doIt('guide', 'accounts')).text, /short `title` for a state or an\s+action/);
  assert.match((await doIt('guide', 'checks')).text, /title/);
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
  assert.match(text, /\| Operation \| `expect` can be \|/);
  assert.match((await doIt('guide', 'evidence')).text, /number of model states that fit at one step/);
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
  save('forma/dispatch', { format: 4, title: 'Messages after a restart', models: [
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
  const files = readdirSync(new URL('../../../base/flows/', import.meta.url)).map((name) => name.slice(0, -3));
  assert.deepEqual([...index.flows].sort(), files.sort());
  assert.match((await doIt('help')).text, /forma guide flows/);
  assert.match((await doIt('guide', 'agent')).text, /forma guide flows/);
  for (const name of index.flows) {
    assert.ok(index.text.includes('](flows/' + name + '.md)'));
    const { flow, text } = await doIt('guide', 'flows', name);
    assert.equal(flow, name);
    // The task comes first and whole. The commands stand apart, as an example.
    const parts = [...text.matchAll(/^## (.+)$/gm)].map((heading) => heading[1]);
    assert.deepEqual(parts.slice(0, 4), ['Decision', 'Read', 'Write, with authority', 'Stop'], name);
    assert.match(parts[4], /^Example in /, name);
    assert.doesNotMatch(text.split('\n## Example')[0], /```/, name);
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
  write(vocabulary, { subjects: [{ ...words.subjects.find((s) => s.id === 'assumption:retention'), title: 'Retention' }] });
  await reject(/forma\/delivery\/vocabulary\.json — Remove assumption:retention\.title and keep its meaning\. Only a component term can have a title/);
  write(vocabulary, { subjects: words.subjects, transitions: [{ from: 'state:unknown' }] });
  await reject(/vocabulary\.json — Expected a local state subject at transition\.from/);
  write(vocabulary, '{');
  await reject(/forma\/delivery\/vocabulary\.json — /);
  write(vocabulary, words);
  const experiment = 'forma/delivery/analysis/once.json';
  const initial = read(experiment);
  write(experiment, { ...JSON.parse(initial), examines: ['once'] });
  await reject(/forma\/delivery\/analysis\/once\.json — Unknown name “once” in once.examines. Declare property:once in vocabulary.json or use COMPONENT\/ID/);
  // The type stands in the vocabulary. A list leaves it out.
  write(experiment, { ...JSON.parse(initial), examines: ['property:one-change'] });
  await reject(/analysis\/once\.json — Unknown name “property:one-change” in once\.examines\. Write one-change, without the type\./);
  write(experiment, { ...JSON.parse(initial), assumes: ['property:one-change'] });
  await reject(/analysis\/once\.json — Unknown name “property:one-change” in once\.assumes\. Use the bare name of a local assumption, or COMPONENT\/ID\./);
  write(experiment, { ...JSON.parse(initial), assumes: ['server/'] });
  await reject(/analysis\/once\.json — Use COMPONENT\/ID in once.assumes/);
  // One role for each name. A second list would leave it unstated.
  write(experiment, { ...JSON.parse(initial), uses: ['assumption:retention'] });
  await reject(/analysis\/once\.json — Name “retention” in once.assumes/);
  write(experiment, { ...JSON.parse(initial), uses: ['property:one-change'] });
  await reject(/analysis\/once\.json — Name “one-change” in the examines list of an experiment/);
  // Fields from an earlier contract never pass in silence.
  for (const field of ['behaviours', 'claims', 'assumptions']) {
    write(experiment, { ...JSON.parse(initial), [field]: ['server/once'] });
    await reject(new RegExp('Unknown field once.' + field));
  }
  write(experiment, initial);
  assert.equal((await doIt('read', 'delivery')).experiments.length, 3);
  define('forma/counter', []);
  write('forma/counter/vocabulary.json', { subjects: [{ id: 'state:invalid' }] });
  await assert.rejects(doIt('read', 'counter'), /forma\/counter\/vocabulary\.json — state:invalid.meaning needs text/);
});
