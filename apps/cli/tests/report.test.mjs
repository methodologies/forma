// What Forma refuses to read past. A report says what Spock found, and the
// lowered model says what the search was about. Either could look
// favourable and mean less, so a form that Forma does not know is no
// answer. Each row changes one thing in material that is read without it.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { inspect } from '../../../library/src/checks/obligations.mjs';
import { events } from '../../../library/src/checks/observations.mjs';
import { readSpock } from '../../../library/src/checks/report.mjs';
import { runSpock } from '../../../library/src/checks/spock.mjs';
import { ordered } from '../../../library/src/record/runs.mjs';
import { rules } from '../../../library/src/view-rules.mjs';
import { print } from '../src/print.mjs';
import { fixture, request } from './fixture.mjs';

const file = 'refunds.spock', target = 'once';
const refused = (part) => new RegExp('^Error: Spock returned a malformed or mismatched ' + part + '\\.$');
const common = { version: 1, spec: file, model: target, seconds: 0.001, unchecked: [], expected: 'ok', expectation_matched: true, passed: true };
const path = [
  { action: null, args: [], state: { refunds: 0 } },
  { action: 'State::refund', args: [1], state: { refunds: 1 } },
];

const checked = (changes) => readSpock({ file, target, operation: 'check' },
  { ...common, outcome: { kind: 'ok' }, distinct: 2, generated: 2, depth: 2, trace: [], ...changes });

test('an outcome with a field Forma does not know is no answer', () => {
  assert.equal(checked({}).outcome, 'no-counterexample');
  assert.throws(() => checked({ outcome: { kind: 'ok', truncated: true } }), refused('check outcome'));
  assert.throws(() => checked({ outcome: { kind: 'ok', name: 'State::at_most_once' } }), refused('check outcome'));
  const broken = { kind: 'invariant', name: 'State::at_most_once' };
  assert.equal(checked({ outcome: broken, trace: path }).outcome, 'counterexample');
  assert.throws(() => checked({ outcome: { ...broken, sampled: true }, trace: path }), refused('check outcome'));
  assert.throws(() => checked({ outcome: { kind: 'invariant' }, trace: path }), refused('check outcome'));
});

test('a witness counts only when Forma knows what kind of witness it is', () => {
  const witness = { name: 'State::can_refund', kind: 'reachability', trace: path };
  assert.equal(checked({ witnesses: [witness] }).outcome, 'witness');
  assert.equal(checked({ witnesses: [{ ...witness, kind: 'fair_reachability' }] }).outcome, 'witness');
  assert.throws(() => checked({ witnesses: [{ ...witness, kind: 'partial_reachability' }] }), refused('witness'));
  assert.throws(() => checked({ witnesses: [witness, { ...witness, name: ' ' }] }), refused('witness'));
  assert.throws(() => checked({ witnesses: witness }), refused('witnesses'));
});

test('a history that contradicts its own outcome is refused', () => {
  const step = { kind: 'step_property', name: 'State::only_once' }, property = { kind: 'property', name: 'State::settles' };
  assert.equal(checked({ outcome: step, trace: path }).outcome, 'counterexample');
  assert.throws(() => checked({ outcome: step, trace: path.slice(0, 1) }), refused('step property trace'));
  assert.equal(checked({ outcome: property, trace: path, trace_kind: 'branching_prefix' }).outcome, 'counterexample');
  assert.throws(() => checked({ outcome: property, trace: path, trace_kind: 'sampled_prefix' }), refused('trace kind'));
  assert.throws(() => checked({ outcome: step, trace: path, trace_kind: 'branching_prefix' }), refused('trace kind'));
  // A history without an end stays in its last state or goes back to one.
  assert.match(checked({ outcome: property, trace: path, back_to: 1 }).detail, /The last state stutters\.$/);
  assert.throws(() => checked({ outcome: property, trace: path, back_to: 0 }), refused('stutter'));
  assert.match(checked({ outcome: property, trace: path, back_to: 0, back_step: path[1] }).detail, /State::refund\(1\) returns to state 1\.$/);
  assert.throws(() => checked({ outcome: property, trace: path, back_to: 0, back_step: path[0] }), refused('loop action'));
});

test('the words of a tool that could not answer are passed on', () => {
  assert.throws(() => checked({ outcome: { kind: 'error', message: 'The state limit was reached.' } }),
    /^Error: Spock could not answer\. The state limit was reached\.$/);
});

test('each open step of a proof says what it was about', () => {
  const proof = (changes) => readSpock({ file, target, operation: 'prove' },
    { ...common, outcome: { kind: 'failed' }, obligations: 2, proved: 1, failed: 1, unknown: 0, ...changes });
  const failure = { kind: 'step_inductive', label: 'refund keeps the bound', target: 'State::at_most_once', action: 'State::refund', pre: path[0], post: path[1] };
  assert.equal(proof({ failures: [failure] }).outcome, 'inconclusive');
  for (const change of [{ kind: 'sampled' }, { label: '' }, { target: undefined }, { action: 7 }]) {
    assert.throws(() => proof({ failures: [{ ...failure, ...change }] }), refused('failed obligation'), JSON.stringify(change));
  }
  assert.throws(() => proof({ failures: [{ ...failure, post: { ...path[1], state: null } }] }), refused('proof state'));
  const open = { outcome: { kind: 'unknown' }, failed: 0, unknown: 1 }, pending = { kind: 'step_inductive', label: 'refund keeps the bound', reason: 'timeout' };
  assert.match(proof({ ...open, unknowns: [pending] }).detail, /\(timeout\)\.$/);
  assert.throws(() => proof({ ...open, unknowns: [{ ...pending, reason: undefined }] }), refused('unknown obligation'));
});

