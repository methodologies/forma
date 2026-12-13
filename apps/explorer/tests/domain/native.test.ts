import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nativeMeasures, uncheckedSubjects } from '../../src/domain/derive/native.ts';
import { alloyDeclarations, alloyInstance, alloyRows } from '../../src/domain/derive/nativeAlloy.ts';
import { proofDetails } from '../../src/domain/derive/nativeProof.ts';
import { nativeRows } from '../../src/domain/derive/nativeState.ts';
import { nativePaths } from '../../src/domain/derive/nativeTrace.ts';

test('a projection without a native report still shows the saved labels and literal state names', () => {
  const values = JSON.parse('{"__proto__":2,"Count":0,"count":1}');
  const steps = [{ label: 'Restart and retry', values }];
  for (const engine of ['spock', 'tlc', 'quint', 'alloy']) {
    assert.deepEqual(nativeMeasures(engine, null), []);
    const [path] = nativePaths(engine, { native: null, steps });
    assert.deepEqual(path?.steps, steps);
    assert.deepEqual(nativeRows(steps[0]!, undefined, engine).map(({ name, value }) => [name, value]),
      [['__proto__', '2'], ['Count', '0'], ['count', '1']]);
  }
});

test('TLC keeps its own state number, incoming operator location and printed values beside search counts', () => {
  const steps = [
    { label: 'Initial predicate', values: { deliveries: '0', phase: '"Due"' } },
    { label: 'Send', values: { deliveries: '1', phase: '"Sent"' } },
  ];
  const states = [
    { state: 1, step: null, values: steps[0]!.values },
    { state: 2, step: { operator: 'Send', module: 'Reminder', line: 14 }, values: steps[1]!.values },
  ];
  const native = { trace: { states }, generated: 7, distinct: 6, depth: 4 };
  const [path] = nativePaths('tlc', { steps, native });
  assert.ok(path);
  assert.equal(path.steps[0]!.state, 1);
  assert.equal(path.steps[1]!.source, 'Reminder · line 14');
  assert.equal(nativeRows(path.steps[1]!, path.steps[0], 'tlc')[1]!.value, '"Sent"');
  assert.deepEqual(nativeMeasures('tlc', native), [
    ['Distinct states', '6'], ['Generated states', '7'], ['Search depth', '4'],
  ]);
  assert.deepEqual(nativeMeasures('tlc', { distinct: 0, generated: null, depth: null }), [['Distinct states', '0']]);
  assert.deepEqual(nativePaths('tlc', { steps: [], native: { distinct: 3 } }), []);
});

test('Alloy preserves tuple order and owner, distinguishing an unreported field from an empty relation', () => {
  const values = {
    'Policy$0': { decide: [['Pending$0', 'Retry$0'], ['Receipt$0', 'Skip$0']], veto: [] },
    'Pending$0': {}, 'Receipt$0': {},
  };
  const native = {
    command: 'WithReceipt: run ExactlyOneAtFinish for 2', loopBack: 0, states: [{ state: 0, values }],
    measures: { scope: 2, bitwidth: 4, steps: null, stepsFrom: null }, solver: 'sat4j',
    sigs: {
      Int: { builtin: true },
      History: { cardinality: 'none', fields: { sees: { type: '{History->Observation}' } } },
      Policy: { cardinality: 'one', fields: { decide: { type: '{Policy->Observation->Choice}' }, veto: {} } },
    },
  };
  const declarations = alloyDeclarations(native);
  assert.deepEqual(declarations.signatures, ['History', 'one Policy']);
  assert.equal(declarations.command, native.command);
  const instance = alloyInstance(values, declarations.fields);
  assert.deepEqual(instance?.atoms, Object.keys(values));
  assert.deepEqual(instance?.relations, [
    { owner: 'Policy$0', field: 'decide', tuples: [['Pending$0', 'Retry$0'], ['Receipt$0', 'Skip$0']] },
    { owner: 'Policy$0', field: 'veto', tuples: [] },
  ]);
  assert.deepEqual(instance?.unreported, [{ signature: 'History', name: 'sees', type: '{History->Observation}' }]);
  const steps = [{ label: 'State 0', values }];
  assert.deepEqual(nativePaths('alloy', { native, steps }), [{ title: 'Instance', steps }]);
  assert.equal(alloyInstance({ receipts: 1 }, []), undefined);
  assert.deepEqual(nativePaths('alloy', { native: { sat: false }, steps: [] }), []);
});

