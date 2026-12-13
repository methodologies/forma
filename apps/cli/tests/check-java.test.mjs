// A packet can ask several questions. Each Java run must answer only its own (checks.md §tools).
import assert from 'node:assert/strict';
import { mkdtempSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runJava, validateJava } from '../src/checks/java.mjs';
import { ENGINE_VERSIONS } from '../src/toolchain.mjs';
import { hasToolchain } from './helpers/forma.mjs';

const external = { skip: !hasToolchain && 'toolchain absent' };
const counter = String.raw`---- MODULE Counter ----
EXTENDS Naturals
CONSTANTS Ceiling, Enabled
VARIABLE n
Init == n = 0
Step == /\ Enabled /\ n < Ceiling /\ n' = n + 1
Spec == Init /\ [][Step]_n
Safe == n < 2
InitiallyFalse == n > 0
====`;

const config = `SPECIFICATION Spec
CHECK_DEADLOCK FALSE
INVARIANT Safe
CONSTANTS Ceiling = 2
          Enabled = TRUE
`;
const choice = `module Choice
abstract sig Colour {}
one sig Red, Blue extends Colour {}
one sig Signal { light: one Colour }
assert RedOnly { Signal.light = Red }
assert Lit { some Signal.light }
Green: run { no Signal.light } for 2
Stop: run { Signal.light = Red } for 2
CanChange: check RedOnly for 2
AlwaysLit: check Lit for 2
`;
const files = {
  'Counter.tla': counter, 'up.cfg': config, 'down.cfg': config.replace('TRUE', 'FALSE'), 'Choice.als': choice,
};
const common = { scope: 'One signal or counter', assumptions: ['One writer'], limits: ['No timing bound'] };
const tlc = {
  ...common, id: 'increment', ask: 'Can it reach two?', engine: 'tlc', operation: 'check',
  file: 'Counter.tla', target: 'Safe', config: 'up.cfg',
};
const alloy = {
  ...common, id: 'signal', ask: 'Can the signal be red?', engine: 'alloy', operation: 'run',
  file: 'Choice.als', target: 'Stop',
};

test('only local text inputs, plain names and the named operation are accepted', () => {
  assert.doesNotThrow(() => validateJava(tlc, files));
  assert.doesNotThrow(() => validateJava(alloy, files));
  for (const changes of [
    { engine: 'other' }, { operation: 'run' }, { file: '../Counter.tla' }, { file: '-help.tla' },
    { file: 'Absent.tla' }, { file: 'Choice.als' }, { config: undefined }, { config: '../up.cfg' },
    { config: 'Counter.tla' }, { config: 'none.cfg' }, { target: 'InitiallyFalse' }, { target: 'Safe\n' },
    { id: 'bad name' }, { ask: '' }, { scope: '\n' }, { assumptions: [''] }, { limits: [] }, { executable: 'java' },
  ]) assert.throws(() => validateJava({ ...tlc, ...changes }, files), Error, JSON.stringify(changes));
  for (const changes of [
    { config: 'up.cfg' }, { operation: 'prove' }, { operation: 'check' }, { file: 'Counter.tla' },
    { file: '/Choice.als' }, { target: 'Missing' }, { target: '*' }, { target: '1' }, { target: '-c' },
  ]) assert.throws(() => validateJava({ ...alloy, ...changes }, files), Error, JSON.stringify(changes));
  for (const source of [null, Buffer.from('No text'), '\u0000', '\ud800']) {
    assert.throws(() => validateJava(tlc, { ...files, 'Counter.tla': source }), Error);
  }
  assert.throws(() => validateJava(alloy, Object.create(files)), Error);
  assert.throws(() => validateJava(alloy, { ...files, 'Choice.als': choice + ' '.repeat(1024 * 1024) }), /1 MiB/);
  const tooMany = Object.fromEntries(Array.from({ length: 64 }, (_, i) => [`${i}.cfg`, config]));
  assert.throws(() => validateJava(tlc, { ...files, ...tooMany }), /63 native files/);
  for (const name of ['../up.cfg', '/outside', '-config', 'dir\\name', 'UP.cfg', 'a\n.cfg']) {
    assert.throws(() => validateJava(tlc, { ...files, [name]: config }), /basename/);
  }
});

test('saving needs no Java installation and running needs the pinned tools', async (t) => {
  const previous = process.env.FORMA_TOOLCHAIN;
  const empty = mkdtempSync(join(tmpdir(), 'forma-no-java-'));
  t.after(() => {
    if (previous === undefined) delete process.env.FORMA_TOOLCHAIN;
    else process.env.FORMA_TOOLCHAIN = previous;
    rmdirSync(empty);
  });
  process.env.FORMA_TOOLCHAIN = empty;
  for (const question of [tlc, alloy]) {
    assert.doesNotThrow(() => validateJava(question, files));
    await assert.rejects(runJava(question, files), /the toolchain has no/);
  }
  await assert.rejects(runJava({ ...alloy, operation: 'check' }, files), /check labelled Stop/);
});

