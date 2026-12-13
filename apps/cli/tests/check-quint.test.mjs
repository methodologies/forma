// A simulation can refute a claim. Even a full sample cannot establish it (checks.md §tools).
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runQuint, validateQuint } from '../src/checks/quint.mjs';

const file = 'refunds.qnt';
const source = readFileSync(new URL('./fixtures/quint/refunds.qnt', import.meta.url), 'utf8');
const lottery = readFileSync(new URL('./fixtures/quint/lottery.qnt', import.meta.url), 'utf8');
const files = { [file]: source, 'lottery.qnt': lottery, 'other.als': 'sig Other {}' };
const q = {
  id: 'refund', ask: 'Can a retry pay twice?', engine: 'quint', operation: 'simulate', file,
  target: 'atMostOnce', scope: 'One order', assumptions: ['The same order is retried.'], limits: ['No partial refunds.'],
};

function sandbox(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'forma-quint-test-')));
  const root = join(dir, 'project');
  const temp = join(dir, 'temporary files');
  mkdirSync(root);
  mkdirSync(temp);
  // On Unix os.tmpdir() reads the native environment, even when process.env is mocked.
  const saved = process.env.TMPDIR;
  process.env.TMPDIR = temp;
  t.mock.property(process, 'env', { ...process.env });
  t.after(() => {
    t.mock.restoreAll();
    if (saved === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = saved;
    try { assert.deepEqual(readdirSync(temp), []); }
    finally { rmSync(dir, { recursive: true, force: true }); }
  });
  return { dir, root };
}

test('saving reads one question in a mixed packet without a tool or extra arguments', (t) => {
  t.mock.property(process, 'env', {});
  validateQuint(q, files);
  validateQuint({ ...q, target: 'nonnegative', assumptions: [] }, files);
  for (const change of [
    { engine: 'tlc' }, { operation: 'verify' }, { config: 'x' }, { args: ['--backend', 'rust'] }, { id: '-opt' },
    { ask: '' }, { scope: ' ' }, { assumptions: [1] }, { limits: [] }, { limits: [''] }, { file: 'missing.qnt' },
    { target: 'missing' }, { target: 'init' }, { target: 'true' }, { target: 'atMostOnce; exit' },
    { target: 'atMostOnce and nonnegative' }, { target: '--help' }, { target: 'atMostOnce\n' }, { target: '.*' },
  ]) assert.throws(() => validateQuint({ ...q, ...change }, files), Error, JSON.stringify(change));
  for (const name of ['../refunds.qnt', '/refunds.qnt', 'dir\\refunds.qnt', '-x.qnt', 'x.qnt\n', 'refunds.txt']) {
    assert.throws(() => validateQuint({ ...q, file: name }, { [name]: source }), /\.qnt file/);
  }
  for (const content of [null, Buffer.from(source), ' ', source + '\0', source + '\ud800', source + ' '.repeat(1024 * 1024)]) {
    assert.throws(() => validateQuint(q, { [file]: content }), /\.qnt file/);
  }
  assert.throws(() => validateQuint(q, Object.create(files)), /\.qnt file/);
});

test('a standalone module supplies the named actions and property outside comments and strings', () => {
  const check = (input) => validateQuint(q, { [file]: input });
  check('// import Payment.* from "other"\n' + source.replace('action init', 'action /* step */ init: bool')
    .replace('var paid', 'val message = "module z { import x.* }"\r\n var paid'));
  for (const bad of [
    source.replace('module refunds', 'module other'), source + '\nmodule other {}',
    source.replace('var paid', 'import Other.* from "../other"\nvar paid'),
    source.replace('var paid', 'from /* elsewhere */ "../other"\nvar paid'),
    source.replace('var paid', 'import/* note */Other.*\nvar paid'),
    source.replace('action init', '// action init'), source.replace('action step', 'val step'),
    source.replace('invariant atMostOnce: bool', 'val atMostOnce: int'),
    source.replace('invariant atMostOnce: bool = paid <= 1', 'val nested = { val atMostOnce = true atMostOnce }'),
    source.replace('invariant atMostOnce: bool', 'val msg = "invariant atMostOnce: bool = true"\nval missing'),
    source.replace('invariant atMostOnce', '/* invariant atMostOnce: bool = false */ invariant other'),
    source.replace('invariant atMostOnce', 'val atMostOnce = true\ninvariant atMostOnce'),
    source + ' /*', source + ' "',
  ]) assert.throws(() => check(bad), Error, bad);
});

