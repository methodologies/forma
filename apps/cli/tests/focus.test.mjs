import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cpSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { compare } from '../../../library/src/compare.mjs';
import { print } from '../src/print.mjs';
import { sealed } from '../../../library/src/record/json.mjs';
import { fixture, native } from './fixture.mjs';

const find = ['find', 'delivery', 'deduplication', '--on', 'once,retry',
  '--conclusion', 'The server can recognise a second request.',
  '--because', 'The receipt remains available.', '--reopen', 'The record expires.'];

function reminders(t, prepare) {
  const f = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), f.root, { recursive: true, filter: (p) => !p.endsWith('/.index') });
  prepare?.(f);
  return f.doIt;
}

test('a reopened finding distinguishes the previous confirmation from the changed evidence', async (t) => {
  const read = reminders(t, (f) => {
    const file = 'src/scheduler/scheduler.js';
    f.write(file, f.read(file).replace('at: now,', 'at: now, slot: entry.due,'));
  });
  const open = await read('read', 'attempts', '--finding', 'same-requests');
  assert.equal(open.finding.state, 'reopen');
  const text = print('read', open);
  assert.match(text, /Previously confirmed · The saved requests match/);
  assert.doesNotMatch(text, /  Confirmed ·/);
  assert.match(print('handoff', await read('handoff', 'attempts')), /Previously confirmed · The saved requests match/);
});

test('a focused answer compares model descriptions independently of executable source', async (t) => {
  const read = reminders(t, (f) => {
    const path = 'forma/occurrences/theory.json';
    const header = JSON.parse(f.read(path));
    header.models.find((m) => m.id === 'provider').meaning = 'A receipt identifies a retry.';
    f.write(path, header);
  });
  const { current, result } = await read('read', 'occurrences', 'worker', '--run', 'worker-restart');
  assert.equal(current.state, 'review');
  assert.deepEqual(result.sourceChanges, []);
  assert.deepEqual(current.wordChanges, result.wordChanges);
  assert.deepEqual(result.wordChanges, [{
    reason: 'model forma/occurrences#provider', field: 'meaning',
    before: result.answer.input.models.find((m) => m.id === 'provider').meaning,
    after: 'A receipt identifies a retry.',
  }]);
});

test('a focused answer compares imported sources and remains readable after losing an input', async (t) => {
  const path = 'forma/occurrences/designs/receipt.spock';
  let remove;
  const read = reminders(t, (f) => {
    f.write(path, '// New policy under review.\n' + f.read(path));
    remove = () => unlinkSync(join(f.root, path));
  });
  const saved = () => read('read', 'occurrences', 'end-to-end', '--run', 'worker-restart');
  const before = await saved();
  assert.equal(before.current.state, 'stale');
  assert.equal(before.result.status, 'previous');
  assert.deepEqual(before.result.sourceChanges, [{ ref: 'forma/occurrences#provider', line: 1, path,
    previousPath: path, before: 'use promise {}', after: '// New policy under review.' }]);
  remove();
  const blocked = await saved();
  assert.equal(blocked.current.state, 'blocked');
  assert.equal(blocked.result.digest, before.result.digest);
  assert.equal(blocked.result.sourceChanges, undefined);
  assert.equal(blocked.result.wordChanges, undefined);
  assert.equal(blocked.result.changes, undefined);
  assert.doesNotMatch(print('read', blocked), /First source change/);
});

test('comparison pairs an original failure with a unique matching request history unless the reader selects a path', async (t) => {
  const read = reminders(t);
  const saved = async (id) => (await read('read', 'attempts', id)).result;
  const success = await saved('driver');
  const failure = await saved('one-call');
  const episodes = success.answer.episodes;
  const matching = episodes.shift();
  episodes.splice(1, 0, matching);
  const comparePaths = (a, b, options = {}) => compare('forma/attempts', a, 'forma/attempts', b, options);
  const paired = comparePaths(success, failure);
  assert.equal(paired.left.path.index, 2);
  assert.equal(paired.requests.aligned, 'left');
  assert.equal(paired.comparable, true);
  assert.equal(paired.firstDifference, null);
  assert.match(print('compare', paired), /left path is the only one/);
  assert.equal(comparePaths(failure, success).requests.aligned, 'right');
  assert.equal(comparePaths(failure, success, { leftPath: 1 }).right.path.index, 1);
  assert.equal(comparePaths(success, failure, { leftPath: 1 }).left.path.index, 1);
  episodes.push(matching);
  const multiple = comparePaths(success, failure);
  assert.equal(multiple.left.path.index, 1);
  assert.deepEqual(multiple.requests.leftPaths, [2, episodes.length]);
  assert.equal(multiple.requests.aligned, undefined);
  // Every history opens with a reset. That alone makes no two of them a pair.
  episodes.pop();
  failure.answer.episodes[0].splice(1);
  assert.equal(comparePaths(success, failure).requests.aligned, undefined);
});

