import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { readSpock, spockPaths, violated } from '../../../library/src/checks/report.mjs';
import { checked } from '../../../library/src/checks/definitions.mjs';
import { readTrace } from '../../../library/src/checks/observations.mjs';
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
  file, target: 'once', scope: 'One order', limits: ['No partial refunds.'],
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
  await assert.rejects(runSpock(prove, files, root), /Set FORMA_Z3 .* Only a proof needs it, and forma-toolchain does not install it\. See forma guide toolchain\./);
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
    types: [],
    consts: [],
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
    traits: [],
    model: Model {
        name: "once",
        assumptions: [],
        inductive: [],
        step_properties: [],
        constraints: [],
        step_constraints: [],
        properties: [],
        fairness: [],
        symmetry: [],
        view: None,
        terminal: None,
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
  assert.equal(violated(witness), undefined);
  assert.equal((await run({ ...ok, distinct: 0, depth: 0, generated: 0 })).outcome, 'inconclusive');
  assert.equal((await run({ ...ok, unchecked: ['State::eventually'] })).outcome, 'inconclusive');
  // The search was complete, so the answer is no. Only the blame for it has
  // no single run.
  for (const trace_kind of ['branching_prefix', 'probability_initial']) {
    const trace = trace_kind === 'probability_initial' ? [path[0]] : path;
    const refuted = await run({ ...ok, outcome: { kind: 'property', name: 'State::can_refund' }, trace, trace_kind }, experiment, 13);
    assert.equal(refuted.outcome, 'counterexample');
    assert.equal(violated(refuted.native), 'property State::can_refund');
    assert.match(refuted.detail, /found property State::can_refund false in model once\. .*everything that can follow the last state shown, so no single run breaks it/);
  }
  const loop = { ...ok, outcome: { kind: 'property', name: 'State::eventually' }, trace: path,
    back_to: 0, back_step: { action: 'State::cancel', args: [] } };
  const temporal = await run(loop, experiment, 13);
  assert.equal(temporal.outcome, 'counterexample');
  assert.equal(violated(temporal.native), 'property State::eventually');
  assert.match(temporal.detail, /State::cancel returns to state 1/);
  await assert.rejects(run({ ...loop, back_to: 2 }), /mismatched loop/);
  const assumption = { ...ok, outcome: { kind: 'assumption', name: 'one_order' }, generated: 0, distinct: 0, depth: 0 };
  assert.equal((await run(assumption, experiment, 10)).outcome, 'inconclusive');
  assert.equal(violated(assumption), undefined);
});