const source = 'const LIMIT: Nat = 3;\n';
const lowered = `Program {
    files: [
        "refunds.spock",
    ],
    types: [],
    consts: [
        Const {
            name: "LIMIT",
            value: Some(
                Expr {
                    span: Span {
                        file: 0,
                        lo: 19,
                        hi: 20,
                    },
                },
            ),
        },
    ],
    fns: [],
    actions: [],
    traits: [],
    model: Model {
        name: "once",
        assumptions: [],
        invariants: [],
        inductive: [],
        step_properties: [],
        constraints: [],
        step_constraints: [],
        properties: [
            Property {
                name: "State::settles",
                formula: Eventually(
                    State(
                        True,
                    ),
                ),
            },
        ],
        fairness: [],
        symmetry: [],
        view: None,
        deadlock: false,
        terminal: None,
    },
}
`;
// Replace one thing that is there once, or the row would test nothing.
const reading = (from, to) => {
  assert.equal(lowered.split(from).length, 2, from);
  return inspect(lowered.replace(from, () => to), { experiment: { operation: 'check', target }, models: [{ file, source }] });
};
const unread = (part) => new RegExp('^Error: Cannot read the lowered Spock ' + part + '\\. Check the Spock 0\\.18\\.0 installation\\.$');

test('a lowered model with a field Forma does not know is never searched', () => {
  assert.deepEqual(reading('"once"', '"once"'), {
    properties: [{ kind: 'liveness · eventually', name: 'State::settles' }], fairness: [], restrictions: [], constants: [{ name: 'LIMIT', value: '3' }],
  });
  // It could be another way to end a search early, and would read as none.
  for (const field of ['skipped_states: [\n            FnId(\n                0,\n            ),\n        ]', 'sampling: true']) {
    assert.throws(() => reading('        view: None,\n', '        view: None,\n        ' + field + ',\n'), unread('model fields'), field);
  }
});

test('a lowered model that lost its form is refused at the part that lost it', () => {
  for (const [part, from, to] of [
    ['list', '        "refunds.spock",', '            "refunds.spock",'],
    ['name', '"State::settles"', 'State::settles'],
    ['temporal formula', /formula: [\s\S]*?\n {16}\)/.exec(lowered)[0], 'formula: Eventually'],
    ['source position', 'hi: 20', 'hi: 19'],
    ['source position', 'file: 0', 'file: 1'],
  ]) assert.throws(() => reading(from, to), unread(part), part + ' · ' + to);
});

test('a recording that cannot be read is refused at its line, with the reason', () => {
  assert.deepEqual(events('{"state":{"v":0}}\n\n{"state":{"v":1}}\n').map((row) => row.line), [1, 3]);
  assert.throws(() => events('{"state":{"v":0}}\n{"state":'), /^Error: Observation line 2 needs one JSON object\. Give each field only once\.$/);
  assert.throws(() => events('{"state":{"v":0}}\n{"state":{"v":1e400}}'), /^Error: Observation line 2 holds a number Forma cannot keep exactly\.$/);
});

test('a recorder that breaks off is no shorter recording', async (t) => {
  const { define, doIt, write } = fixture(t), observe = () => doIt('observe', 'count', 'steps', '--allow-exec');
  define('forma/count', [request('steps', 'trace', { trace: 'conformance/steps.ndjson', observes: ['v'], recorder: { runtime: 'node', entry: 'src/record.mjs' } })]);
  const first = 'console.log(JSON.stringify({ state: { v: 0 } }));\n';
  write('src/record.mjs', first);
  assert.equal((await observe()).recordings[0].steps, 1);
  write('src/record.mjs', first + "console.error('The camera went off.');\nprocess.exitCode = 3;\n");
  await assert.rejects(observe(), /^Error: Recorder failed\. The camera went off\.$/);
});

test('a tool that nobody may run is refused before it is tried', async (t) => {
  const { root } = fixture(t), outside = fixture(t), { FORMA_SPOCK } = process.env;
  t.after(() => { if (FORMA_SPOCK === undefined) delete process.env.FORMA_SPOCK; else process.env.FORMA_SPOCK = FORMA_SPOCK; });
  outside.write('spock', '#!/bin/sh\n');
  process.env.FORMA_SPOCK = join(outside.root, 'spock');
  await assert.rejects(runSpock(root, root, { experiment: { operation: 'check' } }), /^Error: Set FORMA_SPOCK to the absolute path of a trusted executable outside the project\. It holds “.*\/spock”\.$/);
});

// The rest is about files of the project and about the command itself.
test('a command without a text view says so', () => {
  assert.throws(() => print('nonsense', {}), /^Error: No text view for nonsense$/);
});

test('a view says what it groups, and leaves the name of the rest alone', () => {
  const grouped = (groups) => rules({ format: 1, views: { Work: { groups } } });
  assert.deepEqual(grouped({ Now: ['delivery'] }).views, { Work: { groups: { Now: ['delivery'] } } });
  assert.throws(() => rules({ format: 1, groupBy: [] }), /^Error: Expected an object\.$/);
  assert.throws(() => rules({ format: 1, views: {} }), /^Error: Give views at least one named group\.$/);
  assert.throws(() => grouped({}), /^Error: Give Work at least one named group\.$/);
  assert.throws(() => grouped({ 'Other theories': ['delivery'] }), /^Error: Leave “Other theories” for new theories in Work\.$/);
});

test('runs that each came after the other have no order', () => {
  const run = (id, ...after) => ({ id, digest: id, after });
  assert.deepEqual(ordered([run('c', 'a', 'b'), run('b', 'a'), run('a')]).map((r) => r.id), ['a', 'b', 'c']);
  assert.throws(() => ordered([run('a', 'b'), run('b', 'a'), run('c')]), /^Error: Cyclic run ancestry\. Restore the original files\.$/);
});
