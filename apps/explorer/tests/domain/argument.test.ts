import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insteadOf, outcomeOf, ownerToday, wordsSince } from '../../src/domain/argument.ts';
import type { Answer, Experiment, Run } from '../../src/domain/reading.ts';

test('an outcome names the property it is about once another one was expected', () => {
  const words = (outcome: string, found: object = {}, asExpected = false) => outcomeOf({ outcome, asExpected, native: {}, ...found } as Answer);
  const broken = { rules: { refutes: 'Server::untried' } };
  assert.equal(words('counterexample', broken), 'counterexample Server::untried');
  assert.equal(words('counterexample', broken, true), 'counterexample');
  assert.equal(words('witness', { rules: { reaches: 'Server::lost' } }), 'witness Server::lost');
  assert.equal(words('no-counterexample'), 'no counterexample');
});

test('a witness that is not there reads like a missing case and not like a failure', () => {
  const answer = (refutes: string) => ({ outcome: 'counterexample', asExpected: false, expected: 'witness', required: 'Server::lost',
    native: {}, rules: { refutes } }) as unknown as Answer;
  const line = (a: Answer) => outcomeOf(a) + ' · ' + insteadOf(a);
  assert.equal(line(answer('Server::lost')), 'counterexample · does not reach Server::lost');
  // Another property that breaks first is a failure, and says nothing about the case.
  assert.equal(line(answer('Server::once')), 'counterexample Server::once · expected witness Server::lost');
});

test('changed words stand only beside an answer that was made under the earlier ones', () => {
  const wordChanges = [{ reason: 'experiment · scope', field: 'scope', before: 'One request.', after: 'Two requests.' }];
  const run = (id: string, interpretation: string) => ({ id, answers: [{ id: 'once', basis: { execution: 'same', interpretation } }] }) as unknown as Run;
  const runs = [run('first', 'older'), run('second', 'earlier'), run('third', 'earlier')];
  const since = (q: object, { answers }: Run) => wordsSince({ id: 'once', wordChanges, ...q } as unknown as Experiment, answers[0], runs);
  // Another run can have the very same words.
  assert.deepEqual(runs.map((r) => since({ run: 'third' }, r)), [undefined, wordChanges, wordChanges]);
  assert.deepEqual(since({ previous: 'first' }, runs[0]!), wordChanges);
  assert.equal(since({}, runs[0]!), undefined);
});

test('a recorded address moves with its own theory and never with another', () => {
  const [key, before] = ['shop/forma/delivery', 'forma/delivery'];
  assert.equal(ownerToday(key, before, before), key);
  assert.equal(ownerToday(key, before), key);
  assert.equal(ownerToday(key, before, 'lib/forma/clock'), 'lib/forma/clock');
  assert.equal(ownerToday(key, undefined, before), before);
});