test('one specification, one requested invariant and literal assignments to declared constants', () => {
  const validate = (text) => validateJava(tlc, { ...files, 'up.cfg': text });
  assert.doesNotThrow(() => validate(config.replace('CONSTANTS ', 'CONSTANTS\n').replaceAll('\n', '\r\n') +
    '\\* INVARIANT InitiallyFalse\n'));
  for (const text of [
    config.replace('INVARIANT Safe', '\\* INVARIANT Safe'), config.replace('SPECIFICATION Spec', ''),
    config.replace('SPECIFICATION Spec', 'SPECIFICATION Unknown'), config.replace('Safe', 'Safe InitiallyFalse'),
    config.replace('Safe', 'Safe\nInitiallyFalse'), config.replace('TRUE', 'Enabled'), config.replace('2', '-1'),
    config.replace('2', '2147483648'), config.replace('Enabled = TRUE', ''), config.replace('FALSE', 'yes'),
    ...['SPECIFICATION Spec', 'INVARIANT Safe', 'INVARIANT InitiallyFalse', 'INVARIANTS Safe',
      'CHECK_DEADLOCK TRUE', 'PROPERTY Safe', 'CONSTRAINT Safe', 'SYMMETRY Step', 'VIEW n', 'INIT Init',
      'CONSTANT Enabled = TRUE', 'CONSTANT Unused = 1', 'CONSTANT Step = FALSE', 'CONSTANT Safe <- InitiallyFalse',
    ].map((line) => config + line),
  ]) assert.throws(() => validate(text), Error, text);
  // A keyword after INVARIANT can start another directive, leaving TLC with no invariant at all.
  for (const target of ['PROPERTIES', 'TRUE', 'CHECK_DEADLOCK']) {
    assert.throws(() => validateJava({ ...tlc, target }, { ...files, 'up.cfg': config.replace('Safe', target) }), Error);
  }
});

test('only a standalone TLA+ module with the permitted library modules can run', () => {
  const validate = (text) => validateJava(tlc, { ...files, 'Counter.tla': text });
  assert.doesNotThrow(() => validate(counter.replace('Naturals', 'Integers, Sequences, FiniteSets') + '\n\\* INSTANCE Other'));
  for (const text of [
    counter.replace('Counter', 'Another'), counter.replace('Naturals', 'TLC'),
    counter.replace('Naturals', 'Naturals,\n  Other'), counter.replace('Naturals', 'Naturals\nINSTANCE TLC'),
    counter.replace('Naturals', 'Naturals\nAlias == INSTANCE Other'), counter.replace('Safe ==', 'Missing =='),
    counter + '\nCONSTANT Extra\n====', counter.replace('Naturals', 'Naturals, (* hidden *) TLC'),
    counter.replace('Safe ==', '\\* Safe =='), counter.replace('Naturals', 'Naturals (* unclosed'),
  ]) assert.throws(() => validate(text), Error);
});

test('every Alloy command has its own explicit label, comments and strings cannot supply one', () => {
  const validate = (text) => validateJava(alloy, { ...files, 'Choice.als': text });
  assert.doesNotThrow(() => validate(choice + '// Stop: run {}\n-- open foo\n/* Stop: check {} */\n'));
  assert.doesNotThrow(() => validate(choice.replace('Stop: run', 'Stop /* comment */ :\nrun')));
  for (const text of [
    choice + 'Stop: run {} for 3', choice + 'Stop: check Lit for 3', choice + 'run {}',
    choice + 'check RedOnly', choice.replace('Green:', ''), choice.replace('Stop:', '// Stop:\n'),
    choice.replace('Stop:', '/* Stop: */'), 'pred LooksRight { "Stop: run" = "Stop: run" }',
    choice.replace('module Choice', 'module Choice\nopen util/ordering[Colour]'),
    choice + '/* missing end', choice + '/* outer /* inner */ */', choice + 'pred Bad { "open }',
    choice + '// comment\u2028Stop: run {} for 2',
  ]) assert.throws(() => validate(text), Error, text);
});

function checkResult(result, question, expected) {
  assert.equal(result.outcome, expected, result.detail);
  assert.equal(result.version, ENGINE_VERSIONS[question.engine].engine.version);
  assert.ok(result.detail.includes(question.target));
  for (const key of ['target', 'operation', 'scope', 'assumptions', 'limits']) {
    assert.deepEqual(result.native[key], question[key]);
  }
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
}

