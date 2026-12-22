import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { sealed } from '../../../library/src/record/json.mjs';
import { fixture, native, request } from './fixture.mjs';
import { print } from '../src/print.mjs';

const folder = 'forma/delivery';
const file = folder + '/vocabulary.json';
const reason = 'Both histories end before the service can lose the key.';
const confirm = (...names) => ['confirm', 'delivery', 'experiment', ...names, '--because', reason];

async function start(t) {
  const f = fixture(t);
  await f.doIt('init', 'delivery', '--example');
  const vocabulary = JSON.parse(f.read(file));
  vocabulary.subjects.find((s) => s.id === 'assumption:retention').watch = ['policy.md'];
  f.write('policy.md', 'Keep request keys for seven days.');
  f.write(file, vocabulary);
  return f;
}

test('one reviewed assumption can cover named experiments without renewing a dependent finding', native, async (t) => {
  const { doIt, read, write, root, run } = await start(t);
  await doIt('run', 'delivery', '--name', 'lost-reply');
  await doIt('find', 'delivery', 'retention', '--on', 'once,retry', '--conclusion', 'A stored key prevents a second change.',
    '--because', 'The retry carries the same key.', '--reopen', 'Keys expire earlier.');
  const before = read(folder + '/runs/lost-reply.json');
  write('policy.md', 'Keep request keys for eight days.');
  const { result: review, selection } = await run(['review']);
  assert.equal(review.work.length, 3);
  assert.deepEqual(review.shared, [{ theory: folder, experiments: ['once', 'retry'], reasons: ['watched file policy.md'] }]);
  const text = print('review', review, selection);
  assert.match(text, /Shared change.*once, retry/);
  assert.match(text, /confirm delivery experiment once retry --because TEXT/);
  assert.match(text, /finding retention.*reopen/);
  for (const name of ['once', 'absent', 'forget']) {
    await assert.rejects(doIt(...confirm('once', name)), /each item exactly once|matching execution|has no experiment “absent”/);
    assert(!existsSync(join(root, folder, 'reviews')));
  }
  await assert.rejects(doIt('confirm', 'delivery', 'finding', 'retention', 'retention-two', '--because', reason), /one finding/);
  await assert.rejects(doIt('confirm', 'delivery', 'link', 'first', 'second', '--because', reason), /one finding/);
  const result = await doIt(...confirm('retry', 'once'));
  assert.deepEqual(result.reviews.map((v) => v.id), ['retry', 'once']);
  for (const r of result.reviews) {
    assert.equal(r.because, reason);
    assert.deepEqual(JSON.parse(read(folder + '/reviews/' + r.id + '.json')), r);
  }
  assert.equal(read(folder + '/runs/lost-reply.json'), before);
  const after = await doIt('review');
  assert.deepEqual(after.work.map((w) => w.kind), ['finding']);
  assert(!after.shared);
  write('policy.md', 'Keep request keys for one minute.');
  assert.equal((await doIt('review')).work.length, 3);
});

test('identical file names and review reasons cannot join different original inputs', native, async (t) => {
  const { doIt, write, root } = await start(t);
  await doIt('run', 'delivery', 'once', '--name', 'week');
  write('policy.md', 'Keep keys for a day.');
  await doIt('run', 'delivery', 'retry', '--name', 'day');
  write('policy.md', 'Keep keys for an hour.');
  const review = await doIt('review');
  const pair = review.work.filter((w) => w.state === 'review');
  assert.equal(pair.length, 2);
  assert.deepEqual(pair[0].reasons, pair[1].reasons);
  assert(!review.shared);
  await assert.rejects(doIt(...confirm('once', 'retry')), /separate judgements/);
  assert(!existsSync(join(root, folder, 'reviews')));
});

test('an edited declaration still needs its own judgement alongside a shared change', native, async (t) => {
  const { doIt, write, read, root } = await start(t);
  await doIt('run', 'delivery', '--name', 'lost-reply');
  write('policy.md', 'Keep keys for a day.');
  assert((await doIt('review')).shared);
  const q = folder + '/analysis/retry.json';
  write(q, { ...JSON.parse(read(q)), scope: 'One lost reply and one retry.' });
  await assert.rejects(doIt(...confirm('once', 'retry')), /separate judgements/);
  assert(!existsSync(join(root, folder, 'reviews')));
  const one = await doIt(...confirm('once'));
  assert.equal(one.id, 'once');
  assert.deepEqual((await doIt('review')).work.map((w) => w.id), ['retry']);
});

