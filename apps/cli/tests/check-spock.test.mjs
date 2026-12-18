import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { readSpock, spockPaths, spockRunViolation } from '../../../library/src/checks/report.mjs';
import { inspect, runSpock as run } from '../../../library/src/checks/spock.mjs';

function runSpock(experiment, sources, root) {
  const models = Object.entries(sources).map(([file, source]) => ({ file, source }));
  return run(root, root, { experiment, models });
}

const file = 'refunds.spock';
const source = readFileSync(new URL('./fixtures/spock/refunds.spock', import.meta.url), 'utf8');
const files = { [file]: source };
const experiment = {
  id: 'refund', statement: 'A retry refunds the order at most once.', operation: 'check',
  file, target: 'once', scope: 'One order', assumptions: [], limits: ['No partial refunds.'],
};
const prove = { ...experiment, operation: 'prove' };
const large = '9007199254740993';

function assertReread(q, { native, outcome, detail, steps }) {
  assert.deepEqual(readSpock(q, JSON.parse(JSON.stringify(native))), { outcome, detail, steps });
}

function sandbox(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'forma-spock-test-')));
  const root = join(dir, 'project');
  const work = join(dir, 'temporary folder');
  mkdirSync(root);
  mkdirSync(work);
  // os.tmpdir() consults the native environment. Put the actual child work under the directory we inspect.
  const saved = process.env.TMPDIR;
  process.env.TMPDIR = work;
  t.mock.property(process, 'env', { ...process.env });
  t.after(() => {
    t.mock.restoreAll();
    if (saved === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = saved;
    try { assert.deepEqual(readdirSync(work), []); }
    finally { rmSync(dir, { recursive: true, force: true }); }
  });
  return { dir, root };
}

test('evidence.md · needs explicit executables outside the project, even through links', async (t) => {
  const { dir, root } = sandbox(t);
  const local = join(root, 'spock');
  const alias = join(dir, 'link');
  writeFileSync(local, '#!/bin/sh\nexit 77\n', { mode: 0o700 });
  symlinkSync(local, alias);
  process.env.PATH = root;
  delete process.env.FORMA_SPOCK;
  await assert.rejects(runSpock(experiment, files, root), /FORMA_SPOCK/);
  for (const path of ['./spock', local, alias, dir, join(dir, 'missing')]) {
    process.env.FORMA_SPOCK = path;
    await assert.rejects(runSpock(experiment, files, root), /FORMA_SPOCK/);
  }
  process.env.FORMA_SPOCK = process.execPath;
  delete process.env.FORMA_Z3;
  await assert.rejects(runSpock(prove, files, root), /FORMA_Z3/);
  process.env.FORMA_Z3 = alias;
  await assert.rejects(runSpock(prove, files, root), /FORMA_Z3/);
  await assert.rejects(runSpock(experiment, files, root), /0\.18\.0/);
  const linked = join(root, 'link-to-tool');
  symlinkSync(process.execPath, linked);
  process.env.FORMA_SPOCK = linked;
  await assert.rejects(runSpock(experiment, files, root), /outside the project/);
});

// A temporary protocol double exercises reports a real tool need never produce. It also checks the
// command boundary. The tests below run the fixture against the selected native executables.
const model = `Program {
    files: [
        "refunds.spock",
    ],
    fns: [
        Function {
            name: "State::at_most_once",
        },
    ],
    actions: [
        Action {
            name: "State::refund",
        },
    ],
    model: Model {
        name: "once",
        inductive: [],
        step_properties: [],
        properties: [],
        fairness: [],
        invariants: [
            FnId(
                0,
            ),
        ],
        deadlock: false,
    },
}
`;
const ok = {
  version: 1, spec: file, model: 'once', outcome: { kind: 'ok' }, distinct: 2, generated: 2, depth: 2, seconds: 0.001,
  unchecked: [], trace: [], expected: 'ok', expectation_matched: true, passed: true,
};
const proved = {
  version: 1, spec: file, model: 'once', outcome: { kind: 'proved' }, obligations: 2, proved: 2, failed: 0, unknown: 0,
  seconds: 0.02, unchecked: [], expected: 'ok', expectation_matched: true, passed: true,
};
const path = [
  { action: null, args: [], state: { refunds: 0 } },
  { action: 'State::refund', args: [1], state: { refunds: 1 } },
];

