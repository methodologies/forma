// A result settles some of its properties and leaves others open. Every
// list has to keep the two apart. See spec/evidence.md#runs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { print } from '../src/print.mjs';
import { fixture, native, request } from './fixture.mjs';

const solver = { skip: !(process.env.FORMA_SPOCK && process.env.FORMA_Z3) && 'Set FORMA_SPOCK and FORMA_Z3 to test proofs.' };
const file = 'designs/count.spock', folder = 'forma/count';
const head = `const LIMIT: Nat;
fn enough() -> Bool { LIMIT >= 2 }
fn spare() -> Bool { LIMIT <= 9 }
struct State { v: Nat, w: Nat, }
impl State {
    action init() -> State { State { v: 0, w: 0 } }
    action inc(self) -> State { require self.v < 3; Self { v: self.v + 1, w: self.w + self.v } }
    action above() -> State { let v = one_of(3..LIMIT); State { v, w: 0 } }
    fn safe(self) -> Bool { self.v <= 3 }
    fn never_two(self) -> Bool { self.v != 2 }
    fn small(self) -> Bool { self.w <= 3 }
    fn grows(self, next: State) -> Bool { self.v <= next.v }
    fn shrinks(self, next: State) -> Bool { next.v <= self.v }
    fn recovers() -> Temporal { always(possibly(fn(s: State) { s.v == 3 })) }
    fn retried() -> Temporal { possibly(fn(s: State) { s.v == 1 }) }
    fn lost() -> Temporal { possibly(fn(s: State) { s.v == 9 }) }
    fn late() -> Temporal { possibly(fn(s: State) { s.v == 2 }) }
}
model base { const LIMIT = 3; init = State::init; next = State::inc; deadlock = false; }
`;

async function results(t, models, experiments) {
  const f = fixture(t);
  f.define(folder, experiments, head + models, file);
  await f.doIt('run', 'count', '--name', 'one');
  const show = async (...args) => { const { cmd, result, selection } = await f.run(args); return print(cmd, result, selection); };
  // The names under each of the two headings of an experiment.
  const lists = async (id) => {
    const { checked } = (await f.doIt('read', 'count', id)).result;
    const names = (open) => checked.filter((d) => !d.restricts && !!d.undecided === open).map((d) => d.name.replace('State::', ''));
    return { checked: names(false), open: names(true) };
  };
  return { ...f, show, lists };
}
const ask = (target, operation = 'check', other = {}) => request(target.replaceAll('_', '-'), operation, { target, ...other });

test('a property that was judged before a false one about the future stays decided', native, async (t) => {
  const { show, lists } = await results(t, 'model three { ..base; invariants = [State::safe]; properties = [State::recovers, State::retried, State::lost, State::late]; }\n',
    [ask('three', 'check', { expect: 'counterexample' })]);
  assert.deepEqual(await lists('three'), { checked: ['safe', 'recovers', 'retried', 'lost'], open: ['late'] });
  assert.match(await show('read', 'count', 'three'), /\nNot decided\n  reachability · State::late · /);
});

test('an open step of an induction leaves everything open, and a step beside it only its own property', solver, async (t) => {
  const { show, lists } = await results(t, `model broken { ..base; invariants = [State::safe]; inductive = [State::safe, State::small]; }
model weak { ..base; invariants = [State::small]; inductive = [State::safe]; }
model back { ..base; inductive = [State::safe]; step_properties = [State::grows, State::shrinks]; }
model whole { ..base; inductive = [State::safe]; step_properties = [State::grows]; }
`, ['broken', 'weak', 'back', 'whole'].map((target) => ask(target, 'prove')));
  assert.deepEqual(await lists('broken'), { checked: [], open: ['safe', 'small'] });
  assert.deepEqual(await lists('weak'), { checked: ['safe'], open: ['small'] });
  assert.deepEqual(await lists('back'), { checked: ['safe', 'grows'], open: ['shrinks'] });
  assert.deepEqual(await lists('whole'), { checked: ['safe', 'grows'], open: [] });
  assert.match(await show('read', 'count', 'weak'), /inconclusive · expected proved\n[\s\S]*\nChecked\n  inductive · State::safe · [\s\S]*\nNot decided\n  invariant · State::small · /);
});

