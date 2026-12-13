import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boundSubjects, canCompare, checksIn, claimFindings, compareQuestion, sourceWindow } from '../../src/domain/derive/formal.ts';
import { empty, once, recovery, reminders } from '../intent.ts';

test('the reverse Check index includes every link and keeps distinct claims for an unavailable Check', () => {
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  const link = exam.links[0]!;
  const other = formal.examinations[1]!;
  other.links = [{ ...link, claim: 'Earlier wording.' }];
  formal.intent = empty.intent;
  assert.deepEqual(checksIn(formal), [{
    id: once.id, connections: [{ exam, link }, { exam: other, link: other.links[0] }],
  }]);
  assert.equal(checksIn(reminders)[1]!.connections.length, 0);
});

test('question bindings use only the declared ID, without joining by file, term or dependency', () => {
  assert.deepEqual(boundSubjects(recovery, 'retry').map((b) => b.subject.id), ['entity:delivery']);
  assert.deepEqual(boundSubjects(recovery, 'Retry'), []);
  assert.deepEqual(boundSubjects(recovery, 'deliveries'), []);
});

test('literal source occurrences retain context, line numbers and case through different line endings', () => {
  const source = 'excluded\nline 2\r[a+]\r\n[a+][a+]\n[A+]\r\nline 6\nexcluded';
  const binding = { file: 'Model', term: '[a+]', questions: [], lines: [3, 4] };
  assert.deepEqual(sourceWindow(source, binding, 1), [
    { line: 2, selected: false, parts: ['line 2'] },
    { line: 3, selected: false, parts: ['', ''] },
    { line: 4, selected: true, parts: ['', '', ''] },
    { line: 5, selected: false, parts: ['[A+]'] },
    { line: 6, selected: false, parts: ['line 6'] },
  ]);
  assert.deepEqual(sourceWindow(source, binding, 2), []);
});

test('a dense line is shown in bounded excerpts with intact Unicode and every later match in reach', () => {
  const binding = { file: 'Model', term: 'x', questions: [], lines: [1] };
  const source = 'a'.repeat(43) + '🚲' + 'b'.repeat(99) + 'x'.repeat(20_000) + ' End';
  const first = sourceWindow(source, binding, 0)[0]!;
  assert.ok(first.parts[0]!.startsWith('🚲'));
  const count = first.clip!.count;
  assert.ok(count > 1);
  const last = sourceWindow(source, binding, 0, count - 1)[0]!;
  assert.ok(last.parts.at(-1)!.endsWith(' End'));
  assert.equal(last.clip?.after, false);
  assert.ok(first.parts.length < 250 && last.parts.length < 250);
});

test('one question can be compared across revisions without inventing a match after a rename', () => {
  const exam = structuredClone(recovery);
  const first = exam.history[0]!;
  assert.equal(canCompare([{ ...exam, history: [] }]), false);
  assert.equal(canCompare([exam]), true);
  assert.deepEqual(compareQuestion(exam, first, 'retry'), { left: 'recovery/1/retry', right: 'recovery/2/retry' });
  assert.deepEqual(compareQuestion(exam, exam, 'retry'), { left: 'recovery/2/retry', right: 'recovery/1/retry' });
  exam.questions[0]!.id = 'skip';
  assert.deepEqual(compareQuestion(exam, first, 'retry'), { left: 'recovery/1/retry' });
});

test('the claim index compares only live answers to directly bound questions and keeps gaps visible', () => {
  const formal = structuredClone(reminders);
  const claim = formal.subjects[0]!;
  claim.id = 'claim:delivery';
  const reading = () => claimFindings(formal).get(claim.id);
  const first = formal.examinations[0]!.questions[0]!;
  const second = formal.examinations[1]!.questions[0]!;
  assert.equal(claimFindings(reminders).size, 0);
  assert.equal(reading(), 'counterexample');
  second.result!.outcome = 'proved';
  assert.equal(reading(), 'Compare findings · counterexample · proved');
  second.result!.outcome = 'no-counterexample';
  assert.equal(reading(), 'Compare findings · counterexample · no-counterexample');
  first.current = false;
  assert.equal(reading(), 'run due again · no-counterexample');
  first.current = true;
  first.result!.outcome = 'witness';
  assert.equal(reading(), 'witness · no-counterexample');
  second.result!.outcome = 'no-witness';
  assert.equal(reading(), 'Compare findings · witness · no-witness');
  first.result = null;
  second.result!.outcome = 'inconclusive';
  assert.equal(reading(), 'not run · inconclusive');
  claim.questions.shift();
  assert.equal(reading(), 'inconclusive · Some definitions have no bound question');
  claim.questions.length = 0;
  assert.equal(reading(), 'No bound questions');
});