test('only the explicit executable outside the project can start, including through links', async (t) => {
  const { dir, root } = sandbox(t);
  const local = join(root, 'quint');
  const link = join(dir, 'points into project');
  const alias = join(dir, 'project alias');
  const pointsOut = join(root, 'points out');
  const plain = join(dir, 'not executable');
  writeFileSync(local, '#!/bin/sh\nexit 77\n', { mode: 0o700 });
  writeFileSync(plain, '', { mode: 0o600 });
  symlinkSync(local, link);
  symlinkSync(root, alias);
  symlinkSync(process.execPath, pointsOut);
  delete process.env.FORMA_QUINT;
  process.env.PATH = root;
  await assert.rejects(runQuint(q, files, root), /FORMA_QUINT/);
  for (const path of ['quint', './quint', local, link, pointsOut, join(alias, 'points out'), dir, plain, join(dir, 'missing')]) {
    process.env.FORMA_QUINT = path;
    await assert.rejects(runQuint(q, files, root), /absolute path.*outside the project/);
  }
  process.env.FORMA_QUINT = process.execPath;
  await assert.rejects(runQuint(q, files, root), /0\.35\.0/);
  await assert.rejects(runQuint(q, files, '.'), /absolute project root/);
  await assert.rejects(runQuint({ ...q, operation: 'check' }, files, root), /quint simulate/);
});

// A protocol double lets the tests break one field at a time, including when Quint is absent.
const variable = { id: 1, kind: 'var', name: 'paid' };
const init = { id: 2, kind: 'def', qualifier: 'action', name: 'init', expr: { kind: 'app' } };
const step = { ...init, id: 3, name: 'step' };
const invariant = { ...init, id: 4, qualifier: 'invariant', name: 'atMostOnce' };
const other = { ...invariant, id: 5, qualifier: 'val', name: 'nonnegative' };
const bool = { type: { kind: 'bool' } };
const typed = {
  stage: 'typechecking', errors: [], warnings: [],
  modules: [{ id: 6, name: 'refunds', declarations: [variable, init, step, invariant, other] }],
  types: { 1: { type: { kind: 'int' } }, 2: bool, 3: bool, 4: bool, 5: bool }, effects: {},
  table: { 2: init, 3: step, 4: invariant, 5: other },
};
const state = (n) => ({
  id: 0, kind: 'app', opcode: 'Rec', args: [{ id: 0, kind: 'str', value: 'paid' }, { id: 0, kind: 'int', value: n }],
});
const violation = {
  ...typed, stage: 'running', status: 'violation', seed: 1, message: 'Invariant violated',
  table: { ...typed.table, 7: invariant, 8: init, 9: step, 10: invariant }, trace: [state(0), state(1), state(2)],
};