test('Alloy keeps a temporal instance and its loop distinct from scope, step bounds and defaults', () => {
  const states = [{ state: 0, values: { 'Switch$0': { on: [] } } }, { state: 1, values: { 'Switch$0': { on: [['Switch$0']] } } }];
  const steps = states.map(({ state, values }) => ({ label: `State ${state}`, values }));
  const measures = { scope: 0, scopes: ['exactly 1 Switch'], steps: 4, stepsFrom: 1, bitwidth: 5 };
  const native = { states, loopBack: 0, measures };
  assert.deepEqual(nativeMeasures('alloy', native), [
    ['Overall scope', '0'], ['Bitwidth', '5'], ['Minimum steps', '1'], ['Maximum steps', '4'],
  ]);
  assert.deepEqual(nativeMeasures('alloy', { measures: { scope: null } }), [['Overall scope', 'default']]);
  assert.deepEqual(alloyDeclarations(native).scopes, ['exactly 1 Switch']);
  assert.deepEqual(nativePaths('alloy', { native, steps }), [{ title: 'Temporal instance', steps, loop: { at: 0 } }]);
  assert.equal(nativePaths('alloy', { native: { ...native, loopBack: 2 }, steps })[0]?.loop, undefined);
  const before = alloyInstance(steps[0]!.values, [])!.relations;
  const after = alloyInstance(steps[1]!.values, [])!.relations;
  assert.deepEqual(alloyRows(after, before), [{ owner: 'Switch$0', field: 'on', before: [], after: [['Switch$0']] }]);
  assert.deepEqual(alloyRows([], before), [{ owner: 'Switch$0', field: 'on', before: [] }]);
});

const trace = [
  { action: null, args: [], state: { books: { obligations: [['A', 1]], movements: [['A', 1]] } } },
  { action: 'State::retry', args: ['A'], state: { books: { obligations: [['A', 2]], movements: [['A', 1]] } } },
];
const projection = trace.map(({ state }, i) => ({ label: i ? 'State::retry("A")' : 'Initial state', values: state }));

test('Spock keeps every named witness without duplicating the projected first witness', () => {
  const witnesses = [
    { kind: 'reachability', name: 'State::retry', trace },
    { kind: 'fair_reachability', name: 'State::collected', trace: trace.slice(0, 1) },
  ];
  const native = { trace: [], witnesses, distinct: 324, generated: 1177, depth: 14, unchecked: ['State::balance'] };
  const paths = nativePaths('spock', { steps: projection, native });
  assert.deepEqual(paths.map(({ title, kind, subject, steps }) => [title, kind, subject, steps.length]), [
    ['Witness', 'reachability', 'State::retry', 2], ['Witness', 'fair_reachability', 'State::collected', 1],
  ]);
  assert.deepEqual(paths[0]!.steps, projection);
  assert.deepEqual(uncheckedSubjects(native), ['State::balance']);
  assert.equal(nativePaths('spock', { steps: projection, native: { ...native, trace } }).length, 3);
  assert.equal(nativePaths('spock', { steps: [], native })[1]?.subject, 'State::collected');
});

test('Spock distinguishes a prefix, a loop with arguments and a stuttering last state', () => {
  const path = (extra: object) => nativePaths('spock', { steps: [], native: { trace, ...extra } })[0]!;
  assert.match(path({ trace_kind: 'branching_prefix' }).qualification!, /branching_prefix/);
  assert.deepEqual(path({ back_to: 0, back_step: { action: 'State::undo', args: ['A', 2] } }).loop,
    { at: 0, action: 'State::undo("A", 2)' });
  assert.deepEqual(path({ back_to: 1 }).loop, { at: 1, stuttering: true });
  assert.equal(path({ back_to: 5 }).loop, undefined);
  assert.deepEqual(nativePaths('spock', { steps: [], native: { trace: [trace[0], null, trace[1]] } }), []);
});