function protocol(t) {
  const { dir, root } = sandbox(t);
  process.env.FORMA_SPOCK = join(dir, 'my trusted spock.cjs');
  process.env.FORMA_Z3 = join(dir, 'chosen solver');
  process.env.SPOCK_CACHE_DIR = root;
  writeFileSync(process.env.FORMA_Z3, '#!/bin/sh\necho "Z3 version 5.5.0 - 64 bit"\n', { mode: 0o700 });
  writeFileSync(process.env.FORMA_SPOCK, `#!/usr/bin/env node
    const fs = require('node:fs');
    const assert = require('node:assert/strict');
    const args = process.argv.slice(2);
    const { output, code, ir, operation } = JSON.parse(fs.readFileSync(__dirname + '/reply.json'));
    const work = process.cwd();
    assert.equal(process.env.PATH, work + '/bin');
    assert.equal(process.env.HOME, work);
    assert.equal(process.env.TMPDIR, work);
    assert.equal(process.env.SPOCK_CACHE_DIR, undefined);
    assert.equal(fs.realpathSync('bin/node'), fs.realpathSync(process.execPath));
    if (args[0] === '--version') { console.log('spock 0.18.0'); process.exit(0); }
    assert.deepEqual(fs.readdirSync('.').sort(), ['bin', 'refunds.spock']);
    assert.equal(fs.readFileSync('refunds.spock', 'utf8'), ${JSON.stringify(source)});
    const selected = ['--model', 'once', '--root', '.', '--workers', '1', '--no-cache', '--', 'refunds.spock'];
    const proof = operation === 'prove';
    if (proof) assert.equal(fs.realpathSync('bin/z3'), __dirname + '/chosen solver');
    else assert.deepEqual(fs.readdirSync('bin'), ['node']);
    if (args[0] === 'x') {
      assert.deepEqual(args, ['x', 'ir', ...(proof ? ['--symbolic'] : []), ...selected]);
      process.stdout.write(ir);
    } else {
      const flags = proof ? ['--solver', 'z3', '--timeout', '10'] : ['--no-config', '--exact', '--max-distinct', '1000000'];
      assert.deepEqual(args, [operation, '--local', '--json', '--ignore-expect', ...flags, ...selected]);
      process.stdout.write(output);
      process.exitCode = code;
    }
  `, { mode: 0o700 });
  return (report, q = experiment, code = 0, ir = model) => {
    const output = typeof report === 'string' ? report : JSON.stringify(report);
    writeFileSync(join(dir, 'reply.json'), JSON.stringify({ output, code, ir, operation: q.operation }));
    return runSpock(q, files, root);
  };
}