test('a review shows each changed sentence as it was run and as it stands, and names the field somebody edited', native, async (t) => {
  const { doIt, read, write, run } = await start(t);
  await doIt('run', 'delivery', '--name', 'lost-reply');
  const words = JSON.parse(read(file)), retention = words.subjects.find((s) => s.id === 'assumption:retention');
  const before = retention.failsWhen;
  retention.failsWhen = 'The server forgets the key within a day.';
  write(file, words);
  const once = JSON.parse(read(folder + '/analysis/once.json'));
  write(folder + '/analysis/once.json', { ...once, scope: 'One request and one lost reply.' });
  const { result, selection } = await run(['review']);
  const text = print('review', result, selection);
  assert(text.includes('    experiment · scope\n      Scope as run · ' + once.scope + '\n      Scope now · One request and one lost reply.\n'));
  assert(text.includes('    subject forma/delivery#assumption:retention\n      Fails when as run · ' + before + '\n      Fails when now · The server forgets the key within a day.\n'));
  // The reading of one experiment has the same lines, once.
  const reading = print('read', await doIt('read', 'delivery', 'once'));
  assert.equal(reading.split('Fails when now · The server forgets').length, 2);
  assert.match(reading, /Changed since this run\n    experiment · scope\n      Scope as run/);
});

