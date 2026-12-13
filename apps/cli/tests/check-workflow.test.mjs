// Public examination, evidence and Check commands (checks.md).
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { forma, hasToolchain, repo, snapshot } from './helpers/forma.mjs';
import { sealed } from '../src/record/json.mjs';
import { runBasis, operation } from '../src/checks/tools.mjs';
import { record, save } from '../src/checks/records.mjs';

const id = 'behavior:reminder-fires-time-once-even:fires-once-after-restart';
const crash = 'assurance:no-reminder-shown-set-ever-lost:kept-through-crash';
const owner = 'intent/behavior/reminder-fires-time-once-even.md';

function sandbox(t, empty = false) {
  const dir = mkdtempSync(join(tmpdir(), 'forma-examination-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'project');
  if (empty) mkdirSync(root);
  else cpSync(join(repo, 'examples/reminders'), root, { recursive: true });
  const cli = (...args) => forma(root, [...args, '--json']);
  function ask(...args) {
    const result = cli(...args);
    assert.equal(result.status, 0, result.stderr || result.stdout.slice(0, 500));
    return result.json;
  }
  function refuse(...args) {
    const result = cli(...args);
    assert.equal(result.status, 1, result.stdout.slice(0, 500));
    assert.ok(result.json?.refused?.length > 0, result.stderr || result.stdout.slice(0, 500));
    return result.json.refused[0].says;
  }
  const read = (name = 'recovery', ...rest) => ask('read', name, ...rest).examinations[0];
  const path = join(root, '.forma/examinations/recovery.json');
  const copy = join(dir, 'copy');
  return { dir, root, ask, refuse, read, path, copy, page: join(root, owner), manifest: join(copy, 'examination.json') };
}

function edit(file, before, after) {
  const original = readFileSync(file, 'utf8');
  assert.ok(original.includes(before));
  writeFileSync(file, original.replace(before, after));
}

test('a concern in prose starts a standalone examination that survives an empty operation set', async (t) => {
  const { root, ask, read, copy, refuse } = sandbox(t, true);
  const before = await snapshot(root);
  assert.deepEqual(ask('read'), { examinations: [], subjects: [], intent: { status: 'absent', checks: [], problem: null } });
  assert.deepEqual(await snapshot(root), before);
  const question = 'The driver sees one collection receipt.';
  const start = ask('init', 'recovery', question);
  assert.equal(start.revision, 1);
  assert.equal(read().question, question);
  assert.deepEqual(read().questions, []);
  assert.match(ask('handoff', 'recovery').next.join(' '), /No operations/);
  assert.doesNotMatch(forma(root, ['handoff', 'recovery']).stdout, /intent/i);
  refuse('init', 'recovery', 'a different concern');
  refuse('examine', 'recovery');
  refuse('read', '--revision', '1');
  refuse('unpack', 'recovery', copy, '--revision', '2');
  assert.ok(!existsSync(copy));
  ask('unpack', 'recovery', copy);
  refuse('unpack', 'recovery', copy);
  assert.equal(ask('save', copy).changed, false);
  assert.ok(!existsSync(join(root, 'intent')));
  assert.equal(ask('explore').formal.examinations[0].question, question);
});

test('a formal project can add, read and remove Intent through the bundled command', (t) => {
  const { root, ask, read, refuse } = sandbox(t, true);
  ask('init', 'recovery', 'Recover once.');
  mkdirSync(join(root, 'src'));
  const start = forma(root, ['intent', 'start', '--code-root', 'src']);
  assert.equal(start.status, 0, start.stderr);
  assert.equal(ask('checks').intent.status, 'available');
  assert.deepEqual(ask('checks').intent.checks, []);
  writeFileSync(join(root, 'intent/behavior/job.md'), [
    '---', '{"id":"behavior:job"}', '---', '# Recover the job', '', 'A job resumes once.', '',
    '### Check resume', '', '**Claim.** The worker restarts the job once.',
    '**Fails when.** Two more workers start.', '**Applied by.** judgment', '',
  ].join('\n'));
  const key = 'behavior:job:resume';
  assert.equal(ask('checks', key).intent.checks[0].id, key);
  refuse('link', 'recovery', key);
  refuse('link', 'recovery', key, '--because', '   ');
  refuse('link', 'recovery', key, '--because', 'Job retry.', '--relies', 'blueprint:missing');
  ask('link', 'recovery', key, '--because', 'The job can be restarted at two points.');
  assert.equal(read().links[0].status, 'current');
  ask('unlink', 'recovery', key);
  assert.deepEqual(read().links, []);
  assert.equal(ask('checks', key).intent.checks.length, 1);
});

test('two related examinations retain independent evidence and the actual bindings behind a shared claim', async (t) => {
  const { root, ask, read } = sandbox(t);
  const before = await snapshot(root);
  const all = ask('read');
  assert.deepEqual(ask('explore').formal, all);
  assert.deepEqual(ask('checks'), all);
  const handoff = ask('handoff', id);
  assert.deepEqual(handoff.intent.checks.map((c) => c.id), [id]);
  assert.deepEqual(handoff.examinations.map((e) => e.name), ['policy', 'recovery']);
  assert.deepEqual(handoff.examinations.flatMap((e) => e.links.map((l) => l.check)), [id, id]);
  assert.deepEqual(ask('checks', crash).examinations.map((e) => e.name), ['recovery']);
  assert.ok(handoff.next.some((s) => s.includes('recovery retry')));
  assert.deepEqual(read().links.map((l) => l.check), [crash, id]);
  const { questions } = read();
  assert.deepEqual(questions.map((q) => q.result.outcome), ['counterexample', 'counterexample', 'no-counterexample']);
  assert.deepEqual(questions.slice(0, 2).map((q) => q.result.steps.at(-1).values.deliveries), ['2', '0']);
  assert.deepEqual(read('policy').questions.map((q) => q.result.outcome), ['witness', 'no-witness', 'witness', 'counterexample']);
  const { subjects: [one] } = ask('subject', 'claim:one-delivery');
  assert.ok(one.varies);
  assert.deepEqual(one.meanings.map((m) => m.name), ['policy', 'recovery']);
  assert.ok(one.usedBy.includes('claim:every-policy-works'));
  assert.ok(one.dependsOn.includes('entity:delivery-count'));
  assert.equal(one.questions.length, 6);
  for (const exam of all.examinations) for (const subject of exam.subjects) for (const b of subject.bindings) {
    assert.ok(b.lines.length > 0);
    for (const line of b.lines) assert.ok(exam.files[b.file].split('\n')[line - 1].includes(b.term));
  }
  const open = ask('subject', 'claim:recovery-completes');
  assert.deepEqual(open.subjects[0].questions, []);
  assert.deepEqual(open.examinations.map((e) => e.name), ['recovery']);
  assert.doesNotMatch(forma(root, ['subject', 'claim:recovery-completes']).stdout, /counterexample/);
  assert.deepEqual(await snapshot(root), before);
});

test('a moved Check stays linked, a method change calls for review, each link renews independently', (t) => {
  const { root, page, ask, read, refuse } = sandbox(t);
  const moved = join(root, 'intent/behavior/moved.md');
  renameSync(page, moved);
  const before = read();
  assert.ok(before.links.every((l) => l.status === 'current'));
  const generation = ask('explore').generation;
  edit(moved, '**Applied by.** test', '**Applied by.** judgment');
  const changed = ask('explore');
  assert.notEqual(changed.generation, generation);
  assert.match(read().links.find((l) => l.check === id).review.join(' '), /method/);
  assert.equal(read().links.find((l) => l.check === crash).status, 'current');
  assert.deepEqual(read().questions, before.questions);
  ask('box');
  ask('account');
  ask('missing');
  const old = before.links.find((l) => l.check === id);
  refuse('link', 'recovery', id, '--because', old.because, '--relies', 'behavior:a,behavior:a');
  ask('link', 'recovery', id, '--because', old.because, '--relies', old.relies.join(','));
  assert.deepEqual(read().links, before.links);
  assert.equal(read('policy').links[0].status, 'review');
  ask('unlink', 'policy', id);
  assert.deepEqual(read('policy').links, []);
  assert.deepEqual(read().questions, before.questions);
});

test('checks.md §intent preserves runs and revisions while replacing and removing the live reason', (t) => {
  const { ask, read, path, copy, manifest } = sandbox(t);
  const stored = () => JSON.parse(readFileSync(path, 'utf8'));
  const initial = read();
  const original = initial.links.find((l) => l.check === id);
  ask('unpack', 'recovery', copy);
  edit(manifest, initial.question, 'Delivery across a restart');
  ask('save', copy, '--replace', '1');
  const { revisions } = stored();
  const because = 'Recovery can interrupt delivery after the send.';
  ask('link', 'recovery', id, '--because', because);
  const current = read().links.find((l) => l.check === id);
  assert.equal(current.because, because);
  assert.equal(current.revision, 2);
  assert.deepEqual(current.relies, []);
  assert.equal(JSON.stringify(stored()).includes(original.because), false);
  assert.deepEqual(stored().revisions, revisions);
  assert.deepEqual(read('recovery', '--revision', '1').links, []);
  ask('unlink', 'recovery', id);
  assert.equal(JSON.stringify(stored()).includes(because), false);
  assert.deepEqual(stored().revisions, revisions);
  assert.deepEqual(read().questions, initial.questions);
  assert.deepEqual(read().links.map((l) => l.check), [crash]);
  assert.deepEqual(ask('handoff', id).examinations.map((e) => e.name), ['policy']);
});

test('checks.md §reading: after the last unlink only a live Check remains selectable by its ID', (t) => {
  const { root, dir, ask, refuse, read } = sandbox(t);
  const original = read().questions;
  ask('unlink', 'recovery', id);
  ask('unlink', 'policy', id);
  for (const command of ['checks', 'handoff']) {
    const reading = ask(command, id);
    assert.deepEqual(reading.intent.checks.map(check => check.id), [id]);
    assert.deepEqual(reading.examinations, []);
  }
  renameSync(join(root, 'intent'), join(dir, 'outside'));
  for (const command of ['checks', 'handoff']) assert.ok(refuse(command, id).includes(id));
  assert.deepEqual(read().questions, original);
});

test('a missing Check, absent project or unreadable external record preserves the original claim', (t) => {
  const { root, dir, ask, read, refuse, copy } = sandbox(t);
  const before = read();
  const linked = (x) => x.links.find((l) => l.check === id);
  renameSync(join(root, 'intent'), join(dir, 'original'));
  assert.equal(linked(read()).status, 'unavailable');
  assert.deepEqual(ask('handoff', id).examinations[1].questions, before.questions);
  assert.equal(forma(root, ['intent', 'start']).status, 0);
  assert.equal(linked(read()).status, 'missing');
  assert.equal(linked(read()).claim, linked(before).claim);
  writeFileSync(join(root, 'intent/intent.json'), '{');
  const graph = ask('explore');
  assert.equal(graph.formal.intent.status, 'unavailable');
  assert.ok(graph.formal.intent.problem);
  assert.deepEqual(read().questions, before.questions);
  refuse('link', 'recovery', id, '--because', 'No current Check.');
  ask('unpack', 'recovery', copy);
  ask('unlink', 'recovery', id);
  assert.equal(read().links.length, 1);
  assert.deepEqual(read().questions, before.questions);
});

test('a missing Check keeps its own linked claim and stays out of unrelated handoffs', (t) => {
  const { root, ask } = sandbox(t);
  const other = 'blueprint:only-scheduler-fires-reminders:no-second-sender';
  ask('link', 'recovery', other, '--because', 'The model has one sender.');
  const file = join(root, 'intent/blueprint/only-scheduler-fires-reminders.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace(/### Check no-second-sender[^]*?## Why/, '## Why'));
  assert.ok(ask('checks').intent.checks.length > 0);
  for (const command of ['checks', 'handoff']) {
    const missing = forma(root, [command, other]).stdout;
    assert.match(missing, /no-second-sender · missing/);
    assert.doesNotMatch(missing, /No Checks yet|fires-once-after-restart/);
    assert.doesNotMatch(forma(root, [command, id]).stdout, /no-second-sender/);
  }
});

test('losing a dependency still reports changes to the Check and method', (t) => {
  const { root, page, dir, read } = sandbox(t);
  edit(page, '**Applied by.** test', '**Applied by.** judgment');
  edit(page, '**Claim.** ', '**Claim.** In the background, ');
  renameSync(join(root, 'intent/description/src/scheduler/scheduler.js.md'), join(dir, 'missing'));
  const link = read().links.find((l) => l.check === id);
  assert.equal(link.status, 'review');
  assert.ok(link.review.some((r) => r.includes('no record description:src.scheduler.scheduler-js')));
  assert.ok(link.review.includes('Check text changed.'));
  assert.ok(link.review.includes('Declared method changed.'));
});

test('a separate record can change relevance without invalidating the formal answer', (t) => {
  const { root, read } = sandbox(t);
  const before = read();
  edit(join(root, owner), 'Not decided:', 'Always record:');
  assert.ok(read().links.find((l) => l.check === id).review.some((s) => s.includes('Record meaning')));
  assert.deepEqual(read().questions, before.questions);
});

test('explicit revision retains old sources and runs, prose reuses a matching run, configuration is local', (t) => {
  const { root, ask, read, refuse, dir, copy, manifest } = sandbox(t);
  const before = read();
  ask('unpack', 'recovery', copy);
  edit(manifest, before.question, 'Is delivery observable during recovery?');
  refuse('save', copy);
  refuse('save', copy, '--replace', '02');
  refuse('save', copy, '--replace', '2');
  assert.equal(ask('save', copy, '--replace', '1').revision, 2);
  assert.equal(ask('save', copy).changed, false);
  refuse('save', copy, '--replace', '1');
  const amended = read();
  assert.deepEqual(amended.questions, before.questions);
  assert.ok(amended.links.every((l) => l.status === 'review'));
  assert.equal(amended.history[0].question, before.question);
  assert.equal(amended.questions[0].fromRevision, 1);
  assert.doesNotMatch(ask('handoff', id).next.join(' '), /historical results/);
  assert.match(forma(root, ['read']).stdout, /retry · .*counterexample · from revision 1/);
  edit(join(copy, 'retry.cfg'), 'Retry = TRUE', 'Retry = FALSE');
  assert.match(refuse('save', copy, '--replace', '2'), /Locate action:retry/);
  edit(join(copy, 'retry.cfg'), 'Retry = FALSE', 'Retry = TRUE  ');
  assert.equal(ask('save', copy, '--replace', '2').revision, 3);
  const latest = read();
  assert.equal(latest.questions[0].result, null);
  const historical = ask('handoff', crash).next.filter((s) => s.includes('historical results'));
  assert.equal(historical.length, 1);
  assert.match(historical[0], /retry \(counterexample\).*forma read recovery --revision 1/);
  assert.doesNotMatch(historical[0], /skip|atomic/);
  assert.deepEqual(latest.questions.slice(1), before.questions.slice(1));
  const first = read('recovery', '--revision', '1');
  assert.deepEqual(first.questions, before.questions);
  assert.deepEqual(first.links, []);
  const old = join(dir, 'old');
  ask('unpack', 'recovery', old, '--revision', '1');
  assert.equal(readFileSync(join(old, 'retry.cfg'), 'utf8'), before.files['retry.cfg']);
  assert.equal(JSON.parse(readFileSync(join(old, 'examination.json'))).question, before.question);
});

test('a linked handoff keeps removed counterexamples distinct and identifies unbound local subjects', (t) => {
  const { root, ask, copy, manifest } = sandbox(t);
  ask('unpack', 'recovery', copy);
  const data = JSON.parse(readFileSync(manifest));
  data.questions = data.questions.filter((q) => q.id === 'atomic');
  for (const s of data.subjects) for (const b of s.bindings ?? []) {
    b.questions = b.questions.filter((id) => id === 'atomic');
  }
  writeFileSync(manifest, JSON.stringify(data));
  ask('save', copy, '--replace', '1');
  const reading = ask('handoff', id);
  assert.ok(reading.subjects.find((s) => s.id === 'action:skip').questions.some((q) => q.name === 'policy'));
  const gaps = reading.next.filter((s) => s.includes('bound to action:skip'));
  assert.deepEqual(gaps, ['No operation is bound to action:skip in recovery.']);
  const retained = reading.next.find((s) => s.includes('historical results'));
  assert.match(retained, /retry \(counterexample\), skip \(counterexample\).*forma read recovery --revision 1/);
  assert.doesNotMatch(retained, /atomic/);
  const text = forma(root, ['handoff', crash]).stdout;
  assert.ok(text.includes(retained));
  assert.match(text, /no-counterexample/);
  assert.equal(ask('handoff', 'recovery').next.filter((s) => s === retained).length, 1);
});

test('a subject surfaces a changed dependency in its own examination', (t) => {
  const { root, ask, copy, manifest } = sandbox(t);
  ask('unpack', 'recovery', copy);
  const data = JSON.parse(readFileSync(manifest));
  const design = 'design/brief/states.md';
  const state = 'state:recorded';
  data.subjects.find((s) => s.id === state).design = design;
  mkdirSync(join(root, 'design/brief'), { recursive: true });
  writeFileSync(join(root, design), 'The delivery count is durable.');
  writeFileSync(manifest, JSON.stringify(data));
  ask('save', copy, '--replace', '1');
  const read = () => forma(root, ['subject', 'claim:one-delivery']).stdout;
  assert.doesNotMatch(read(), /Review dependency/);
  rmSync(join(root, design));
  assert.ok(read().includes('Review dependency state:recorded: Cannot read design page: ' + design));
  assert.doesNotMatch(forma(root, ['subject', 'action:skip']).stdout, /Review dependency state:recorded/);
});

test('a design citation changes independently and review is explicit even with the same model', (t) => {
  const { root, ask, read, copy, manifest, refuse, dir } = sandbox(t);
  ask('unpack', 'recovery', copy);
  const data = JSON.parse(readFileSync(manifest));
  const design = 'design/brief/delivery.md';
  data.subjects[0].design = design;
  mkdirSync(join(root, 'design/brief'), { recursive: true });
  writeFileSync(manifest, JSON.stringify(data));
  refuse('save', copy, '--replace', '1');
  const page = join(root, design);
  writeFileSync(page, 'An observer can count the deliveries.');
  ask('save', copy, '--replace', '1');
  const before = read();
  assert.equal(before.subjects[0].designHash.length, 64);
  assert.deepEqual(before.subjects[0].review, []);
  writeFileSync(page, 'The scheduler itself can count the deliveries.');
  const changed = read();
  assert.deepEqual(changed.questions, before.questions);
  assert.match(changed.subjects[0].review.join(' '), /changed/);
  assert.ok(ask('handoff', 'recovery').next.some((s) => s.includes(design)));
  refuse('save', copy);
  ask('save', copy, '--replace', '2');
  assert.deepEqual(read().subjects[0].review, []);
  const elsewhere = join(dir, 'elsewhere.md');
  renameSync(page, elsewhere);
  symlinkSync(elsewhere, page);
  assert.match(read().subjects[0].review.join(' '), /Cannot read/);
  refuse('save', copy, '--replace', '3');
});

test('unknown fields, invalid bindings, unsafe paths, duplicate IDs and broken seals fail closed', (t) => {
  const { dir, ask, refuse, path, copy, manifest } = sandbox(t);
  ask('unpack', 'recovery', copy);
  const original = JSON.parse(readFileSync(manifest));
  for (const change of [
    (p) => { p.name = '../outside'; },
    (p) => { p.questions[0].file = '../other.tla'; },
    (p) => { p.questions[0].limits = []; },
    (p) => { p.questions[0].result = { outcome: 'proved' }; },
    (p) => { p.questions[0].id = p.questions[1].id; },
    (p) => { p.subjects.push(p.subjects[0]); },
    (p) => { p.subjects[0].design = 'design/../../other.md'; },
    (p) => { p.subjects[0].bindings[0].term = 'AbsentTerm'; },
    (p) => { p.subjects[0].bindings[0].questions = ['ghost']; },
    (p) => { p.subjects[0].bindings[0] = { file: 'retry.cfg', term: 'TRUE', questions: ['skip'] }; },
    (p) => { p.subjects[0].dependsOn = ['claim:missing']; },
    (p) => { p.transitions[0].from = 'action:retry'; },
    (p) => { p.transitions[0].action = 'action:missing'; },
    (p) => { p.transitions[0].from = 'state:missing'; },
    (p) => { p.questions[0].operation = 'prove'; },
  ]) {
    const data = structuredClone(original);
    data.name = 'another';
    change(data);
    writeFileSync(manifest, JSON.stringify(data));
    refuse('save', copy);
  }
  writeFileSync(manifest, JSON.stringify(original));
  symlinkSync(path, join(copy, 'Link.tla'));
  refuse('save', copy);
  edit(path, '"counterexample"', '"proved"');
  assert.match(refuse('read'), /digest/);
  renameSync(path, join(dir, 'old'));
  symlinkSync(join(dir, 'old'), path);
  refuse('checks');
  // Damage to another examination does not block a direct reading by name.
  assert.equal(ask('read', 'policy').examinations[0].name, 'policy');
});

test('a prior build remains readable independently of the Check basis and a changed input cannot reuse a seal', (t) => {
  const { read, path, refuse } = sandbox(t);
  const value = JSON.parse(readFileSync(path));
  const edition = value.revisions[0];
  const first = edition.runs[0];
  first.forma = '0.1.0+112233445566';
  first.basis = runBasis(operation(edition.manifest.questions[0], edition.files), first.forma);
  writeFileSync(path, sealed(value).text);
  const exam = read();
  assert.ok(exam.links.every((l) => l.status === 'current'));
  assert.equal(exam.questions[0].current, false);
  assert.equal(exam.questions[0].result.outcome, 'counterexample');
  edition.files['retry.cfg'] += '\n';
  writeFileSync(path, sealed(value).text);
  assert.match(refuse('read', 'recovery'), /Invalid saved answer/);
});

test('a writer cannot overwrite a concurrent link change with an old reading', async (t) => {
  const { root, ask, read } = sandbox(t);
  const prior = record(root, 'recovery');
  ask('unlink', 'recovery', id);
  await assert.rejects(save(root, prior, { ...prior, links: [] }), /changed during/);
  assert.deepEqual(read().links.map((l) => l.check), [crash]);
});

test('a refused batch records no partial result and an explicit rerun retains the previous run', { skip: !hasToolchain }, (t) => {
  const { ask, refuse, read, copy, manifest } = sandbox(t);
  ask('unpack', 'recovery', copy);
  const { questions } = JSON.parse(readFileSync(manifest));
  questions[1].file = 'Broken.tla';
  writeFileSync(manifest, JSON.stringify({ name: 'batch', question: 'Restart.', questions: questions.slice(0, 2) }));
  const input = readFileSync(join(copy, 'Reminder.tla'), 'utf8');
  writeFileSync(join(copy, 'Broken.tla'), input.replace('MODULE Reminder', 'MODULE Broken').replace('deliveries = 1', 'deliveries = UndefinedName'));
  ask('save', copy);
  const first = ask('examine', 'batch', 'retry');
  const before = read('batch');
  assert.equal(before.questions[0].result.outcome, 'counterexample');
  assert.equal(before.questions[1].result, null);
  refuse('examine', 'batch');
  assert.deepEqual(read('batch'), before);
  ask('examine', 'batch', 'retry');
  assert.deepEqual(read('batch').questions[0].previous[0].result, first.questions[0].result);
});

test('a removed Intent project cannot block a trusted native run', { skip: !hasToolchain }, (t) => {
  const { root, dir, ask, read } = sandbox(t);
  renameSync(join(root, 'intent'), join(dir, 'gone'));
  const run = ask('examine', 'recovery', 'retry');
  assert.equal(run.questions[0].result.outcome, 'counterexample');
  assert.equal(read().questions[0].previous.length, 1);
  assert.ok(read().links.every((l) => l.status === 'unavailable'));
});

test('repeated JSON fields cannot lose an operation, even after unescaping a nested key', (t) => {
  const { ask, refuse, copy, manifest } = sandbox(t, true);
  mkdirSync(copy);
  const title = 'The text includes "roles: a" and \\ at the end.';
  const packet = { name: 'entry', question: title, questions: [], subjects: [{ id: 'state:here', meaning: title }] };
  const json = JSON.stringify(packet);
  for (const invalid of [
    json.replace('"questions":', '"questions":[{"id":"lost"}],"questions":'),
    json.replace('"meaning":', '"meaning":"lost","mea\\u006eing":'),
  ]) {
    writeFileSync(manifest, invalid);
    assert.match(refuse('save', copy), /Duplicate JSON field/);
    assert.deepEqual(ask('read').examinations, []);
  }
  writeFileSync(manifest, json);
  assert.equal(ask('save', copy).revision, 1);
});

test('arbitrary suffixes preserve name order and a full compact manifest survives unpacking', (t) => {
  const { ask, copy, dir, manifest } = sandbox(t, true);
  mkdirSync(copy);
  const packet = { name: 'sender', question: '', questions: [] };
  packet.question = 'a'.repeat(1024 * 1024 - Buffer.byteLength(JSON.stringify(packet)));
  writeFileSync(manifest, JSON.stringify(packet));
  assert.equal(ask('save', copy).changed, true);
  const next = join(dir, 'unpacked');
  ask('unpack', 'sender', next);
  assert.equal(ask('save', next).changed, false);
  ask('init', 'sender-a', 'Additional sender');
  ask('init', 'send', 'Delivery');
  assert.deepEqual(ask('read').examinations.map((e) => e.name), ['send', 'sender', 'sender-a']);
});

test('a valid digest cannot turn the retained tool report into a different outcome or path', (t) => {
  const { root, refuse, ask } = sandbox(t, true);
  for (const [example, name] of [
    ['reminders', 'recovery'], ['reminders', 'policy'], ['paperclip-erp', 'collection-retry'], ['lease', 'lease'],
  ]) {
    const folder = '.forma/examinations';
    const file = name + '.json';
    mkdirSync(join(root, folder), { recursive: true });
    const path = join(root, folder, file);
    const original = JSON.parse(readFileSync(join(repo, 'examples', example, folder, file)));
    writeFileSync(path, sealed(original).text);
    assert.ok(ask('read', name).examinations[0].questions.length);
    for (const [index, { result }] of original.revisions.at(-1).runs.entries()) {
      const changed = structuredClone(original);
      changed.revisions.at(-1).runs[index].result.outcome = result.outcome === 'proved' ? 'counterexample' : 'proved';
      writeFileSync(path, sealed(changed).text);
      assert.match(refuse('read', name), /Invalid saved answer/);
    }
    const result = original.revisions.at(-1).runs.find((run) => run.result.steps.length).result;
    result.steps[0].label = 'A different action';
    writeFileSync(path, sealed(original).text);
    assert.match(refuse('read', name), /Invalid saved answer/);
    result.native = null;
    writeFileSync(path, sealed(original).text);
    assert.match(refuse('read', name), /Invalid saved answer/);
  }
});

test('a partial Spock answer keeps the demonstrated violation in the handoff', { skip: !process.env.FORMA_SPOCK }, (t) => {
  const { root, ask, copy, manifest } = sandbox(t, true);
  mkdirSync(copy);
  const file = 'refunds.spock';
  const source = readFileSync(join(repo, 'apps/cli/tests/fixtures/spock', file), 'utf8');
  const q = {
    id: 'refund', ask: 'Can a retry refund one order twice?', engine: 'spock', operation: 'check',
    file, target: 'combined', scope: 'One order', assumptions: [], limits: ['No partial refunds.'],
  };
  writeFileSync(manifest, JSON.stringify({ name: 'retry', question: 'Refunds after a retry.', questions: [q] }));
  writeFileSync(join(copy, file), source + '\nmodel combined { ..retry; properties = [State::can_refund]; }\n');
  ask('save', copy);
  const [{ result }] = ask('examine', 'retry').questions;
  assert.equal(result.outcome, 'inconclusive');
  const { next } = ask('handoff', 'retry');
  assert.match(next.join(' '), /Explain the counterexample.*State::at_most_once.*unchecked/);
  assert.match(next.join(' '), /what would resolve/);

  writeFileSync(join(copy, file), source.replace('refunds: 0', 'refunds: 9007199254740993'));
  q.target = 'once';
  writeFileSync(manifest, JSON.stringify({ name: 'retry', question: 'The initial balance.', questions: [q] }));
  ask('save', copy, '--replace', '1');
  ask('examine', 'retry');
  const text = forma(root, ['read', 'retry']).stdout;
  assert.ok(text.includes('"refunds":9007199254740993'));
  assert.doesNotMatch(text, /#bigint/);
});

test('the Alloy reading distinguishes an omitted relation from a static loop index', (t) => {
  const { root } = sandbox(t);
  const printed = forma(root, ['read', 'policy']).stdout;
  assert.match(printed, /Unreported relations: History\.sees/);
  assert.match(printed, /4-bit integers/);
  assert.doesNotMatch(printed, /loops back/);
});

test('a retained Alloy instance needs its actual command, valid limits and a closed loop', (t) => {
  const { root, refuse } = sandbox(t);
  const path = join(root, '.forma/examinations/policy.json');
  const saved = JSON.parse(readFileSync(path));
  for (const change of [
    (r) => { r.command = 'Other: run {} for 2'; },
    (r) => { r.measures.steps = -1; },
    (r) => { r.loopBack = r.states.length; },
    (r) => { delete r.states; },
    (r) => { r.states[0].values['Pending$0'] = null; },
  ]) {
    const copy = structuredClone(saved);
    change(copy.revisions[0].runs[0].result.native);
    writeFileSync(path, sealed(copy).text);
    assert.match(refuse('read', 'policy'), /Alloy/);
  }
});

test('a temporal Alloy handoff reports actual bounds, empty relations and the closing state', { skip: !hasToolchain }, (t) => {
  const { root, ask, copy, manifest } = sandbox(t, true);
  mkdirSync(copy);
  const file = 'Choice.als';
  const q = {
    id: 'change', ask: 'Can a switch turn on?', engine: 'alloy', operation: 'run',
    file, target: 'Changes', scope: 'One switch', assumptions: [], limits: ['No broken switches.'],
  };
  writeFileSync(manifest, JSON.stringify({ name: 'switch', question: 'A change of state.', questions: [q] }));
  writeFileSync(join(copy, file), [
    'module Choice',
    'sig Switch { var on: set Switch }',
    'fact { no on }',
    'Changes: run { eventually some on } for 2 but exactly 1 Switch, 5 Int, 1..4 steps',
  ].join('\n'));
  ask('save', copy);
  const [{ result }] = ask('examine', 'switch').questions;
  const text = forma(root, ['handoff', 'switch']).stdout;
  assert.match(text, /overall scope 2/);
  assert.match(text, /exactly 1 Switch, 5-bit integers, minimum 1 step, maximum 4 steps/);
  assert.ok(text.includes('loops back to State ' + result.native.loopBack));
  assert.ok(text.includes('"on":[]'));
  assert.doesNotMatch(text, /Unreported relations/);
});