test('a violation is a counterexample while another requirement remains unchecked', () => {
  for (const [outcome, finding] of [
    [{ kind: 'step_property', name: 'State::only_once' }, 'step property State::only_once'],
    [{ kind: 'deadlock' }, 'deadlock'],
  ]) {
    const report = { ...ok, outcome, trace: path, unchecked: ['State::can_refund'] };
    const answer = readSpock(experiment, report);
    assert.equal(answer.outcome, 'counterexample');
    assert.match(answer.detail, /Unchecked requirements include State::can_refund/);
    assert.equal(violated(report), finding);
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
  assert.equal(mixed.outcome, 'counterexample');
  assert.match(mixed.detail, /State::settled false.*State::empty.*State::paid/);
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
    { ...ok, mode: 'symbolic' }, { ...ok, trace: path }, { ...ok, outcome: { kind: 'ok', truncated: true } },
    { ...ok, witnesses: [{ name: 'State::paid', kind: 'partial_reachability', trace: path }] }, { ...ok, outcome: { kind: 'invariant', name: 'broken' } },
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
  await assert.rejects(run(ok, experiment, 0, model.replace('constraints: [],\n        step', 'step').replace('invariants:', 'invariants: [],\n        constraints:')), /no property/);
});

test('a missing lowered property, shifted index or malformed fairness list stops the reading', () => {
  const read = (ir) => inspect(ir, { experiment, models: [{ file }] });
  const fair = model.replace('fairness: [],', `fairness: [
            Fairness {
                strong: true,
                locals: [],
                action: ActionId(
                    0,
                ),
            },
        ],`);
  assert.deepEqual(read(fair), {
    properties: [{ kind: 'invariant', name: 'State::at_most_once' }],
    fairness: [{ kind: 'strong', action: 'State::refund' }],
    restrictions: [], constants: [],
  });
  // A complete listing of another model says nothing about this one.
  for (const other of [fair.replace('name: "once"', 'name: "twice"'), fair.replace('"refunds.spock"', '"returns.spock"')]) {
    assert.notEqual(other, fair);
    assert.throws(() => read(other), /did not select just model once in refunds\.spock/);
  }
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
    // Anything that narrows the search has to be read, or refused.
    fair.replace('constraints: [],\n        step_constraints', 'step_constraints'),
    fair.replace('symmetry: []', 'symmetry: [Worker]'),
    fair.replace('terminal: None', 'terminal: Some(\n            State::done,\n        )'),
    fair.replace('assumptions: []', 'assumptions: [\n            FnId(\n                7,\n            ),\n        ]'),
    fair.replace('consts: []', 'constants: []'),
    fair.replace('traits: []', 'interfaces: []'),
    fair.replace('locals: []', 'locals: [unread]'),
    // A later Spock can have a new way to stop early.
    fair.replace('view: None,', 'view: None,\n        skipped_states: [],'),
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
  assert.equal(violated(attempt.native), undefined);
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

test('Spock names a violating run alongside the property it left unchecked', native, async (t) => {
  const { root } = sandbox(t);
  const combined = { ...experiment, target: 'combined' };
  const model = source + '\nmodel combined { ..retry; properties = [State::can_refund]; }\n';
  const result = await runSpock(combined, { [file]: model }, root);
  assert.equal(result.outcome, 'counterexample');
  assert.equal(violated(result.native), 'invariant State::at_most_once');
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
  assert.equal(violated(proof.native), undefined);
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

const narrowed = 'narrowed.spock';
const wide = { [narrowed]: readFileSync(new URL('./fixtures/spock/narrowed.spock', import.meta.url), 'utf8') };
test('evidence.md · a favourable answer names everything that narrowed its search', native, async (t) => {
  const { root } = sandbox(t);
  const check = (target) => runSpock({ ...experiment, file: narrowed, target }, wide, root);
  const whole = await check('whole');
  assert.equal(whole.outcome, 'counterexample', 'the property is false');
  assert.deepEqual(whole.restrictions, []);
  assert.deepEqual(whole.constants, [{ name: 'Worker', value: '{w1, w2}' }, { name: 'LIMIT', value: '3' }]);
  // The same false property reads as unrefuted when the search stops early.
  const bounded = await check('bounded');
  assert.equal(bounded.outcome, 'no-counterexample');
  assert.deepEqual(bounded.restrictions, [{ kind: 'state constraint', name: 'Count::no_ticks' }]);
  assert.deepEqual((await check('stepped')).restrictions, [{ kind: 'step constraint', name: 'Count::one_step' }]);
  assert.deepEqual((await check('renamed')).restrictions, [{ kind: 'symmetry', name: 'Worker' }]);
  assert.deepEqual((await check('inherited')).restrictions,
    [{ kind: 'assumption', name: 'enough_workers' }, { kind: 'symmetry', name: 'Worker' }]);
  assert.deepEqual((await check('stopping')).restrictions, [{ kind: 'terminal state', name: 'Count::settled' }]);
  // A closure has no name of its own. Quote it from the source.
  assert.deepEqual((await check('closure')).fairness, [{ kind: 'weak', action: 'weakly_fair(fn(s: Count) { s.tick() })' }]);
});

test('evidence.md · a search that could hide a violation or fake progress never starts', native, async (t) => {
  const { root } = sandbox(t);
  const check = (target) => runSpock({ ...experiment, file: narrowed, target }, wide, root);
  await assert.rejects(check('merged'), /Model merged uses a view.*violation can disappear/);
  await assert.rejects(check('capped'), /Count::done under the state constraint Count::no_ticks.*bound the model itself/);
  const progress = await check('progress');
  assert.deepEqual(progress.properties, [{ kind: 'liveness · eventually', name: 'Count::done' }]);
  assert.deepEqual(progress.restrictions, []);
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
  assert.equal(violated(retry.native), undefined);
  assert.deepEqual(retry.steps, []);
  const partial = await runSpock({ ...prove, target: 'reachable' }, files, root);
  assert.equal(partial.native.outcome.kind, 'proved');
  assert.deepEqual(partial.native.unchecked, ['State::can_refund']);
  assert.equal(partial.outcome, 'inconclusive');
  assert.equal((await runSpock(prove, { [file]: abstract }, root)).outcome, 'inconclusive');
  await assert.rejects(runSpock(prove, { [file]: bare }, root), /no property/);
});

// What a target assumes, chooses and compares is often one word in its
// source. Two different answers must never read the same.
const shapes = `type Proc;
const LEADERS: Set<Proc>;
trait Net { action init() -> Self; action send(self) -> Self; spec fn count(&self) -> Nat; }
struct Good { n: Nat }
struct Bad { n: Nat }
impl Net for Good {
    action init() -> Self { Good { n: 0 } }
    action send(self) -> Self { require self.n < 1; Good { n: self.n + 1 } }
    spec fn count(&self) -> Nat { self.n }
}
impl Net for Bad {
    action init() -> Self { Bad { n: 0 } }
    action send(self) -> Self { require self.n < 2; Bad { n: self.n + 1 } }
    spec fn count(&self) -> Nat { self.n }
}
struct State { net: any Net, got: Set<Proc>, n: Nat }
impl State {
    action init() -> State { let net = Net::init(); State { net, got: {}, n: 0 } }
    action send(self) -> State { let net = self.net.send(); Self { ..self, net } }
    action take(self, p: Proc) -> State { require !(p in self.got); Self { ..self, got: self.got | {p} } }
    action tick(self) -> State { require self.n < 3; Self { ..self, n: self.n + 1 } }
    action turns(self) -> State { any { any p: Proc { self.take(p) }, self.tick() } }
    fn once(self) -> Bool { self.net.count() <= 1 }
    fn served() -> Temporal { eventually(fn(s: State) { LEADERS <= s.got }) }
    fn small(self) -> Bool { self.n < 2 }
    fn slow(self, next: State) -> Bool { next.n < 3 }
    fn by_one() -> Temporal { always(fn(s: State, next: State) { next.n <= s.n + 1 }) }
    fn answered() -> Temporal { leads_to(fn(s: State) { s.n == 0 }, fn(s: State) { s.n == 3 }) }
}
model base { type Proc = {a, b}; const LEADERS = {a}; type Net = Good; init = State::init; next = State::send; invariants = [State::once]; deadlock = false; }
model lossy { ..base; type Net = Bad; }
model everyone { ..base; next = State::turns; invariants = []; properties = [State::served]; fairness = [all p: Proc { weakly_fair(fn(s: State) { s.take(p) }) }]; }
model leaders { ..everyone; fairness = [all p in LEADERS { weakly_fair(fn(s: State) { s.take(p) }) }]; }
model stepwise { ..base; next = State::turns; invariants = []; properties = [State::by_one]; constraints = [State::small]; }
model waiting { ..stepwise; properties = [State::answered]; }
model hurried { ..stepwise; properties = [State::served]; constraints = []; step_constraints = [State::slow]; }
`;

test('evidence.md · a quantified turn and the type behind a trait are part of what an answer says', native, async (t) => {
  const { root } = sandbox(t);
  const check = (target) => runSpock({ ...experiment, file: 'shapes.spock', target }, { 'shapes.spock': shapes }, root);
  const fair = async (target) => (await check(target)).fairness.map((f) => f.action);
  assert.deepEqual(await fair('everyone'), ['weakly_fair(fn(s: State) { s.take(p) }) for all p: Proc']);
  assert.deepEqual(await fair('leaders'), ['weakly_fair(fn(s: State) { s.take(p) }) for all p in LEADERS']);
  // One line is the whole difference between these two designs.
  const [good, bad] = [await check('base'), await check('lossy')];
  assert.deepEqual([good.outcome, bad.outcome], ['no-counterexample', 'counterexample']);
  assert.deepEqual([good, bad].map((a) => a.constants.find((c) => c.name === 'Net').value), ['Good', 'Bad']);
});

test('evidence.md · a constraint is refused for every property about progress, and for no other', native, async (t) => {
  const { root } = sandbox(t);
  const check = (target) => runSpock({ ...experiment, file: 'shapes.spock', target }, { 'shapes.spock': shapes }, root);
  // Spock would answer "ok" to both, although each of them is false.
  await assert.rejects(check('waiting'), /Model waiting checks State::answered under the state constraint State::small/);
  await assert.rejects(check('hurried'), /Model hurried checks State::served under the step constraint State::slow/);
  // A condition on every step looks no further than that step.
  const stepwise = await check('stepwise');
  assert.equal(stepwise.outcome, 'no-counterexample');
  assert.deepEqual(stepwise.properties, [{ kind: 'safety · always', name: 'State::by_one' }]);
  assert.deepEqual(stepwise.restrictions, [{ kind: 'state constraint', name: 'State::small' }]);
});

const promise = `struct Job { left: Nat, done: Bool }
impl Job {
    action init() -> Job { Job { left: 1, done: false } }
    action finish(self) -> Job { require !self.done; Job { left: 0, done: true } }
    action drop(self) -> Job { require self.left > 0; Self { ..self, left: 0 } }
    action next(self) -> Job { any { self.finish(), self.drop() } }
}
spec loose { init = Job::init; next = Job::next; }
spec strict { init = Job::init; next = Job::finish; }
spec live { init = Job::init; next = Job::next; fairness = [weakly_fair(Job::finish)]; }
spec careful { init = Job::init; next = Job::finish; fairness = [weakly_fair(Job::finish)]; }
`;
const design = `use promise;
struct Impl { left: Nat, done: Bool, noise: Nat }
impl Impl {
    action init() -> Impl { Impl { left: 1, done: false, noise: 0 } }
    action finish(self) -> Impl { require !self.done; Self { ..self, left: 0, done: true } }
    action drop(self) -> Impl { require self.left > 0; Self { ..self, left: 0 } }
    action hum(self) -> Impl { require self.noise < 2; Self { ..self, noise: self.noise + 1 } }
    action next(self) -> Impl { any { self.finish(), self.drop(), self.hum() } }
    fn view(self) -> promise::Job { promise::Job { left: self.left, done: self.done } }
    fn quiet(self) -> Bool { self.noise < 2 }
}
model two { init = Impl::init; next = Impl::next; refines = [promise::loose via Impl::view, promise::strict via Impl::view]; deadlock = false; }
model idle { init = Impl::init; next = Impl::next; refines = [promise::live via Impl::view]; deadlock = false; }
model rash { init = Impl::init; next = Impl::next; refines = [promise::careful via Impl::view]; deadlock = false; }
model noisy { init = Impl::init; next = Impl::next; invariants = [Impl::quiet]; refines = [promise::loose via Impl::view]; deadlock = false; }
model honest { init = Impl::init; next = Impl::next; refines = [promise::loose via Impl::view]; deadlock = false; }
`;

test('evidence.md · a refinement is judged by every part of its own mapping and by nothing else', native, async (t) => {
  const { root } = sandbox(t);
  const refine = async (target, spec) => {
    const models = [{ file: 'design.spock', source: design }, { file: 'promise.spock', source: promise }];
    const input = { experiment: { ...experiment, operation: 'refine', target }, models, mapping: `refines promise::${spec} via Impl::view` };
    const answer = await run(root, root, input);
    return { ...answer, input };
  };
  assert.equal((await refine('honest', 'loose')).outcome, 'no-counterexample');
  // Two comparisons share one function. Each keeps its own line.
  const two = await refine('two', 'strict');
  assert.equal(two.outcome, 'counterexample');
  assert.deepEqual(checked(two).map((d) => [d.name, d.kinds, d.via, d.undecided]), [
    ['refines promise::loose via Impl::view', ['refinement'], 'Impl::view', true],
    ['refines promise::strict via Impl::view', ['refinement'], 'Impl::view', undefined],
  ]);
  // The specification asks for a turn. A design that stops for ever breaks
  // this part of the promise.
  const idle = await refine('idle', 'live');
  assert.match(idle.native.outcome.name, /^refines promise::live via Impl::view: fairness/);
  assert.equal(idle.outcome, 'counterexample');
  assert.deepEqual(checked(idle).map((d) => d.undecided), [undefined], 'one broken part settles the whole mapping');
  // A forbidden step does so too, while the report leaves the fairness of
  // the same mapping unchecked.
  const rash = await refine('rash', 'careful');
  assert.deepEqual([rash.outcome, rash.native.outcome.kind, rash.native.unchecked], ['counterexample', 'step_property', ['refines promise::careful via Impl::view: fairness']]);
  assert.deepEqual(checked(rash).map((d) => d.undecided), [undefined]);
  // Another property says nothing about the mapping.
  const noisy = await refine('noisy', 'loose');
  assert.equal(noisy.native.outcome.name, 'Impl::quiet');
  assert.equal(noisy.outcome, 'inconclusive');
  assert.match(noisy.detail, /This failure does not identify the requested mapping/);
});

const network = `struct Net { sent: Nat, lost: Nat, got: Nat }
impl Net {
    action init() -> Net { Net { sent: 0, lost: 0, got: 0 } }
    action send(self) -> Net { require self.sent < 3; Self { ..self, sent: self.sent + 1 } }
    action lose(self) -> Net { require self.lost + self.got < self.sent; Self { ..self, lost: self.lost + 1 } }
    action receive(self) -> Net { require self.lost + self.got < self.sent; Self { ..self, got: self.got + 1 } }
    action next(self) -> Net { any { self.send(), self.lose(), self.receive() } }
    fn sound(self) -> Bool { self.got + self.lost <= self.sent }
    fn reliable(self) -> Bool { self.lost < 1 }
}
model lossy { init = Net::init; next = Net::next; invariants = [Net::sound]; hidden = [Net::lose]; deadlock = false; }
model lossless { ..lossy; hidden = []; }
model trusted { ..lossy; invariants = [Net::sound, Net::reliable]; }
`;

test('evidence.md · steps that the software cannot log are filled in, named and never taken for a recording', native, async (t) => {
  const { root } = sandbox(t);
  const lines = [{ sent: 0, got: 0, lost: 0 }, { sent: 1, got: 0 }, { sent: 2, got: 0 }, { sent: 2, got: 1, lost: 1 }];
  const trace = { source: lines.map((state) => JSON.stringify({ state }) + '\n').join('') };
  const read = async (target) => {
    const input = { experiment: { ...experiment, operation: 'trace', target, trace: 'conformance/net.ndjson', observes: ['sent', 'got'] },
      models: [{ file: 'net.spock', source: network }], trace };
    return { input, ...await run(root, root, input) };
  };
  const lossy = await read('lossy');
  assert.equal(lossy.outcome, 'matches');
  assert.match(lossy.detail, /4 of 4 observations match model lossy\. The model fills in steps that nobody recorded: Net::lose\./);
  assert.equal((await read('lossless')).outcome, 'diverges');
  // The property breaks on the very step that nobody recorded.
  const trusted = await read('trusted');
  assert.deepEqual([trusted.outcome, trusted.native.behavior.at(-1).line], ['counterexample', null]);
  const { native: report, input } = lossy;
  for (const behavior of [report.behavior.slice(0, -1), [...report.behavior, report.behavior.at(-1)], report.behavior.map((step) => ({ ...step, line: null })), []]) {
    assert.throws(() => readTrace(input, { ...report, behavior }), /inconsistent history or coverage/);
  }
  assert.throws(() => readTrace(trusted.input, { ...trusted.native, behavior: trusted.native.behavior.slice(0, -1) }), /inconsistent history/);
});

const pool = `type Worker;
struct Pool { todo: Set<Nat>, busy: Map<Worker, Option<Nat>>, done: Set<Nat> }
impl Pool {
    action init() -> Pool { Pool { todo: {0, 1, 2}, busy: { w -> None for w: Worker }, done: {} } }
    action take(self, w: Worker) -> Pool { require self.busy[w] == None; let j = one_of(self.todo); Self { ..self, todo: self.todo - {j}, busy: self.busy.update(w, Some(j)) } }
    action finish(self, w: Worker) -> Pool { require let Some(j) = self.busy[w]; Self { ..self, busy: self.busy.update(w, None), done: self.done | {j} } }
    action next(self) -> Pool { any w: Worker { self.take(w), self.finish(w) } }
    fn sound(self) -> Bool { self.done <= {0, 1, 2} }
}
model pool { type Worker = {w1, w2}; init = Pool::init; next = Pool::next; invariants = [Pool::sound]; deadlock = false; }
model crowd { ..pool; type Worker = {w1, w2, w3, w4, w5}; }
`;

test('evidence.md · a recording that leaves the model says at which line and why', native, async (t) => {
  const { root } = sandbox(t);
  const start = { state: { todo: [0, 1, 2], done: [] } }, take = (worker, state) => ({ action: 'take', args: [worker], state });
  const from = (target) => async (...lines) => {
    const input = { experiment: { ...experiment, operation: 'trace', target, trace: 'conformance/pool.ndjson', observes: [] },
      models: [{ file: 'pool.spock', source: pool }], trace: { source: lines.map((line) => JSON.stringify(line) + '\n').join('') } };
    const { outcome, detail } = await run(root, root, input);
    assert.equal(outcome, 'diverges');
    return /First divergence at line (.*)$/.exec(detail)[1];
  }, why = from('pool');
  assert.equal(await why(start, { action: 'finish', args: ['w1'], state: {} }), '2. The model does not allow finish ["w1"] there.');
  assert.equal(await why(start, take('w1', { todo: [1, 2] }), take('w1', { todo: [2] })), '3. The model allows take there only with ["w2"].');
  assert.equal(await from('crowd')(start, take('w1', { todo: [1, 2] }), take('w1', { todo: [2] })),
    '3. The model allows take there only with ["w2"] or ["w3"] or ["w4"] and others.');
  assert.equal(await why(start, take('w1', { todo: [0, 1, 2] })),
    '2. After Pool::take ["w1"] todo is [1,2] in the model and [0,1,2] in the recording.');
  assert.equal(await why(start, take('w1', { todo: [], done: [1] })),
    '2. After Pool::take ["w1"] todo is [1,2] in the model and [] in the recording, done is [] in the model and [1] in the recording.');
  assert.equal(await why(start, { state: { todo: [] } }),
    '2. The closest step is Pool::take ["w1"]. After it todo is [1,2] in the model and [] in the recording.');
  assert.equal(await why({ state: { todo: [0, 1], done: [] } }), '1. At the start todo is [0,1,2] in the model and [0,1] in the recording.');
  // Nobody recorded which job was taken, so three states fit the second line.
  assert.equal(await why(start, take('w1', {}), take('w1', {})), '3. The model allows take there only with ["w2"].');
  assert.equal(await why(start, take('w1', {}), { action: 'finish', args: ['w1'], state: { done: [0, 1] } }),
    '3. After Pool::finish ["w1"] done is [0] in the model and [0,1] in the recording. Other states fit the line before it as well, and end there for other reasons.');
});

test('a property function named like the built-in check is still quoted', native, async (t) => {
  const { root } = sandbox(t);
  const text = source.replace('fn at_most_once(self) -> Bool {\n        self.refunds <= 1\n    }\n}', 'fn at_most_once(self) -> Bool {\n        self.refunds <= 1\n    }\n}\nfn deadlock(s: State) -> Bool { s.refunds < 5 }')
    .replace('invariants = [State::at_most_once];\n    inductive = [State::at_most_once];\n    deadlock = false;', 'invariants = [deadlock];\n    deadlock = true;\n    terminal = State::paid_back;');
  const answer = await runSpock(experiment, { [file]: text }, root);
  assert.equal(answer.outcome, 'no-counterexample');
  const rows = checked({ ...answer, input: { models: [{ file, source: text, path: file }] } }).filter((d) => !d.restricts);
  assert.deepEqual(rows.map((d) => [d.name, d.kinds, d.text]), [
    ['deadlock', ['invariant'], 'fn deadlock(s: State) -> Bool { s.refunds < 5 }'], ['deadlock', ['deadlock'], undefined],
  ]);
});