test('a maintainer can inspect an observation, its meaning and the loop in a progress failure', async (t) => {
  const read = reminders(t);
  const restart = await read('read', 'occurrences', 'restart');
  const text = print('read', restart);
  assert.match(text, /Recorded events · 11 steps/);
  assert.equal(restart.result.path.steps.length, 11);
  assert.match(text, /\n  1  .*\n  2  .*\n  3  .*\n[\s\S]*\n  11  /);
  const at = print('read', await read('read', 'occurrences', 'restart', '--step', '6'));
  assert.match(at, /Step 6 and its predecessor\n  5  .*\n  6  /);
  assert.doesNotMatch(at, /\n  (?:4|7)  /);
  const first = await read('read', 'attempts', 'after-stop', '--step', '1');
  assert.equal(first.result.path.selectedStep, 1);
  assert(!('occurrence' in first.result.path.steps[0].values));
  assert.match(print('read', first), /\nMeanings\n  entity:occurrence · /);
  const loop = await read('read', 'occurrences', 'interrupted');
  assert.equal(loop.result.path.loop.to, 2);
  assert.match(print('read', loop), /Loop to step 2 via Service::send/);
  const snooze = await read('read', 'attempts', 'possibilities', '--path', '2');
  assert.match(snooze.result.path.label, /snooze/);
  assert.match(print('read', snooze), /Path 2 of 2.*Calls::snooze[\s\S]+--path 1/);
  await assert.rejects(read('read', 'attempts', 'after-stop', '--path', '2'), /No path/);
  await assert.rejects(read('read', 'attempts', 'after-stop', '--step', '3'), /No step/);
  await assert.rejects(read('read', 'attempts', 'after-stop', '--step', '0'), /Invalid/);
  await assert.rejects(read('read', 'attempts', '--step', '1'), /EXPERIMENT/);
  await assert.rejects(read('read', '--path', '2'), /EXPERIMENT/);
  // No live tool or model needed. Exercise omission labels with an extended display fixture.
  restart.result.path.steps.push(...restart.result.path.steps.slice(1, 9));
  const long = print('read', restart);
  assert.match(long, /steps 7–15 omitted .*--step 7/);
  assert.match(long, /\n  19  /);
});