function protocol(t) {
  const { dir, root } = sandbox(t);
  process.env.FORMA_QUINT = join(dir, 'trusted quint.cjs');
  process.env.NODE_OPTIONS = '--require=/missing';
  writeFileSync(process.env.FORMA_QUINT, `#!/usr/bin/env node
    const fs = require('node:fs');
    const assert = require('node:assert/strict');
    const args = process.argv.slice(2);
    const cwd = process.cwd();
    assert.equal(process.env.HOME, cwd);
    assert.equal(process.env.TMPDIR, cwd);
    assert.equal(process.env.NODE_OPTIONS, undefined);
    if (args[0] === '--version') { console.log('0.35.0'); process.exit(0); }
    const { typecheck, report, code } = JSON.parse(fs.readFileSync(__dirname + '/reply.json'));
    assert.deepEqual(fs.readdirSync('.').filter((f) => f.endsWith('.qnt') || f.endsWith('.als')), ['refunds.qnt']);
    assert.equal(fs.readFileSync('refunds.qnt', 'utf8'), ${JSON.stringify(source)});
    if (args[0] === 'typecheck') {
      assert.deepEqual(args, ['typecheck', 'refunds.qnt', '--out', 'types.json']);
      fs.writeFileSync('types.json', JSON.stringify(typecheck));
    } else {
      assert.deepEqual(args, [
        'run', 'refunds.qnt', '--main', 'refunds', '--backend', 'typescript', '--init', 'init', '--step', 'step',
        '--invariants', 'atMostOnce', '--seed', '1', '--max-samples', '100', '--max-steps', '20', '--n-traces', '1',
        '--out', 'run.json',
      ]);
      if (report !== undefined) fs.writeFileSync('run.json', typeof report === 'string' ? report : JSON.stringify(report));
      process.exitCode = code;
    }
  `, { mode: 0o700 });
  return (report, code = 1, typecheck = typed) => {
    writeFileSync(join(dir, 'reply.json'), JSON.stringify({ report, code, typecheck }));
    return runQuint(q, files, root);
  };
}

test('a report must agree with the typecheck, the selected invariant, the exit and the trace', async (t) => {
  const run = protocol(t);
  const result = await run(violation);
  assert.equal(result.outcome, 'counterexample');
  assert.deepEqual(result.native.report, violation);
  assert.deepEqual(result.steps.map((s) => s.values.paid), [0, 1, 2]);
  const ok = { ...violation, status: 'ok', message: undefined, trace: [state(0)] };
  assert.equal((await run(ok, 0)).outcome, 'inconclusive');
  await assert.rejects(run(ok, 1), /consistent/);
  await assert.rejects(run(violation, 0), /consistent/);
  await assert.rejects(run(violation, 2), /could not finish/);
  await assert.rejects(run(violation, 1, { ...typed, types: { ...typed.types, 4: typed.types[1] } }), /Boolean invariant/);
  for (const bad of [
    undefined, 'not JSON', '[]', { ...violation, stage: 'typechecking' }, { ...violation, status: 'error' },
    { ...violation, errors: [{ explanation: 'runtime error' }] }, { ...violation, message: undefined },
    { ...violation, modules: [{ ...typed.modules[0], name: 'other' }] }, { ...violation, seed: null },
    { ...violation, violated: ['nonnegative'] }, { ...violation, table: { ...violation.table, 4: other } },
    { ...violation, table: { ...violation.table, 7: other, 10: other } }, { ...violation, table: typed.table },
    { ...violation, trace: [] }, { ...violation, trace: Array(22).fill(state(1)) },
    { ...violation, trace: [state('2')] }, { ...violation, trace: [{ ...state(2), args: [] }] },
    { ...violation, trace: [{ ...state(2), args: [state(2).args[0], { kind: 'bool', value: true, id: 0 }] }] },
    { ...violation, trace: [{ ...state(2), args: [...state(1).args, ...state(2).args] }] },
  ]) await assert.rejects(run(bad), /Quint/);
});

const native = { skip: !process.env.FORMA_QUINT && 'Set FORMA_QUINT to run Quint 0.35.0.' };

test('Quint retains a violation and a clean sample of the same module, each for its own invariant', native, async (t) => {
  const { root } = sandbox(t);
  writeFileSync(join(root, file), source.replace('paid <= 1', 'true'));
  const result = await runQuint(q, files, root);
  assert.equal(result.version, '0.35.0');
  assert.equal(result.outcome, 'counterexample');
  assert.match(result.detail, /atMostOnce/);
  assert.equal(result.native.report.status, 'violation');
  assert.equal(result.native.report.message, 'Invariant violated');
  assert.deepEqual(result.steps, [
    { label: 'init', values: { paid: 0 } }, { label: 'step', values: { paid: 1 } }, { label: 'step', values: { paid: 2 } },
  ]);
  assert.deepEqual(result.native.report.trace, [state(0), state(1), state(2)]);
  const clean = await runQuint({ ...q, target: 'nonnegative' }, files, root);
  assert.equal(clean.outcome, 'inconclusive');
  assert.equal(clean.native.report.status, 'ok');
  assert.match(clean.detail, /nonnegative.*sample/);
  assert.equal(clean.steps.length, 21);
  assert.equal(clean.steps.at(-1).values.paid, 20);
  for (const answer of [result, clean]) {
    assert.deepEqual(JSON.parse(JSON.stringify(answer)), answer);
    assert.ok(!JSON.stringify(answer).includes(root));
    assert.equal(answer.native.backend, 'typescript');
    assert.equal(answer.native.seed, 1);
    assert.equal(answer.native.maxSamples, 100);
    assert.equal(answer.native.maxSteps, 20);
  }
});