test('Spock preserves exact state values and action arguments without exposing storage tags as fields', () => {
  const first = { '#bigint': '9007199254740992' };
  const second = { '#bigint': '9007199254740993' };
  const native = { trace: [
    { action: null, args: [], state: { counter: first, totals: [first] } },
    { action: 'inc', args: [second], state: { counter: second, totals: [second] } },
  ] };
  const { steps } = nativePaths('spock', { steps: [], native })[0]!;
  assert.equal(steps[1]!.label, 'inc(9007199254740993)');
  assert.deepEqual(nativeRows(steps[1]!, steps[0], 'spock'), [
    { name: 'counter', before: '9007199254740992', value: '9007199254740993', change: 'changed' },
    { name: 'totals', before: '[9007199254740992]', value: '[9007199254740993]', change: 'changed' },
  ]);
});

test('Spock changes name the nested field and keep literal dotted names, missing values and null distinct', () => {
  const before = { ...projection[0]!, values: { ...projection[0]!.values, 'books.obligations': null } };
  assert.deepEqual(nativeRows(projection[1]!, before, 'spock'), [
    { name: 'books.obligations', before: '[["A",1]]', value: '[["A",2]]', change: 'changed' },
    { name: 'books.movements', before: '[["A",1]]', value: '[["A",1]]', change: null },
    { name: '["books.obligations"]', before: 'null', value: undefined, change: 'removed' },
  ]);
});

test('proof totals do not create individual successes, failed steps or traces', () => {
  const native = { obligations: 144, proved: 144, failed: 0, unknown: 0 };
  assert.deepEqual(proofDetails(native), {
    counts: { Obligations: 144, Proved: 144, Failed: 0, Unknown: 0 }, unchecked: [], failures: [], unknowns: [],
  });
  assert.deepEqual(proofDetails({ ...native, proved: 143, failed: 1 }).failures, []);
  assert.equal(proofDetails({ ...native, failed: -1 }).counts, undefined);
});

test('proof diagnostics distinguish an induction step from a separate reachability witness', () => {
  const failure = {
    kind: 'step_inductive', label: 'Retry preserves the count', target: 'State::once',
    action: 'State::retry', pre: trace[0], post: trace[1],
  };
  const native = {
    obligations: 12, proved: 9, failed: 2, unknown: 1, unchecked: ['State::can_retry'],
    failures: [
      { ...failure, reachability: { kind: 'unreachable', depth: 6 } },
      { ...failure, reachability: { kind: 'reachable', steps: 1, witness: trace } },
    ],
    unknowns: [{ kind: 'init_property', label: 'Initial count', reason: 'timeout' }],
  };
  const proof = proofDetails(native);
  assert.deepEqual(proof.unchecked, native.unchecked);
  assert.equal(proof.failures[0]?.post?.label, 'State::retry("A")');
  assert.deepEqual(proof.failures[0]?.reachability, { kind: 'unreachable', depth: 6 });
  assert.deepEqual(proof.failures[1]?.reachability, { kind: 'reachable', steps: 1, witness: projection });
  assert.equal(proof.unknowns[0]?.reason, 'timeout');
  assert.deepEqual(nativePaths('spock', { steps: [], native }), []);
});

test('Quint retains both seeds and typed state, including the exact digits of nested integers', () => {
  const native = { seed: 1, report: { seed: 17 }, maxSamples: 100, maxSteps: 20 };
  assert.deepEqual(nativeMeasures('quint', native), [
    ['Sample limit', '100'], ['Step limit per run', '20'], ['Simulation seed', '1'], ['Trace seed', '17'],
  ]);
  const values = {
    event: 'Retry A', prizes: { '#set': [0, { '#bigint': '9007199254740993' }] },
    entries: { '#map': [[1, { '#tup': [false, { '#bigint': '-9007199254740995' }] }]] },
    label: '9007199254740993',
  };
  const steps = [{ label: 'step', values }];
  assert.equal(nativePaths('quint', { steps, native })[0]?.steps[0]?.label, 'step');
  assert.deepEqual(nativeRows(steps[0]!, undefined, 'quint').map((row) => row.value), [
    '"Retry A"', 'Set(0, 9007199254740993)', 'Map(1 → Tup(false, -9007199254740995))', '"9007199254740993"',
  ]);
});
