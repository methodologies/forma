import assert from 'node:assert/strict';
import { test } from 'node:test';
import { traceRows } from '../../src/domain/derive/trace.ts';
import { Snapshot } from '../../src/domain/reading.ts';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { empty, graphWith, reminders } from '../intent.ts';

test('checks.md: both standings keep the whole examination, optional links, native evidence and earlier editions', () => {
  const linked = structuredClone(reminders);
  linked.examinations[0]!.links[0]!.status = 'unavailable';
  const unavailable = { ...linked, intent: { ...empty.intent, status: 'unavailable' as const, problem: 'Record missing.' } };
  const standalone = { ...reminders, intent: empty.intent, examinations: reminders.examinations.map((e) => ({ ...e, links: [] })) };
  for (const formal of [reminders, unavailable, standalone, empty]) {
    const snapshot = Snapshot.parse(JSON.parse(JSON.stringify(snapshotOf(graphWith(formal)))));
    assert.equal(snapshot.versions.formal, 'reading-digest');
    for (const { sheet } of Object.values(snapshot.readings)) {
      assert.deepEqual(sheet.formal, formal);
      assert.deepEqual(sheet.documents, []);
    }
  }
});

test('checks.md: the reading preserves every native name, including names on the Object prototype', () => {
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  exam.files = { ...exam.files, ['__proto__']: 'data' };
  const step = exam.questions[0]!.result!.steps[0]!;
  step.values = { ['__proto__']: 5, constructor: false, toString: 'text' };
  const snapshot = Snapshot.parse(JSON.parse(JSON.stringify(snapshotOf(graphWith(formal)))));
  assert.deepEqual(snapshot.readings.here.sheet.formal, formal);
});

test('checks.md: malformed questions, historical runs and bindings are refused at the graph boundary', () => {
  const graph = graphWith(reminders);
  assert.throws(() => snapshotOf({ ...graph, formal: undefined }), /formal/);
  assert.throws(() => snapshotOf({ ...graph, versions: { forma: { version: 'v' } } }), /versions\.formal/);
  const malformed = structuredClone(graph);
  const exam = malformed.formal.examinations[0]!;
  const step = exam.questions[0]!.result!.steps[0]!;
  Object.assign(step, { values: ['two'] });
  exam.subjects[0]!.bindings[0]!.lines = [0];
  exam.history[0]!.questions[0]!.previous[0]!.fromRevision = -1;
  assert.throws(() => snapshotOf(malformed), (error: Error) => {
    assert.match(error.message, /formal\.examinations\.0\.questions\.0\.result\.steps\.0\.values/);
    assert.match(error.message, /subjects\.0\.bindings\.0\.lines\.0/);
    assert.match(error.message, /history\.0\.questions\.0\.previous\.0\.fromRevision/);
    return true;
  });
});

test('checks.md: changes in state distinguish a missing name, null, a number and a string', () => {
  const start = { label: 'Start', values: { count: 1, forgotten: null, state: { a: false, b: [1, 2] } } };
  const end = { label: 'End', values: { count: '1', receipt: null, state: { b: [1, 2], a: false } } };
  assert.ok(traceRows(start).every((row) => row.change === null && row.before === undefined));
  assert.deepEqual(traceRows(end, start), [
    { name: 'count', before: '1', value: '"1"', change: 'changed' },
    { name: 'receipt', before: undefined, value: 'null', change: 'added' },
    { name: 'state', before: '{"a":false,"b":[1,2]}', value: '{"a":false,"b":[1,2]}', change: null },
    { name: 'forgotten', before: 'null', value: undefined, change: 'removed' },
  ]);
});

test('engines.md §trace: values that TLC has already printed keep its notation', () => {
  const end = { label: 'Retry', values: { phase: '"done"', charges: '2' } };
  assert.deepEqual(traceRows(end, undefined, 'tlc').map((row) => row.value), ['"done"', '2']);
});