test('a later sampled trace preserves its own seed and the exact digits of large integers', native, async (t) => {
  const { root } = sandbox(t);
  const question = { ...q, file: 'lottery.qnt', target: 'unclaimed' };
  const answer = await runQuint(question, files, root);
  assert.equal(answer.outcome, 'counterexample');
  assert.equal(answer.native.seed, 1);
  assert.equal(answer.native.report.seed, 17);
  assert.deepEqual(answer.steps, [
    { label: 'init', values: { ticket: 2, prizes: { '#set': [0, { '#bigint': '9007199254740993' }] } } },
  ]);
  assert.deepEqual(await runQuint(question, files, root), answer);
});

test('Quint resolves type aliases, observations and structured state without changing the selected property', native, async (t) => {
  const { root } = sandbox(t);
  const model = `module refunds {
    type Truth = bool
    type Result = Unpaid | Paid(int)
    var ledger: int -> int
    var receipt: Result
    var entry: { id: int, flags: List[bool], note: str }
    action init: Truth = all {
      ledger' = Map(1 -> 23),
      receipt' = Unpaid,
      entry' = { id: 0, flags: [true, false], note: "import // foo" }
    }
    action step = all { ledger' = ledger, receipt' = Paid(23), entry' = entry.with("id", entry.id + 1) }
    observation sawPayment = entry.id > 0
    invariant atMostOnce: Truth = entry.id < 1
  }`;
  const result = await runQuint(q, { [file]: model }, root);
  assert.equal(result.outcome, 'counterexample');
  assert.deepEqual(result.steps[0].values.receipt, { tag: 'Unpaid', value: { '#tup': [] } });
  assert.deepEqual(result.steps[1].values, {
    ledger: { '#map': [[1, 23]] }, receipt: { tag: 'Paid', value: 23 },
    entry: { id: 1, flags: [true, false], note: 'import // foo' },
  });
});

test('a record field called from is part of the simulated state', native, async (t) => {
  const { root } = sandbox(t);
  const model = [
    'module refunds {',
    '  var transfer: { from: int, to: int }',
    "  action init = transfer' = { from: 0, to: 1 }",
    "  action step = transfer' = { from: 2, to: 3 }",
    '  invariant atMostOnce = transfer.from == 0',
    '}',
  ].join('\n');
  const result = await runQuint(q, { [file]: model }, root);
  assert.equal(result.outcome, 'counterexample');
  assert.deepEqual(result.steps.map((s) => s.values.transfer), [{ from: 0, to: 1 }, { from: 2, to: 3 }]);
});

test('an empty sample is inconclusive and invalid models cannot supply an answer', native, async (t) => {
  const { root } = sandbox(t);
  const run = (model) => runQuint(q, { [file]: model }, root);
  const empty = await run(source.replace("paid' = 0", "all { false, paid' = 0 }"));
  assert.equal(empty.outcome, 'inconclusive');
  assert.match(empty.detail, /no initial state/);
  assert.deepEqual(empty.steps, []);
  await assert.rejects(run(source.replace('invariant atMostOnce: bool = paid <= 1', 'val atMostOnce = paid')), /Boolean invariant/);
  await assert.rejects(run(source.replace('paid <= 1', 'paid <= true')), /Quint.*QNT/);
  await assert.rejects(run(source.replace('paid <= 1', '10 / paid <= 1')), /Quint.*QNT/);
  await assert.rejects(run(source.replace("paid' = 0", 'true').replace('paid <= 1', 'false')), /malformed state trace/);
});