test('evidence.md · reads the actual fact despite the exit, expectation or suite grade', async (t) => {
  const run = protocol(t);
  const counterexample = { ...ok, outcome: { kind: 'invariant', name: 'State::at_most_once' }, trace: path };
  const answer = await run(counterexample);
  assert.deepEqual(answer.native, counterexample);
  assert.equal(answer.outcome, 'counterexample');
  assert.deepEqual(answer.steps, [{ label: 'Initial state', values: { refunds: 0 } }, { label: 'State::refund(1)', values: { refunds: 1 } }]);
  const witness = { ...ok, witnesses: [{ name: 'State::can_refund', kind: 'reachability', trace: path }] };
  assert.equal((await run(witness)).outcome, 'witness');
  assert.equal(spockRunViolation(witness), undefined);
  assert.equal((await run({ ...ok, distinct: 0, depth: 0, generated: 0 })).outcome, 'inconclusive');
  assert.equal((await run({ ...ok, unchecked: ['State::eventually'] })).outcome, 'inconclusive');
  for (const trace_kind of ['branching_prefix', 'probability_initial']) {
    const trace = trace_kind === 'probability_initial' ? [path[0]] : path;
    const partial = await run({ ...ok, outcome: { kind: 'property', name: 'State::can_refund' }, trace, trace_kind }, experiment, 13);
    assert.equal(partial.outcome, 'inconclusive');
    assert.equal(spockRunViolation(partial.native), undefined);
    assert.match(partial.detail, /alone cannot show a violating run/);
  }
  const loop = { ...ok, outcome: { kind: 'property', name: 'State::eventually' }, trace: path,
    back_to: 0, back_step: { action: 'State::cancel', args: [] } };
  const temporal = await run(loop, experiment, 13);
  assert.equal(temporal.outcome, 'counterexample');
  assert.equal(spockRunViolation(temporal.native), 'property State::eventually');
  assert.match(temporal.detail, /State::cancel returns to state 1/);
  await assert.rejects(run({ ...loop, back_to: 2 }), /mismatched loop/);
  const assumption = { ...ok, outcome: { kind: 'assumption', name: 'one_order' }, generated: 0, distinct: 0, depth: 0 };
  assert.equal((await run(assumption, experiment, 10)).outcome, 'inconclusive');
  assert.equal(spockRunViolation(assumption), undefined);
});

test('Spock identifies a step property violation or a deadlock while another requirement remains unchecked', () => {
  for (const [outcome, finding] of [
    [{ kind: 'step_property', name: 'State::only_once' }, 'step property State::only_once'],
    [{ kind: 'deadlock' }, 'deadlock'],
  ]) {
    const report = { ...ok, outcome, trace: path, unchecked: ['State::can_refund'] };
    assert.equal(readSpock(experiment, report).outcome, 'inconclusive');
    assert.equal(spockRunViolation(report), finding);
  }
});

test('Spock retains exact integers in nested states and action arguments on rereading', async (t) => {
  const run = protocol(t);
  const negative = '-' + large;
  const trace = [path[0], { ...path[1], args: [JSON.rawJSON(negative)], state: {
    refunds: [Number.MAX_SAFE_INTEGER, { amount: JSON.rawJSON(large) }],
  } }];
  const result = await run({ ...ok, outcome: { kind: 'invariant', name: 'State::at_most_once' }, trace }, experiment, 12);
  assert.deepEqual(result.native.trace[1].args, [{ '#bigint': negative }]);
  assert.deepEqual(result.steps[1].values.refunds, [Number.MAX_SAFE_INTEGER, { amount: { '#bigint': large } }]);
  assert.equal(result.steps[1].label, `State::refund(${negative})`);
  assertReread(experiment, result);
  const step = result.native.trace[1];
  step.args = [Number.MAX_SAFE_INTEGER + 1];
  assert.throws(() => readSpock(experiment, result.native), /action/);
  step.args = [];
  step.state.refunds[1].amount = { '#bigint': '9e19' };
  assert.throws(() => readSpock(experiment, result.native), /trace step/);
});

test('Spock keeps alternative witnesses separate from one another and from a branching prefix', async (t) => {
  const run = protocol(t);
  const witnesses = [
    { name: 'State::empty', kind: 'reachability', trace: path.slice(0, 1) },
    { name: 'State::paid', kind: 'reachability', trace: path },
  ];
  const reached = await run({ ...ok, witnesses });
  assert.equal(reached.outcome, 'witness');
  assert.equal(reached.steps.length, 1);
  assert.match(reached.detail, /State::empty.*State::paid/);
  assert.deepEqual(spockPaths(reached.native).map((p) => p.steps.length), [1, 2]);
  const mixed = await run({ ...ok, outcome: { kind: 'property', name: 'State::settled' },
    trace_kind: 'branching_prefix', trace: path, witnesses }, experiment, 13);
  assert.equal(mixed.outcome, 'inconclusive');
  assert.match(mixed.detail, /branching_prefix.*State::empty.*State::paid/);
  assert.deepEqual(spockPaths(mixed.native).map((p) => p.label), [
    'Trace', 'Witness · State::empty · reachability', 'Witness · State::paid · reachability',
  ]);
});