test('a second edit asks only about itself, and says what an earlier review settled', native, async (t) => {
  const { doIt, write, read, run } = await start(t);
  await doIt('run', 'delivery', '--name', 'lost-reply');
  const words = read(file);
  const say = (meaning) => write(file, words.replace(JSON.parse(words).subjects.find((s) => s.id === 'assumption:retention').meaning, meaning));
  const subject = 'subject forma/delivery#assumption:retention', policy = 'watched file policy.md';
  const reasons = async () => (await doIt('read', 'delivery')).experiments.slice(0, 2).map((q) => [q.state, q.reasons]);
  say('The server keeps every key.');
  assert.deepEqual(await reasons(), Array(2).fill(['review', [subject]]));
  await doIt(...confirm('once', 'retry'));
  await doIt('find', 'delivery', 'retention', '--on', 'once,retry', '--conclusion', 'A stored key prevents a second change.',
    '--because', 'The retry carries the same key.', '--reopen', 'Keys expire earlier.');
  const kept = read('policy.md');
  write('policy.md', 'Keep request keys for one minute.');
  assert.deepEqual(await reasons(), Array(2).fill(['review', [policy]]));
  const { result, selection } = await run(['review']);
  assert.deepEqual(result.shared.map((g) => [g.experiments, g.reasons]), [[['once', 'retry'], [policy]]]);
  const finding = result.work.find((w) => w.kind === 'finding');
  assert.deepEqual(finding.reasons, ['once, retry changed — ' + policy]);
  const text = print('review', result, selection);
  assert.match(text, /    Settled on \d{4}-\d\d-\d\d UTC · subject forma\/delivery#assumption:retention · Both histories end before the service can lose the key\.\n/);
  assert.doesNotMatch(text, /The server keeps every key/, 'a settled sentence was read before');
  // The next judgement covers both edits, so its record names both.
  const again = await doIt(...confirm('once', 'retry'));
  assert.deepEqual(again.reviews.map((r) => r.changes), Array(2).fill([subject, policy]));
  assert.deepEqual((await reasons()).map(([state]) => state), ['current', 'current']);
  // The words of the run need no judgement when they return.
  write(file, words);
  write('policy.md', kept);
  assert.deepEqual((await reasons()).map(([state]) => state), ['current', 'current']);
});

const once = folder + '/analysis/once.json', forget = folder + '/analysis/forget.json';
const change = (f, path, fields) => f.write(path, { ...JSON.parse(f.read(path)), ...fields });
const reasonsOf = async (f, id) => (await f.doIt('read', 'delivery')).experiments.find((q) => q.id === id).reasons;

test('an edited expectation is named although an earlier review settled everything else', native, async (t) => {
  const f = await start(t), { doIt } = f;
  const { control, ...plain } = JSON.parse(f.read(forget));
  f.write(forget, plain);
  await doIt('run', 'delivery', 'forget', '--name', 'first');
  const unmet = 'Expected no-counterexample, found counterexample Server::at_most_once';
  assert.deepEqual(await reasonsOf(f, 'forget'), [unmet]);
  change(f, forget, { limits: ['No concurrent writers.'] });
  const review = await doIt(...confirm('forget'));
  // An unmet expectation is no change, so no judgement covers it.
  assert.deepEqual(review.changes, ['experiment · limits']);
  assert.deepEqual(await reasonsOf(f, 'forget'), [unmet]);
  change(f, forget, { scope: 'One request and two attempts.', expect: 'counterexample' });
  assert.deepEqual(await reasonsOf(f, 'forget'), ['experiment · expect, scope']);
  const { result, selection } = await f.run(['review', 'delivery']);
  const text = print('review', result, selection);
  assert(text.includes('    experiment · expect, scope\n      Scope as run · One request, one lost reply and at most two attempts.\n' +
    '      Scope now · One request and two attempts.\n      Expected outcome as run · no-counterexample\n      Expected outcome now · counterexample\n'), text);
  // The limits were read before. They stand with what was settled.
  assert.doesNotMatch(text, /Limits (as run|now)/);
  assert.match(text, /Settled on [\d-]+ UTC · experiment · limits · Both histories end/);
});

test('a conclusion and a comparison name the field that changed as the experiment does', native, async (t) => {
  const f = await start(t), { doIt } = f;
  await doIt('run', 'delivery', 'once', '--name', 'left');
  await doIt('find', 'delivery', 'kept', '--on', 'once', '--conclusion', 'The key works.', '--because', 'It is compared.', '--reopen', 'It expires.');
  change(f, once, { scope: 'One request and one lost reply.' });
  await doIt(...confirm('once'));
  assert.deepEqual((await doIt('read', 'delivery')).findings[0].reasons, ['once changed — experiment · scope']);
  await doIt('run', 'delivery', 'once', '--name', 'right');
  const { changes } = await doIt('compare', 'delivery', 'once', 'delivery', 'once', '--left-run', 'left', '--right-run', 'right');
  assert.deepEqual(changes, ['experiment · scope']);
});

test('words that return to those of the run ask for nothing, whatever else has changed', native, async (t) => {
  const f = await start(t), { doIt } = f;
  await doIt('run', 'delivery', 'once', '--name', 'first');
  const words = f.read(file), scope = JSON.parse(f.read(once)).scope;
  f.write(file, words.replace('throughout the retry window', 'for a day'));
  change(f, once, { scope: 'One request.' });
  await doIt(...confirm('once'));
  assert.deepEqual(await reasonsOf(f, 'once'), []);
  // One part goes back to the run. The other is as it was reviewed.
  change(f, once, { scope });
  const read = async () => (await doIt('read', 'delivery')).experiments[0];
  assert.deepEqual([(await read()).state, (await read()).reasons], ['current', []]);
  // A conclusion made now rests on exactly this mixture.
  await doIt('find', 'delivery', 'kept', '--on', 'once', '--conclusion', 'The key works.', '--because', 'It is compared.', '--reopen', 'It expires.');
  assert.deepEqual((await doIt('read', 'delivery')).findings[0].reasons, []);
  f.write('policy.md', 'Keep request keys for one minute.');
  assert.deepEqual(await reasonsOf(f, 'once'), ['watched file policy.md']);
  f.write(file, words);
  assert.deepEqual(await reasonsOf(f, 'once'), ['watched file policy.md'], 'both parts are as they were run');
});

test('a review shows both versions of every sentence it asks about, and names what has no words', native, async (t) => {
  const f = fixture(t), { doIt, write } = f;
  write('forma/system.json', { format: 1, participants: [{ id: 'counter', kind: 'component', name: 'Counter' }, { id: 'person', kind: 'actor', name: 'Person' }],
    interactions: [{ id: 'add', title: 'Add one', from: 'person', to: 'counter' }] });
  const folder = 'forma/components/counter/', step = { from: 'state:ready', action: 'action:add', to: 'state:full', when: 'One place is free.' };
  const words = { subjects: [{ id: 'state:ready', meaning: 'It can count.' }, { id: 'state:full', meaning: 'It cannot.' }, { id: 'action:add', meaning: 'Count one.' }] };
  const behaviour = { title: 'Count', description: 'It counts to two.', interactions: ['add'], transitions: [step] };
  const property = { title: 'At most two', statement: 'It never passes two.', behaviours: ['count'], rationale: 'The display has one digit.' };
  write(folder + 'vocabulary.json', words);
  write(folder + 'behaviours/count.json', behaviour);
  write(folder + 'properties/two.json', property);
  const doc = f.define('forma/theories/bound', [request('main', 'check', { examines: ['counter/two'] })]);
  doc.subjects = [{ id: 'entity:count', meaning: 'One number.', dependsOn: [] }, { id: 'entity:digit', meaning: 'One place.' }];
  doc.experiments[0].uses = ['entity:count'];
  f.save('forma/theories/bound', doc);
  await doIt('run', 'bound', '--name', 'first');
  write(folder + 'behaviours/count.json', { ...behaviour, transitions: [{ ...step, when: 'Two places are free.', effect: 'It shows two.' }] });
  write(folder + 'properties/two.json', { ...property, rationale: 'The display is small.' });
  write('forma/system.json', { format: 1, participants: [{ id: 'counter', kind: 'component', name: 'Tally' }, { id: 'person', kind: 'actor', name: 'Person' }],
    interactions: [{ id: 'add', title: 'Press the button', from: 'person', to: 'counter' }] });
  doc.subjects[0].bindings = [{ file: 'implementations/count.spock', term: 'State::safe', experiments: ['main'] }];
  f.save('forma/theories/bound', doc);
  const { result, selection } = await f.run(['review', 'bound']);
  const text = print('review', result, selection);
  for (const part of [
    'system add\n      Title as run · Add one\n      Title now · Press the button\n',
    'system counter\n      Name as run · Counter\n      Name now · Tally\n',
    'component behaviour counter/count\n      Step as run · state:ready → action:add → state:full · One place is free.\n' +
      '      Step now · state:ready → action:add → state:full · Two places are free. · It shows two.\n',
    'component property counter/two\n      Reason as run · The display has one digit.\n      Reason now · The display is small.\n',
    'subject forma/theories/bound#entity:count\n      Bindings changed\n',
  ]) assert(text.includes('    ' + part), part + '\n---\n' + text);
});

test('a changed mapping is read in both versions, and only its own sentence', native, async (t) => {
  const f = fixture(t), { doIt } = f, key = 'forma/count';
  const refinement = { against: 'spec', spec: 'plain', via: 'State::view', preserves: 'The count.', hides: 'The noise.' };
  const define = (fields = {}) => {
    f.save(key, { format: 4, title: 'The counter', models: [{ id: 'spec', file: 'specifications/plain.spock', meaning: 'A plain counter.' },
      { id: 'main', file: 'designs/count.spock', meaning: 'A noisy counter.', imports: ['spec'] }],
    experiments: [request('fits', 'refine', { target: 'count', refinement: { ...refinement, ...fields } })] });
  };
  define();
  f.write(key + '/specifications/plain.spock', 'struct Plain { v: Nat }\nimpl Plain {\n    action init() -> Plain { Plain { v: 0 } }\n    action inc(self) -> Plain { require self.v < 2; Plain { v: self.v + 1 } }\n}\nspec plain { init = Plain::init; next = Plain::inc; }\n');
  f.write(key + '/designs/count.spock', 'use plain;\nstruct State { v: Nat }\nimpl State {\n    action init() -> State { State { v: 0 } }\n    action inc(self) -> State { require self.v < 2; State { v: self.v + 1 } }\n' +
    '    fn view(self) -> plain::Plain { plain::Plain { v: self.v } }\n}\nmodel count { init = State::init; next = State::inc; refines = [plain::plain via State::view]; deadlock = false; }\n');
  await doIt('run', 'count', '--name', 'first');
  define({ hides: 'The noise and the time.' });
  const { result, selection } = await f.run(['review', 'count']);
  const text = print('review', result, selection);
  assert.match(text, /    experiment · refinement\.hides\n      Hides as run · The noise\.\n      Hides now · The noise and the time\.\n/);
  assert.doesNotMatch(text, /Preserves (as run|now)/);
});

test('two branches that save one answer under different words are one question, and not a disagreement', native, async (t) => {
  const f = await start(t), { doIt } = f;
  const original = JSON.parse(f.read(once)), runs = folder + '/runs/';
  await doIt('run', 'delivery', 'once', '--name', 'left');
  const left = f.read(runs + 'left.json');
  rmSync(join(f.root, runs, 'left.json'));
  f.write(once, { ...original, scope: 'One request and one lost reply.' });
  await doIt('run', 'delivery', 'once', '--name', 'right');
  f.write(runs + 'left.json', left);
  const q = (await doIt('read', 'delivery')).experiments[0];
  assert.deepEqual([q.state, q.reasons], ['stale', ['Parallel runs left and right agree, and were made under different words. Compare both before rerunning.']]);
  // Another answer is a disagreement in what was found.
  const { digest, ...other } = JSON.parse(left);
  other.answers[0].native.depth = 9;
  f.write(runs + 'left.json', sealed(other));
  assert.match((await doIt('read', 'delivery')).experiments[0].reasons[0], /left and right have different evidence/);
});

test('a review belongs to the run and the judgement it was made about', native, async (t) => {
  const f = await start(t), { doIt } = f;
  await doIt('run', 'delivery', 'once', '--name', 'first');
  await doIt('find', 'delivery', 'kept', '--on', 'once', '--conclusion', 'The key works.', '--because', 'It is compared.', '--reopen', 'It expires.');
  f.write('policy.md', 'Keep request keys for one day.');
  await doIt(...confirm('once'));
  await doIt('confirm', 'delivery', 'finding', 'kept', '--because', 'A day is enough.');
  assert.equal((await doIt('read', 'delivery')).findings[0].state, 'current');
  // The author of the conclusion read the first judgement and no later one.
  // What that one settled stays settled when the next one takes its place.
  const asked = async () => (await doIt('read', 'delivery')).findings[0].reasons;
  const before = f.read(once);
  change(f, once, { scope: 'One request.' });
  assert.deepEqual(await asked(), ['once changed — experiment · scope']);
  await doIt(...confirm('once'));
  assert.deepEqual(await asked(), ['once changed — experiment · scope']);
  const [pin] = (await doIt('read', 'delivery')).findings[0].pins;
  assert.deepEqual([pin.basis.interpretation === pin.review.interpretation, Object.keys(pin.basis).sort(), pin.review.basis], [true, ['execution', 'fields', 'interpretation', 'meaning', 'run'], undefined]);
  f.write('policy.md', 'Keep request keys for one hour.');
  assert.deepEqual(await asked(), ['once changed — experiment · scope, watched file policy.md']);
  // Back to the words of the run, the experiment asks for nothing. They are
  // still others than the ones behind the conclusion.
  const now = f.read(once);
  f.write(once, before);
  f.write('policy.md', 'Keep request keys for seven days.');
  const back = await doIt('read', 'delivery');
  assert.deepEqual([back.experiments[0].state, back.findings[0].reasons], ['current', ['once changed — watched file policy.md']]);
  f.write(once, now);
  // The same judgement beside another run of that name settles nothing.
  const path = folder + '/reviews/once.json', { digest, ...review } = JSON.parse(f.read(path));
  f.write('policy.md', 'Keep request keys for one day.');
  assert.equal((await doIt('read', 'delivery')).experiments[0].state, 'current');
  f.write(path, sealed({ ...review, runDigest: '0'.repeat(64) }));
  assert.equal((await doIt('read', 'delivery')).experiments[0].state, 'review');
  // Neither does one that does not say what it saw.
  const { basis, ...silent } = review;
  f.write(path, sealed(silent));
  assert.equal((await doIt('read', 'delivery')).experiments[0].state, 'review');
});

test('an unwelcome answer never shares a judgement with a welcome one', native, async (t) => {
  const f = await start(t), { doIt } = f;
  const { control, ...plain } = JSON.parse(f.read(forget));
  f.write(forget, { ...plain, assumes: ['retention'] });
  await doIt('run', 'delivery', '--name', 'first');
  f.write('policy.md', 'Keep request keys for one day.');
  const { shared } = await doIt('review');
  assert.deepEqual(shared.map((g) => g.experiments), [['once', 'retry']]);
  await assert.rejects(doIt(...confirm('once', 'retry', 'forget')), /These experiments need separate judgements/);
});