test('TLC retains the exact violation and printed trace, or a completed nonempty search', external, async () => {
  // A sibling shadowing the standard module must stay outside this run.
  const result = await runJava(tlc, { ...files, 'Naturals.tla': 'invalid module' });
  checkResult(result, tlc, 'counterexample');
  assert.equal(result.native.violated, 'Safe');
  assert.equal(result.native.config, 'up.cfg');
  assert.deepEqual(result.steps.map((step) => step.values.n), ['0', '1', '2']);
  assert.equal(result.steps.at(-1).label, 'Step');
  assert.deepEqual(result.steps.map((step) => step.values), result.native.trace.states.map((state) => state.values));

  const initial = { ...tlc, target: 'InitiallyFalse' };
  const first = await runJava(initial, { ...files, 'up.cfg': config.replace('Safe', initial.target) });
  checkResult(first, initial, 'counterexample');
  assert.deepEqual(first.steps, [{ label: 'Initial predicate', values: { n: '0' } }]);

  const stopped = { ...tlc, config: 'down.cfg' };
  const none = await runJava(stopped, files);
  checkResult(none, stopped, 'no-counterexample');
  assert.equal(none.native.distinct, 1);
  assert.deepEqual(none.steps, []);
});

test('TLC cannot clear an invariant on an empty search, a deadlock or a model error', external, async () => {
  const empty = await runJava(tlc, { ...files, 'Counter.tla': counter.replace('n = 0', 'n \\in {}') });
  checkResult(empty, tlc, 'inconclusive');
  assert.equal(empty.native.distinct, 0);
  const dead = await runJava(tlc, { ...files, 'up.cfg': config.replace('FALSE', 'TRUE').replace('Ceiling = 2', 'Ceiling = 1') });
  checkResult(dead, tlc, 'inconclusive');
  assert.match(dead.detail, /deadlock/i);
  await assert.rejects(runJava(tlc, { ...files, 'Counter.tla': counter.replace('Safe == n < 2', "Safe == n' < 2") }), /state predicate/);
});

test('Alloy distinguishes an instance of run from an instance of check, and both kinds of absence', external, async () => {
  for (const [target, operation, outcome] of [
    ['Stop', 'run', 'witness'], ['Green', 'run', 'no-witness'],
    ['CanChange', 'check', 'counterexample'], ['AlwaysLit', 'check', 'no-counterexample'],
  ]) {
    const q = { ...alloy, operation, target };
    const result = await runJava(q, files);
    checkResult(result, q, outcome);
    assert.equal(result.native.type, operation);
    assert.equal(result.native.measures.scope, 2);
    assert.equal(result.native.sat, !outcome.startsWith('no-'));
    if (result.native.sat) {
      assert.deepEqual(result.steps[0].values, result.native.states[0].values);
      assert.deepEqual(result.steps[0].values['Signal$0'].light, [[target === 'Stop' ? 'Red$0' : 'Blue$0']]);
    } else assert.deepEqual(result.steps, []);
  }
  await assert.rejects(runJava(alloy, { ...files, 'Choice.als': choice.replace('one Colour', 'one Missing') }), /Missing|error/i);
});

test('Alloy retains temporal states, the loop and actual bounds separately from the stated scope', external, async () => {
  const source = `module Choice
sig Switch { var on: set Switch }
fact { no on }
Changes: run { eventually some on } for 2 but exactly 1 Switch, 5 Int, 1..4 steps
`;
  const q = { ...alloy, target: 'Changes' };
  const result = await runJava(q, { ...files, 'Choice.als': source });
  checkResult(result, q, 'witness');
  assert.deepEqual(result.native.measures, { scope: 2, scopes: ['exactly 1 Switch'], steps: 4, stepsFrom: 1, bitwidth: 5 });
  assert.ok(result.native.loopBack >= 0 && result.native.loopBack < result.steps.length);
  assert.deepEqual(result.steps.map((step) => step.values), result.native.states.map((state) => state.values));
  assert.deepEqual(result.steps[0].values['Switch$0'].on, []);
  assert.ok(result.steps.some((step) => step.values['Switch$0'].on.length > 0));
});

test('Alloy keeps a zero bound distinct from a default', external, async () => {
  const source = 'sig A {}\nStop: run { some A }';
  const empty = await runJava(alloy, { 'Choice.als': source + ' for 0' });
  checkResult(empty, alloy, 'no-witness');
  assert.equal(empty.native.measures.scope, 0);
  const defaults = await runJava(alloy, { 'Choice.als': source });
  checkResult(defaults, alloy, 'witness');
  assert.equal(defaults.native.measures.scope, null);
});