test('evidence.md · refuses malformed, ambiguous, misdirected and wrong-stage answers', async (t) => {
  const run = protocol(t);
  for (const bad of [
    '', 'no JSON', JSON.stringify(ok) + '\n' + JSON.stringify(ok), { ...ok, spec: 'other.spock' }, { ...ok, version: 2 },
    JSON.stringify(ok).replace('"once"', '"retry","model":"once"'), { ...ok, model: 'retry' },
    { ...ok, outcome: { kind: 'success' } }, { ...ok, unchecked: undefined }, { ...ok, failures: [] },
    { ...ok, mode: 'symbolic' }, { ...ok, trace: path }, { ...ok, outcome: { kind: 'invariant', name: 'broken' } },
    { ...ok, outcome: { kind: 'deadlock' }, trace: [{ ...path[0], state: [] }] },
    { ...ok, outcome: { kind: 'deadlock' }, trace: [{ ...path[0], state: JSON.rawJSON(large) }] }, proved,
  ]) await assert.rejects(run(bad), /JSON report|malformed or mismatched/);
  await assert.rejects(run(ok, prove), /proof report/);
  await assert.rejects(run({ ...ok, distinct: Number.MAX_SAFE_INTEGER + 1 }), /cannot keep exactly/);
  await assert.rejects(run({ ...ok, generated: JSON.rawJSON(large) }), /count Forma cannot keep exactly/);
  const excess = { ...proved, obligations: JSON.rawJSON(large), proved: JSON.rawJSON(large) };
  await assert.rejects(run(excess, prove), /count Forma cannot keep exactly/);
  await assert.rejects(run({ ...ok, seconds: JSON.rawJSON('1e400') }), /cannot keep exactly/);
  await assert.rejects(run(ok, experiment, 150), /could not finish/);
  await assert.rejects(run({ ...ok, outcome: { kind: 'error', message: 'limit reached' } }, experiment, 150), /limit reached/);
  await assert.rejects(run(ok, experiment, 0, model + model), /did not select/);
  await assert.rejects(run(ok, experiment, 0, model.replace('invariants:', 'invariants: [],\n        constraints:')), /no property/);
});

test('a missing lowered property, shifted index or malformed fairness list stops the reading', () => {
  const read = (ir) => inspect(ir, { experiment, models: [{ file }] });
  const fair = model.replace('fairness: [],', `fairness: [
            Fairness {
                strong: true,
                action: ActionId(
                    0,
                ),
            },
        ],`);
  assert.deepEqual(read(fair), {
    properties: [{ kind: 'invariant', name: 'State::at_most_once' }],
    fairness: [{ kind: 'strong', action: 'State::refund' }],
  });
  // The valid invariant must not hide a problem with another obligation.
  for (const malformed of [
    fair.replace('fairness:', 'scheduling:'),
    fair.replace('step_properties: [],', ''),
    fair.replace('invariants:', 'invariants: [],\n        invariants:'),
    fair.replace('properties: [],\n        fairness', 'properties: [unrecognised],\n        fairness'),
    fair.replace('strong: true', 'strong: maybe'),
    fair.replace('ActionId(', 'UnknownId('),
    fair.replace('Fairness {', 'Restriction {'),
    fair.replace('FnId(', 'FnId(1,),\n            FnId('),
    fair.replace('Function {', 'Other {\n            name: "unread",\n        },\n        Function {'),
    fair.replace('Action {', 'Action {\n            args: [],\n        },\n        Action {'),
    fair.replace('Function {', 'Function {\n            name: "extra",'),
    fair.replace('deadlock: false', 'deadlock: automatic'),
    fair.replace('},\n}\n', ''),
  ]) {
    assert.notEqual(malformed, fair);
    assert.throws(() => read(malformed), /lowered Spock/);
  }
});