test('a saved snooze identifies what the model supplied without putting it into the observation', async (t) => {
  const read = reminders(t);
  const selected = await read('read', 'attempts', 'after-snooze', '--run', 'same-requests', '--step', '2');
  const { answer, path } = selected.result;
  assert.deepEqual(path.steps[1].values, { id: 7, minute: 553, late: true, calls: 2 });
  assert.equal(answer.native.behavior[1].state.occurrence, 1);
  assert.deepEqual(selected.result.sourceChanges, []);
  assert.deepEqual(selected.result.wordChanges, [{
    reason: 'model forma/attempts#requests', field: 'meaning',
    before: answer.input.models[0].meaning,
    after: 'The notifier receives the reminder ID, the time of the attempt and a late flag. The model adds an occurrence number the notifier never receives.',
  }, {
    reason: 'subject forma/attempts#assumption:observer', field: 'failsWhen',
    before: 'The notifier receives a stable identity for each scheduled occurrence.',
    after: 'A request adds, drops or changes a field, or the notifier can look up the scheduled occurrence elsewhere.',
  }]);
  assert.deepEqual(answer.missing, []);
  const text = print('read', selected);
  assert.match(text, /trace · model requests · target requests/);
  assert.match(text, /model forma\/attempts#requests\n      Meaning as run · .*\n      Meaning now · .*the notifier never receives/);
  assert.match(text, /Unobserved model fields · occurrence\n.*result.answer.native.behavior/);
  assert.doesNotMatch(text, /Observation 2 .*occurrence|Missing required fields/);
});

test('the original reading stays distinct from a clarified term and limit after confirmation', async (t) => {
  const read = reminders(t, ({ read, write }) => {
    const terms = 'forma/attempts/vocabulary.json';
    const v = JSON.parse(read(terms));
    const observer = v.subjects.find((s) => s.id === 'assumption:observer');
    observer.meaning = 'The observer sees four fields, including a call count.';
    observer.failsWhen = 'A reply includes the scheduled occurrence.';
    write(terms, v);
    const file = 'forma/attempts/conformance/after-stop.json';
    const q = JSON.parse(read(file));
    q.limits = ['The observer has no clock of its own.'];
    write(file, q);
  });
  const inspect = async () => print('read', await read('read', 'attempts', 'after-stop'));
  const before = await inspect();
  assert.match(before, /after-stop \[review\]/);
  assert.match(before, /Declared recorder · forma\/attempts\/conformance\/record.mjs/);
  assert.match(before, /Watched at run · .*result.answer.input.watched/);
  assert.match(before, /Program today · forma .*system notifier/);
  await read('confirm', 'attempts', 'experiment', 'after-stop', '--because', 'The recorded minute still comes from the request.');
  const after = await inspect();
  assert.match(after, /after-stop \[current\]/);
  for (const screen of [before, after]) {
    assert.match(screen, /Changed since this run\n    experiment · limits\n      Limits as run · .*\n      Limits now · The observer has no clock.*Meaning now · The observer sees four.*Fails when now · A reply/s);
    // Only the words that somebody has edited since are marked as older.
    assert.match(screen, /\nScope · .*\nAssumes as run · observer · [^\n]*the reminder ID[^\n]*\n    Fails when · The notifier[^\n]*\nLimit as run · .*\nMeanings\n  entity:occurrence · /s);
    assert.equal(screen.match(/The observer sees four/g).length, 1);
  }
  assert.match(after, /Confirmed · The recorded minute/);
});

test('a citation shows the prediction and its recorded expectation even when the author changes it', async (t) => {
  const read = reminders(t, (f) => {
    const path = 'forma/attempts/conformance/one-call.json';
    f.write(path, { ...JSON.parse(f.read(path)), expect: 'matches' });
  });
  const saved = await read('read', 'attempts', '--finding', 'retry-window');
  const cited = saved.evidence.find((p) => p.id === 'one-call');
  assert.equal(cited.expected, 'diverges');
  assert.equal(cited.asExpected, true);
  assert.match(print('read', saved), /one-call @ retry-after-stop · diverges · as expected · test of scheduler\n    Expected to fail/);
});

test('a finding can show a shared judgement once and keep separate attributions and comparisons', async (t) => {
  const result = await reminders(t)('read', 'attempts', '--finding', 'retry-window');
  const [first, second, third] = result.evidence;
  const note = { because: 'The scheduler still tries again.', by: 'Sam', at: '2026-08-12T04:00:00Z', changes: ['request'] };
  first.review = { ...note, compared: [{ id: 'duplicate', run: 'old', outcome: 'counterexample', digest: 'b'.repeat(64) }] };
  second.review = { ...note, at: '2026-08-12T04:00:01Z' };
  third.review = { ...note, by: 'Kim' };
  const text = print('read', result);
  assert.equal(text.match(/The scheduler still tries again/g).length, 2);
  assert.match(text, /Same review note · duplicate, driver\n.*\n    Reviewed by Sam · 2026-08-12 UTC · request/);
  assert.match(text, /Reviewed by Kim · 2026-08-12 UTC · request/);
  assert.match(text, /Recorded comparison · duplicate @ old[^\n]*\n.*read .*duplicate --run retry-after-stop/);
});

test('a disagreement shows the observed and predicted values, and keeps reductions distinct', async (t) => {
  const read = reminders(t);
  const visit = (...args) => read('read', 'attempts', 'one-call', ...args);
  const first = await visit();
  assert.equal(first.result.status, 'selected');
  assert.equal(first.result.answer.asExpected, true);
  assert.deepEqual(first.result.histories.map((v) => v.index), [1, 2, 3]);
  const lines = print('read', first);
  assert.match(lines, /Path 1 of 3 .*original failure[\s\S]+reduction attempt/);
  assert.match(lines, /calls: the line says 2, the spec gives 1/);
  assert.match(lines, /The evidence is current\. The experiment expected a disagreement\. Ask whether this one still refutes the statement\.\nExpected to fail · After a stop/);
  const duplicate = print('read', await read('read', 'attempts', 'duplicate'));
  assert.match(duplicate, /The evidence is current\. The experiment expected a counterexample\.\nExpected to fail · The scheduler sends/);
  const attempt = await visit('--path', '2');
  assert.match(attempt.result.path.label, /reduction attempt/);
  assert.match(print('read', attempt), /Spock report · seed 0 · model just_once · a disagreement was expected\n  The original failure is in episode 1/);
  assert.doesNotMatch(lines, /reduced the failure/);
  const theory = print('read', await read('read', 'attempts'));
  assert.match(theory, /current · diverges · as expected · run retry-after-stop/);
  assert.match(theory, /current · counterexample · as expected/);
  const compare = (...options) => read('compare', 'attempts', 'driver', 'attempts', 'one-call', ...options);
  const same = await compare();
  assert.deepEqual(same.requests, { shared: 3, left: 3, right: 3, aligned: 'left' });
  assert.equal(same.firstDifference, null);
  assert.match(print('compare', same), /Both histories have the same requests, including reset/);
  assert.match(print('compare', same), /judge those replies differently/);
  const different = await compare('--left-path', '2');
  assert.equal(different.requests.shared, 0);
  assert.deepEqual(different.requests.leftPaths, [1]);
  assert.match(print('compare', different), /The driver requests differ at step 1\. .*\n  --left-path 1/);
  assert.equal(different.left.path.index, 2);
  assert.equal(different.firstDifference.step, 2);
});

test('a focused reading distinguishes a declaration without evidence from an absent name', async (t) => {
  const { doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const once = await doIt('read', 'delivery', 'once');
  assert.equal(once.result, null);
  await assert.rejects(doIt('read', 'delivery', 'once', '--step', '1'), /No saved answer/);
  assert.deepEqual(once.choices, []);
  assert.equal(once.current.state, 'unanswered');
  assert.deepEqual(once.controls.map((c) => c.id), ['retry', 'forget']);
  assert.match(print('read', once), /unanswered.*Under test.*trial/s);
  await assert.rejects(doIt('read', 'delivery', 'absent'), /No experiment/);
  await assert.rejects(doIt('read', 'delivery', '--finding', 'missing'), /No finding/);
  await assert.rejects(doIt('read', '--finding', 'missing'), /Choose a theory/);
  await assert.rejects(doIt('read', 'delivery', 'once', '--finding', 'deduplication'), /already selects/);
  await assert.rejects(doIt('read', 'delivery', '--run', 'once', '--finding', 'deduplication'), /already selects/);
  await assert.rejects(doIt('read', 'delivery', 'once', '--run', 'missing'), /No answer/);
});

test('a focused citation takes the original scope and result even after edits and repetition', native, async (t) => {
  const { doIt, root, write, read } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const saved = await doIt('run', 'delivery', '--name', 'lost-reply');
  const original = saved.answers.find((q) => q.id === 'retry');
  await doIt(...find);
  const file = 'forma/delivery/analysis/retry.json';
  const q = JSON.parse(read(file));
  q.statement = 'A retry has the same key as a previous change.';
  q.scope = 'Exactly one retry.';
  write(file, q);
  await doIt('run', 'delivery', 'retry', '--name', 'same-key');
  const finding = () => doIt('read', 'delivery', '--finding', 'deduplication');
  const before = await finding();
  assert.equal(before.finding.state, 'reopen');
  assert.equal(before.evidence[1].scope, original.input.experiment.scope);
  assert.equal(before.evidence[1].expected, original.expected);
  assert.equal(before.evidence[1].asExpected, original.asExpected);
  assert.match(print('read', before), /read .\/delivery retry --run lost-reply/);
  const current = await doIt('read', 'delivery', 'retry');
  assert.equal(current.result.run, 'same-key');
  assert.equal(current.result.status, 'selected');
  assert.deepEqual(current.citations, []);
  const earlier = await doIt('read', 'delivery', 'retry', '--run', 'lost-reply');
  assert.equal(earlier.result.status, 'historical');
  assert.deepEqual(earlier.result.answer, original);
  assert.equal(earlier.current.scope, q.scope);
  assert.deepEqual(earlier.result.sourceChanges, []);
  assert.deepEqual(earlier.result.changes, ['experiment · scope, statement']);
  assert.match(print('read', earlier), /Selected today · same-key.*Changed since this run\n    experiment · scope, statement/s);
  assert.doesNotMatch(print('read', earlier), /First source change/);
  assert.equal(earlier.citations[0].id, 'deduplication');
  assert.match(print('read', earlier), /historical · witness.*Statement now · A retry has the same key.*Scope now · Exactly one retry\..*Scope as run.*Cited by/s);
  await assert.rejects(doIt('read', 'delivery', 'forget', '--run', 'same-key'), /No answer/);
  unlinkSync(join(root, 'forma/delivery/runs/lost-reply.json'));
  const missing = await finding();
  assert(!missing.evidence[1].available);
  assert(!missing.evidence[1].scope);
  assert(!('expected' in missing.evidence[1]));
  assert.doesNotMatch(print('read', missing), / --run |Exactly one retry/);
  assert.deepEqual((await doIt('read', 'delivery', 'retry')).citations, []);
});

test('a focus on independent results offers names and a removed declaration keeps a cited history', native, async (t) => {
  const { root, doIt, write, read } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const first = await doIt('run', 'delivery', '--name', 'lost-reply');
  await doIt(...find);
  write('forma/delivery/runs/another.json', sealed({ ...first, id: 'another', after: [] }));
  const focus = await doIt('read', 'delivery', 'retry');
  assert.deepEqual(focus.choices, ['another', 'lost-reply']);
  assert.equal(focus.result, null);
  assert.deepEqual(focus.citations, []);
  assert.match(print('read', focus), /--run another.*--run lost-reply/s);
  assert.equal((await doIt('read', 'delivery', 'retry', '--run', 'another')).result.status, 'parallel');
  const vocabulary = JSON.parse(read('forma/delivery/vocabulary.json'));
  vocabulary.subjects.find((s) => s.id === 'assumption:retention').bindings[0].experiments = ['once'];
  write('forma/delivery/vocabulary.json', vocabulary);
  unlinkSync(join(root, 'forma/delivery/analysis/retry.json'));
  const removed = await doIt('read', 'delivery', 'retry', '--run', 'lost-reply');
  assert.equal(removed.current, null);
  assert.equal(removed.result.changes, undefined);
  assert.equal(removed.result.sourceChanges, undefined);
  assert.equal(removed.result.status, 'historical');
  assert.equal(removed.citations.length, 1);
  assert.match(print('read', removed), /removed from the current definition/);
});

test('the reason for an Intent link covers the selected group, even on a single answer', async (t) => {
  const read = reminders(t);
  const entry = await read('read', 'attempts', 'after-snooze');
  assert.deepEqual(entry.links[0].experiments, ['snoozed', 'after-snooze', 'driver']);
  const detail = print('read', entry);
  assert.match(detail, /Up to 2 model states fit the same step/);
  assert.match(detail, /Linked experiments · snoozed, after-snooze, driver\n  Reason for the group/);
  const impact = await read('impact', 'src/scheduler/scheduler.js');
  assert.deepEqual(impact.links, []);
  assert(impact.affected.some((q) => q.checks.some((c) => c.id === entry.links[0].check)));
  assert.match(print('impact', impact), /through affected experiments · 0 through Intent records/);
  assert.match(print('impact', impact), /Update the file separately[\s\S]+run with --name and --allow-exec/);
});
