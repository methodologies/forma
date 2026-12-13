// Intent setup, Check readings and the basis saved with a question (checks.md §project, §reading, §intent).
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { readProject, start } from '@methodologies/intent';
import { readIntent, snapshot, intentContext } from '../src/checks/intent.mjs';
import { forma } from './helpers/forma.mjs';

function folder(t) {
  const root = mkdtempSync(join(tmpdir(), 'forma-intent-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function write(root, file, text) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
}

function ask(root, ...args) {
  const result = forma(root, [...args, '--json']);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.json;
}

const owner = 'behavior:payments';
const check = `${owner}:charge-once`;
const policy = 'assurance:retention';
const source = 'intent/behavior/payments.md';
const policyFile = 'intent/assurance/retention.md';
const block = `### Check charge-once

**Claim.** Retrying a payment
charges the customer once.
**Holds when.** There is one charge in the ledger.
**Fails when.** Two charges appear.
**Evidence.** Compare the ledger with the two requests.
**Limits.** The requests have the same key.
**Applied by.** judgment
`;
const payments = `---
{"id":"behavior:payments"}
---
# Taking payments

Each payment has a key.

### Check key

**Claim.** Every request has a key.
**Fails when.** A request has no key.
**Applied by.** none yet

## Retry

Keep the same key on a retry.

${block}
## Ledger

Record the amount once.
`;
const retention = `---
{"id":"assurance:retention"}
---
# Retention

Keep receipts for one year.
`;

function existing(t) {
  const root = folder(t);
  assert.equal(start({ cwd: root }).outcome, 'answer');
  write(root, source, payments);
  write(root, policyFile, retention);
  return root;
}

function tie(root, names) {
  write(root, 'tests/payments.js', 'test("retry twice")\ntest("lost reply")\n');
  write(root, 'intent/description/tests/payments.js.md', `---
{"id":"description:payment-tests"}
---
# Payment tests

Exercise retries.

## Relations

${names.map((name) => `- applies ${check}, "${name}"`).join('\n')}
`);
}

test('Intent is optional and discovery never starts it', (t) => {
  const root = folder(t);
  assert.throws(() => readIntent(root), /forma intent start/);
  assert.deepEqual(intentContext(root), { status: 'absent', problem: null, checks: [] });
  assert.deepEqual(readdirSync(root), []);
  mkdirSync(join(root, 'source files'));
  assert.equal(start({ cwd: root, codeRoot: ['source files'] }).outcome, 'answer');
  assert.deepEqual(readProject(root, { index: false }).project.code, ['source files']);
  assert.deepEqual(intentContext(root), { status: 'available', problem: null, checks: [] });
});

test('checks.md §intent: explicit code roots keep unrelated design files out of the Intent scan', (t) => {
  for (const scoped of [false, true]) {
    const root = folder(t);
    mkdirSync(join(root, 'src'));
    const args = scoped ? ['--code-root', 'src'] : [];
    const opened = forma(root, ['intent', 'start', ...args]);
    assert.equal(opened.status, 0, opened.stderr || opened.stdout);
    write(root, source, payments);
    const code = readProject(root, { index: false }).project.code;
    assert.deepEqual(code, scoped ? ['src'] : ['.']);
    write(root, 'design/brief/payment.md', `The product expects ${check}.\n`);
    const context = intentContext(root);
    assert.equal(context.status, scoped ? 'available' : 'unavailable');
    if (!scoped) assert.match(context.problem, /CODE_NAMES_ID/);
    write(root, 'src/payment.js', `// ${check}\n`);
    assert.match(intentContext(root).problem, /CODE_NAMES_ID/);
  }
});

test('reading and reusing Intent leave the project alone, even without an index', (t) => {
  const root = existing(t);
  const index = join(root, 'intent/.index');
  rmSync(index, { recursive: true, force: true });
  const files = () => readdirSync(root, { recursive: true, withFileTypes: true })
    .map((entry) => [entry.parentPath, entry.name, entry.isFile() && readFileSync(join(entry.parentPath, entry.name))]);
  const before = files();
  const intent = readIntent(root);
  assert.deepEqual(intentContext(root).checks, intent.checks);
  assert.deepEqual(files(), before);
  assert.deepEqual(JSON.parse(JSON.stringify(intent)), intent);
  assert.ok(!JSON.stringify(intent).includes(root));
  assert.deepEqual(intent.checks.map((c) => c.id), [check, `${owner}:key`]);
  const [retry, key] = intent.checks;
  assert.equal(key.section, '');
  assert.equal(key.method, 'none yet');
  assert.equal(retry.claim, 'Retrying a payment charges the customer once.');
  assert.equal(retry.file, source);
  assert.equal(retry.record, owner);
  assert.equal(retry.section, 'Retry');
  assert.equal(retry.holdsWhen, 'There is one charge in the ledger.');
  assert.equal(retry.failsWhen, 'Two charges appear.');
  assert.equal(retry.evidence, 'Compare the ledger with the two requests.');
  assert.equal(retry.limits, 'The requests have the same key.');
  assert.equal(retry.hash, readProject(root, { index: false }).checks.get(check).hash);
});

test('a nested folder can hold an examination without using the enclosing Intent project', (t) => {
  const root = existing(t);
  const child = join(root, 'nested/folder');
  mkdirSync(child, { recursive: true });
  assert.throws(() => readIntent(child), /--project/);
  const nested = intentContext(child);
  assert.equal(nested.status, 'unavailable');
  assert.match(nested.problem, /inside an Intent project.*--project/);
  assert.deepEqual(nested.checks, []);
  const listing = forma(child, ['checks']);
  assert.equal(listing.status, 0);
  assert.ok(listing.stdout.includes(nested.problem));
  assert.doesNotMatch(listing.stdout, /forma intent start/);
  assert.deepEqual(readdirSync(child), []);
  ask(child, 'init', 'retry', 'Can a retry charge twice?');
  assert.equal(ask(child, 'read', 'retry').examinations[0].name, 'retry');
  assert.equal(start({ cwd: child }).outcome, 'answer');
  assert.throws(() => readIntent(child), /--project/);
  assert.deepEqual(intentContext(child), nested);
});

test('link and read keep --relies in author order', (t) => {
  const root = existing(t);
  tie(root, ['retry twice']);
  const relies = ['description:payment-tests', policy];
  const because = 'The first record names the retry test. The second sets the retention period.';
  ask(root, 'init', 'retry', 'Can a retry charge twice?');
  const linked = ask(root, 'link', 'retry', check, '--because', because, '--relies', relies.join(','));
  assert.deepEqual(linked.relies, relies);
  const [saved] = ask(root, 'read', 'retry').examinations[0].links;
  assert.equal(saved.status, 'current');
  assert.equal(saved.because, because);
  assert.deepEqual(saved.relies, relies);
});

test('checks and handoff explain why Intent is unavailable and still select saved links', (t) => {
  const root = existing(t);
  const unlinked = `${owner}:key`;
  ask(root, 'init', 'retry', 'Can a retry charge twice?');
  ask(root, 'link', 'retry', check, '--because', 'A retry can repeat the charge.');
  assert.equal(ask(root, 'checks', unlinked).intent.checks[0].id, unlinked);
  renameSync(join(root, 'intent/intent.json'), join(root, 'aside.json'));
  const { problem } = intentContext(root);
  assert.match(problem, /intent\/intent\.json/);
  for (const command of ['checks', 'handoff']) {
    const refused = forma(root, [command, unlinked, '--json']);
    assert.equal(refused.status, 1);
    const { says } = refused.json.refused[0];
    assert.ok(says.includes(unlinked));
    assert.ok(says.includes(problem), says);
    assert.doesNotMatch(says, /No live or linked Check/);
    const [saved] = ask(root, command, check).examinations[0].links;
    assert.equal(saved.check, check);
    assert.equal(saved.status, 'unavailable');
  }
  ask(root, 'unlink', 'retry', check);
  assert.deepEqual(ask(root, 'read', 'retry').examinations[0].links, []);
});

test('a partial project, bad project file or bad record is refused without repair', (t) => {
  const root = folder(t);
  mkdirSync(join(root, 'intent'));
  assert.throws(() => readIntent(root), /intent\/intent.json/);
  assert.deepEqual(readdirSync(join(root, 'intent')), []);
  write(root, 'intent/intent.json', '{');
  assert.throws(() => readIntent(root), /PROJECT_JSON[\s\S]*forma intent validate/);
  assert.equal(readFileSync(join(root, 'intent/intent.json'), 'utf8'), '{');

  const bad = existing(t);
  write(bad, source, payments.replace('**Applied by.** judgment', '**Applied by.** model'));
  assert.throws(() => readIntent(bad), /payments.md:\d+.*CHECK_APPLIED_BY[\s\S]*forma intent validate/);
  write(bad, source, payments);
  tie(bad, ['absent test']);
  assert.throws(() => readIntent(bad), /APPLIES_TEST_MISSING/);
});

test('links cannot redirect the project, Intent folder, project file, records or a configured code root', (t) => {
  const target = existing(t);
  for (const file of ['', 'intent', 'intent/intent.json', source]) {
    const root = join(folder(t), 'project');
    mkdirSync(dirname(join(root, file)), { recursive: true });
    if (file === source) write(root, 'intent/intent.json', readFileSync(join(target, 'intent/intent.json')));
    symlinkSync(join(target, file), join(root, file));
    assert.throws(() => readIntent(root), /symbolic link|symlink/i);
  }
  const root = folder(t);
  symlinkSync(target, join(root, 'code'));
  assert.ok(!existsSync(join(root, 'intent')));
  write(root, 'intent/intent.json', JSON.stringify({ name: 'links', code: ['code/intent'], packs: [] }));
  assert.throws(() => readIntent(root), /symbolic link|symlink/i);

  tie(target, ['lost reply']);
  const outside = join(folder(t), 'outside');
  renameSync(join(target, 'tests'), outside);
  symlinkSync(outside, join(target, 'tests'));
  assert.throws(() => readIntent(target), /symbolic link|symlink/i);
});

test('a snapshot takes the active ties, declared and effective methods and only the named records', (t) => {
  const root = existing(t);
  tie(root, ['retry twice', 'lost reply', 'retry twice']);
  const project = readProject(root, { index: false });
  assert.ok(project.diagnostics.some((d) => d.code === 'APPLIES_KIND' && d.severity === 'warning'));
  const inactive = snapshot(readIntent(root), check, [policy]);
  assert.equal(inactive.effective, 'judgment');
  assert.deepEqual(inactive.tests, []);
  write(root, source, payments.replace('judgment', 'test'));
  const intent = readIntent(root);
  const tests = ['tests/payments.js "lost reply"', 'tests/payments.js "retry twice"'];
  assert.deepEqual(intent.checks[0].tests, tests);
  const saved = snapshot(intent, check, [policy]);
  assert.deepEqual(saved, {
    check: project.checks.get(check).hash, section: 'Retry', method: 'test', effective: 'test', tests,
    records: { [policy]: project.records.get(policy).meaningHash, [owner]: project.records.get(owner).meaningHash },
  });
  assert.deepEqual(Object.keys(saved.records), [policy, owner]);
  assert.deepEqual(JSON.parse(JSON.stringify(saved)), saved);
  assert.ok(!JSON.stringify(saved).includes(root));
  assert.deepEqual(saved, { ...inactive, method: 'test', effective: 'test', tests });
  tie(root, ['lost reply', 'retry twice']);
  assert.deepEqual(snapshot(readIntent(root), check, [policy]), saved);
  tie(root, ['lost reply']);
  assert.deepEqual(snapshot(readIntent(root), check, [policy]), { ...saved, tests: tests.slice(0, 1) });
  tie(root, []);
  assert.deepEqual(snapshot(readIntent(root), check, [policy]), { ...saved, tests: [] });
  assert.deepEqual(snapshot(intent, check, [policy]), saved);
});

test('moving between two sections with the same title calls for link review', (t) => {
  const root = existing(t);
  const repeated = payments.replace('## Ledger', '## Retry');
  write(root, source, repeated);
  ask(root, 'init', 'retry', 'Can a retry charge twice?');
  ask(root, 'link', 'retry', check, '--because', 'The model repeats the payment.');
  const before = snapshot(readIntent(root), check);
  assert.equal(before.section, 'Retry');
  assert.equal(before.sectionNumber, 1);
  assert.equal(readIntent(root).checks[0].section, 'Retry (section 1)');
  write(root, source, repeated.replace(block, '') + '\n' + block);
  assert.deepEqual(snapshot(readIntent(root), check), { ...before, sectionNumber: 2 });
  assert.equal(readIntent(root).checks[0].section, 'Retry (section 2)');
  const [link] = ask(root, 'checks', check).examinations[0].links;
  assert.deepEqual(link.review, ['Containing section changed.']);
});

test('Intent reads the configured code and leaves hidden Forma records alone', (t) => {
  const root = existing(t);
  write(root, '.forma/examinations/delivery.json', JSON.stringify({ check }));
  assert.equal(readIntent(root).checks.length, 2);
  write(root, 'payments.js', JSON.stringify({ check }));
  assert.throws(() => readIntent(root), /payments.js:1: error CODE_NAMES_ID/);
  write(root, 'intent/intent.json', JSON.stringify({ name: 'payments', code: ['missing'], packs: [] }));
  assert.equal(readIntent(root).checks.length, 2);
});

test('Check text, section, method and record meanings can each change independently', (t) => {
  const root = existing(t);
  const current = () => snapshot(readIntent(root), check, [policy]);
  const saved = current();
  // A different Check in the same record contributes neither this Check's text nor the owner's meaning.
  write(root, source, payments.replace('Every request has a key.', 'Every retry carries a key.'));
  assert.deepEqual(current(), saved);
  write(root, source, payments.replace('charges the customer once.', 'never charges twice.'));
  const changed = current();
  assert.notEqual(changed.check, saved.check);
  assert.deepEqual(changed, { ...saved, check: changed.check });
  write(root, source, payments.replace('judgment', 'test'));
  assert.deepEqual(current(), { ...saved, method: 'test', effective: 'test' });
  write(root, source, payments.replace(block, '') + '\n' + block);
  assert.deepEqual(current(), { ...saved, section: 'Ledger' });
  write(root, source, payments.replace('Each payment has a key.', 'Each payer selects a key.'));
  const edited = current();
  assert.notEqual(edited.records[owner], saved.records[owner]);
  assert.deepEqual(edited, { ...saved, records: { ...saved.records, [owner]: edited.records[owner] } });
  write(root, source, payments);
  write(root, policyFile, retention.replace('one year', 'two years'));
  const revised = current();
  assert.notEqual(revised.records[policy], saved.records[policy]);
  assert.deepEqual(revised, { ...saved, records: { ...saved.records, [policy]: revised.records[policy] } });
  renameSync(join(root, source), join(root, 'intent/behavior/renamed.md'));
  assert.deepEqual(current(), revised);
  assert.deepEqual(snapshot(readIntent(root), check), { ...saved, records: { [owner]: saved.records[owner] } });
});

test('a missing reading, Check or additional record never gives a partial snapshot', (t) => {
  const intent = readIntent(existing(t));
  assert.throws(() => snapshot(null, check), /Intent/);
  assert.throws(() => snapshot(intent), /Check/);
  assert.throws(() => snapshot(intent, 'behavior:payments:missing'), /behavior:payments:missing/);
  assert.throws(() => snapshot(intent, check, ['assurance:missing']), /assurance:missing/);
  for (const invalid of [null, policy, {}, [check], [undefined]]) {
    assert.throws(() => snapshot(intent, check, invalid), /record/i);
  }
});