test('evidence.md · requires complete, nonempty, consistent proof obligations', async (t) => {
  const run = protocol(t);
  assert.equal((await run(proved, prove)).outcome, 'proved');
  assert.equal((await run({ ...proved, unchecked: ['deadlock'] }, prove)).outcome, 'inconclusive');
  assert.equal((await run({ ...proved, obligations: 0, proved: 0 }, prove)).outcome, 'inconclusive');
  const unknown = { kind: 'step_inductive', label: 'refund preserves the invariant', reason: 'timeout' };
  const result = await run({ ...proved, outcome: { kind: 'unknown' }, proved: 1, unknown: 1, unknowns: [unknown] }, prove, 15);
  assert.equal(result.outcome, 'inconclusive');
  assert.match(result.detail, /timeout/);
  assert.deepEqual(result.steps, []);
  await assert.rejects(run({ ...proved, proved: 1 }, prove), /proof report/);
  await assert.rejects(run({ ...proved, failed: 1, proved: 1 }, prove), /proof outcome/);
  const failure = { kind: 'step_inductive', label: 'refund preserves the invariant', target: 'State::at_most_once',
    action: 'State::refund', pre: path[0], post: path[1], reachability: { kind: 'unreachable', depth: 6 } };
  const failed = { ...proved, outcome: { kind: 'failed' }, failed: 1, proved: 1, failures: [failure] };
  const attempt = await run(failed, prove, 12);
  assert.deepEqual(attempt.native, failed);
  assert.equal(attempt.outcome, 'inconclusive');
  assert.equal(spockRunViolation(attempt.native), undefined);
  assert.deepEqual(attempt.steps, []);
  await assert.rejects(run({ ...failed, failures: [{ ...failure, reachability: { kind: 'reachable', steps: 1 } }] }, prove), /trace/);
  process.env.FORMA_Z3 = process.execPath;
  await assert.rejects(run(proved, prove), /Z3 version/);
});

const native = { skip: !process.env.FORMA_SPOCK && 'Set FORMA_SPOCK to run Spock 0.18.0.' };
const solver = { skip: native.skip || (!process.env.FORMA_Z3 && 'Set FORMA_Z3 to run proofs.') };
test('a branching witness needs a finite model without state or step constraints', native, async (t) => {
  const { root } = sandbox(t);
  const q = { ...experiment, target: 'reachable' };
  for (const clause of ['constraints = [State::at_most_once];', 'step_constraints = [State::limit];']) {
    const text = source.replace('impl State {', 'impl State {\n    fn limit(self, next: State) -> Bool { next.refunds <= 1 }')
      .replace('model reachable {\n    ..once;', 'model reachable {\n    ..once;\n    ' + clause);
    assert.ok(text.includes(clause));
    await assert.rejects(runSpock(q, { [file]: text }, root), /branching properties.*finite model.*guide model/);
  }
  assert.equal((await runSpock(q, files, root)).outcome, 'witness');
});

const bare = source.split('model retry')[0].replace(/^    (invariants|inductive) = .*$/gm, '');
const abstract = source.replace('const MAX_REFUNDS = 1;', '');

test('Spock names a violating run alongside the unchecked property in an inconclusive search', native, async (t) => {
  const { root } = sandbox(t);
  const combined = { ...experiment, target: 'combined' };
  const model = source + '\nmodel combined { ..retry; properties = [State::can_refund]; }\n';
  const result = await runSpock(combined, { [file]: model }, root);
  assert.equal(result.outcome, 'inconclusive');
  assert.equal(spockRunViolation(result.native), 'invariant State::at_most_once');
  assert.match(result.detail, /violates invariant State::at_most_once.*Unchecked requirements include State::can_refund/);
  assert.deepEqual(result.steps.map((s) => s.values.refunds), [0, 1, 2]);
  assertReread(combined, result);
});

