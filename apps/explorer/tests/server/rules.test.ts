// What today's rules make of a saved answer. A page cannot work it out, so
// it arrives with the answer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as Effect from 'effect/Effect';
import { readProject } from '@forma/library';
import { snapshotOf } from '../../src/server/snapshot.ts';
import type { Draft } from './fixtures.ts';

function reading(key: string) {
  const graph = readProject(fileURLToPath(new URL('../../../../examples/reminders/', import.meta.url))) as Draft;
  const theory = graph.theories.find((t) => t.key === key)!;
  return { theory, runs: async () => (await Effect.runPromise(snapshotOf(graph))).theories[key]!.runs };
}

test('every run on the inputs of today is marked, also while two branches disagree', async () => {
  const { theory, runs } = reading('forma/attempts');
  const q = theory.experiments.find((v) => v.id === 'driver')!, run = theory.runs.find((r) => r.id === q.run)!;
  const answer = run.answers.find((a) => a.id === q.id)!;
  theory.runs.push({ ...run, id: 'again' },
    { ...run, id: 'another-driver', answers: [{ ...answer, basis: { ...answer.basis!, execution: 'another driver' } }] });
  const marked = async () => (await runs()).filter((r) => r.answers.some((a) => a.id === q.id && a.rules!.sameInputs)).map((r) => r.id);
  assert.deepEqual(await marked(), [run.id, 'again']);
  // Of two branches that disagree neither is in use.
  delete q.run;
  Object.assign(q, { state: 'stale', previous: run.id });
  assert.deepEqual(await marked(), [run.id, 'again']);
  // After an edit the same field names a run of other inputs.
  q.sourceChanges = [];
  assert.deepEqual(await marked(), []);
  // An experiment that cannot be read has no inputs to compare.
  delete q.sourceChanges;
  delete q.basis;
  assert.deepEqual(await marked(), []);
});

test('a fault is unrelated to an answer without its aim, as long as its own model can be read', async () => {
  const { theory, runs } = reading('forma/occurrences');
  const unrelated = async () => (await runs()).flatMap((r) => r.answers).flatMap((a) => a.rules!.unrelated.map((id) => id + ' for ' + a.id));
  assert.deepEqual(await unrelated(), []);
  theory.experiments.find((q) => q.id === 'over-accepted')!.control!.name = 'Visible::untested';
  assert.deepEqual(await unrelated(), ['over-accepted for accounting']);
  // One missing file leaves every model of the theory without its source.
  for (const m of theory.models) {
    delete m.path;
    delete m.source;
  }
  assert.deepEqual(await unrelated(), []);
});