test('a failed proof shows the states around the step, and whether a history leads there', solver, async (t) => {
  const { doIt, define, run } = fixture(t);
  define(folder, ['start', 'real', 'perhaps', 'beside'].map((target) => ask(target, 'prove')), `struct S { v: Nat, }
impl S {
    action init() -> S { S { v: 0 } }
    action two(self) -> S { S { v: self.v + 2 } }
    fn begun(self) -> Bool { self.v > 0 }
    fn not_four(self) -> Bool { self.v != 4 }
    fn not_three(self) -> Bool { self.v != 3 }
    fn whatever(self) -> Bool { self.v >= 0 }
}
model start { init = S::init; next = S::two; invariants = [S::begun]; deadlock = false; }
model real { ..start; invariants = [S::not_four]; }
model perhaps { ..start; invariants = [S::not_three]; }
model beside { ..real; inductive = [S::whatever]; }
`, file);
  const { cmd, result, selection } = await run(['run', 'count', '--name', 'one']);
  const report = print(cmd, result, selection);
  const read = await Promise.all(['start', 'real', 'perhaps', 'beside'].map(async (id) => print('read', await doIt('read', 'count', id))));
  const real = 'so the failure is real.', never = 'The system may never reach it.';
  for (const [i, lines] of [
    ['Failed · S::init#1 establishes S::begun', '  At the start  {"v":0}'],
    ['Failed · S::two preserves S::not_four', '  Before the step  {"v":2}', '    A history of 1 step leads to this state, ' + real, '  After the step  {"v":4}'],
    ['Failed · S::two preserves S::not_three', '  Before the step  {"v":1}', '    No history of up to 6 steps leads to this state. ' + never, '  After the step  {"v":3}'],
    ['Failed · inductive implies S::not_four', '  In this state  {"v":4}', '    A history of 2 steps leads to this state, ' + real],
  ].entries()) {
    const block = '\n' + lines.map((line) => '  ' + line + '\n').join('');
    assert.ok(read[i].includes(block), block + read[i]);
    assert.ok(report.includes(block), block + report);
    // It is no history of the system, and must not pass for one.
    assert.doesNotMatch(read[i], /Trace|Path 1 of/);
  }
});

test('a proof whose constants do not fit its assumptions says that nothing was checked', solver, async (t) => {
  const { show, lists } = await results(t, `model one { ..base; const LIMIT = 1; assumptions = [enough]; inductive = [State::safe]; }
model two { ..base; const LIMIT = 1; assumptions = [spare, enough]; inductive = [State::safe]; }
`, ['one', 'two'].map((target) => ask(target, 'prove')));
  assert.deepEqual(await lists('one'), { checked: [], open: ['safe'] });
  const one = await show('read', 'count', 'one'), two = await show('read', 'count', 'two');
  assert.match(one, /  The constants do not satisfy enough, so nothing was checked · /);
  // Spock does not say which of them it is. Both together do not hold.
  assert.match(two, /  The constants do not satisfy spare together with the other assumptions, so nothing was checked · /);
  assert.match(two, /  The constants do not satisfy enough together with the other assumptions, so nothing was checked · /);
  assert.doesNotMatch(one + two, /were tried/);
});

test('a search without a state decides nothing', native, async (t) => {
  const { doIt, show, lists } = await results(t, 'model empty { ..base; init = State::above; invariants = [State::safe]; }\n', [ask('empty')]);
  const { outcome, native: report } = (await doIt('read', 'count', 'empty')).result.answer;
  assert.deepEqual([outcome, report.outcome.kind, report.distinct], ['inconclusive', 'ok', 0]);
  assert.deepEqual(await lists('empty'), { checked: [], open: ['safe'] });
  assert.match(await show('read', 'count'), /  empty · check · unexpected · inconclusive/);
});

test('a conclusion and a handoff name the property that broke among those that were decided', native, async (t) => {
  const { doIt, show } = await results(t, `model paid { ..base; invariants = [State::safe]; properties = [State::lost]; }
model also { ..base; invariants = [State::safe]; properties = [State::lost]; }
model early { ..base; invariants = [State::safe, State::never_two]; }
model again { ..base; invariants = [State::safe, State::never_two]; }
`, ['paid', 'also', 'early', 'again'].map((target) => ask(target, 'check', { expect: 'counterexample' })));
  await doIt('find', 'count', 'late', '--on', 'paid', '--conclusion', 'It never gets there.', '--because', 'Three is the last count.', '--reopen', 'The limit changes.');
  assert.match(await show('read', 'count', '--finding', 'late'), /\n  paid @ one · counterexample State::lost · as expected · check\n/);
  const handoff = await show('handoff', 'count');
  assert.match(handoff, /\nalso  check also  \[current\]  counterexample State::lost · as expected · run one\n/);
  // A second list with the same properties is shortened. One that was left
  // open in part is not, or its short form would claim a check.
  assert.match(handoff, /\npaid  check[^\n]*\n    Checked · the same properties as also\n/);
  assert.match(handoff, /\nearly  check[^\n]*\n    Not decided · invariant · State::safe\n    Checked · invariant · State::never_two\n/);
});