test('Spock and Z3 preserve the same large initial value in a trace and a failed proof', solver, async (t) => {
  const { root } = sandbox(t);
  const inputs = { [file]: source.replace('refunds: 0', 'refunds: ' + large) };
  const checked = await runSpock(experiment, inputs, root);
  assert.equal(checked.outcome, 'counterexample');
  assert.deepEqual(checked.native.trace[0].state.refunds, { '#bigint': large });
  assert.deepEqual(checked.steps[0].values.refunds, { '#bigint': large });
  assertReread(experiment, checked);
  const proof = await runSpock(prove, inputs, root);
  assert.equal(proof.outcome, 'inconclusive');
  assert.deepEqual(proof.native.failures[0].post.state.refunds, { '#bigint': large });
  assert.equal(spockRunViolation(proof.native), undefined);
  assertReread(prove, proof);
});

test('evidence.md · Spock checks the selected model and keeps the reachability witness separate', native, async (t) => {
  const { root } = sandbox(t);
  delete process.env.FORMA_Z3;
  const once = await runSpock(experiment, files, root);
  assert.equal(once.version, '0.18.0');
  assert.equal(once.outcome, 'no-counterexample');
  assert.equal(once.native.distinct, 2);
  assert.deepEqual(once.steps, []);
  const retry = await runSpock({ ...experiment, target: 'retry' }, files, root);
  assert.equal(retry.outcome, 'counterexample');
  assert.equal(retry.native.expectation_matched, true);
  assert.deepEqual(retry.native.outcome, { kind: 'invariant', name: 'State::at_most_once' });
  assert.deepEqual(retry.steps.map((s) => s.values.refunds), [0, 1, 2]);
  const reached = await runSpock({ ...experiment, target: 'reachable' }, files, root);
  assert.equal(reached.outcome, 'witness');
  assert.equal(reached.native.witnesses[0].name, 'State::can_refund');
  assert.deepEqual(reached.steps.map((s) => s.values.refunds), [0, 1]);
});

test('evidence.md · Spock rejects empty subjects, missing names and an implicit switch to proof', native, async (t) => {
  const { root } = sandbox(t);
  await assert.rejects(runSpock(experiment, { [file]: bare }, root), /no property/);
  await assert.rejects(runSpock({ ...experiment, target: 'missing' }, files, root), /missing/);
  await assert.rejects(runSpock(experiment, { [file]: abstract }, root), /unbound/);
  const use = 'use rules;\n' + source.replace('self.refunds <= 1', 'rules::valid(self.refunds)');
  const lib = { 'rules.spock': 'fn valid(refunds: Nat) -> Bool { refunds <= 1 }' };
  writeFileSync(join(root, 'rules.spock'), lib['rules.spock']);
  await assert.rejects(runSpock(experiment, { [file]: use }, root), /rules/);
  assert.equal((await runSpock(experiment, { [file]: use, ...lib }, root)).outcome, 'no-counterexample');
});

test('evidence.md · Spock and Z3 distinguish a proof, failed induction and an unchecked requirement', solver, async (t) => {
  const { root } = sandbox(t);
  const once = await runSpock(prove, files, root);
  assert.match(once.version, /^0\.18\.0 \(Z3 \d+\.\d+\.\d+/);
  assert.equal(once.outcome, 'proved');
  assert.equal(once.native.obligations, 5);
  assert.equal(once.native.proved, 5);
  const retry = await runSpock({ ...prove, target: 'retry' }, files, root);
  assert.equal(retry.outcome, 'inconclusive');
  assert.equal(retry.native.failures[0].kind, 'step_inductive');
  assert.equal(retry.native.failures[0].post.state.refunds, 2);
  assert.equal(retry.native.failures[0].reachability.kind, 'reachable');
  assert.equal(spockRunViolation(retry.native), undefined);
  assert.deepEqual(retry.steps, []);
  const partial = await runSpock({ ...prove, target: 'reachable' }, files, root);
  assert.equal(partial.native.outcome.kind, 'proved');
  assert.deepEqual(partial.native.unchecked, ['State::can_refund']);
  assert.equal(partial.outcome, 'inconclusive');
  assert.equal((await runSpock(prove, { [file]: abstract }, root)).outcome, 'inconclusive');
  await assert.rejects(runSpock(prove, { [file]: bare }, root), /no property/);
});
