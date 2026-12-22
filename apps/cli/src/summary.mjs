import { posix } from 'node:path';
import { theoryLabel } from '../../../library/src/browse.mjs';
import { section } from '../../../library/src/layout.mjs';
import { candidates, cutBy, found, unfollowed, wordless } from '../../../library/src/wording.mjs';

// An author's text can run over several lines. Its later lines stand deeper
// than any detail below them, or they would look like one.
export const indent = (text, margin = '      ') => text.replaceAll('\n', '\n' + margin);

// A condition and the event that would break it belong on one line, so
// neither can be copied into a report without the other.
export function assumptionLines(assumptions = [], owner, then = '') {
  return assumptions.map(({ name, theory, statement = wordless, failsWhen, refersTo, title = wordless }) =>
    'Assumes' + then + ' · ' + (theory && theory !== owner ? theoryLabel(theory) + ' · ' : '') + name + ' · ' + indent(statement) +
      (failsWhen ? '\n    Fails when · ' + indent(failsWhen) : '') + (refersTo ? '\n    Stands for · ' + title + ' · ' + refersTo : ''));
}

// What somebody takes for granted, and a doubt where the declaration cannot
// be followed to its end.
export const takenLines = ({ assumptions, incomplete }, owner, then = '') =>
  [...assumptionLines(assumptions, owner, then), ...(incomplete ? ['Assumes' + then + ' · ' + unfollowed] : [])];

// An Intent collection at the root of the project needs no name.
export const collection = (root) => root === '.' ? '' : root + ' · ';

// Conditions have scopes. Consolidate only identical lines and say
// exactly which experiments they qualify, including those without a run.
export function conditions(experiments, owner, all = 'All experiments here', then = '') {
  const lines = new Map();
  const add = (q, text) => {
    if (!lines.has(text)) lines.set(text, new Set());
    lines.get(text).add(q.id);
  };
  for (const q of experiments) {
    add(q, 'Scope' + then + ' · ' + indent(q.scope));
    for (const line of takenLines(q, owner, then)) add(q, line);
    for (const s of q.limits ?? []) add(q, 'Limit' + then + ' · ' + indent(s));
  }
  const groups = Map.groupBy(lines, ([, ids]) => ids.size === experiments.length ?
    all : [...ids].join(', '));
  // What holds for all of them comes first. Below the name of one it would
  // look like a part of that one.
  return [...groups].sort(([a], [b]) => (b === all) - (a === all)).flatMap(([heading, rows]) =>
    ['', heading, ...rows.map(([text]) => '  ' + text)]);
}

export function dependencies(link) {
  return (link.records ?? []).map(({ id, file, linkedFile }) =>
    '  Relies on · ' + id + (file ? ' · ' + file : '') +
      (linkedFile && linkedFile !== file ? ' · At linking · ' + linkedFile : ''));
}

export function checkOrigin({ root, check, context, problem }) {
  const collection = root === '.' ? 'Project root' : root;
  const lines = [collection + ' · ' + check];
  if (!context) return [...lines, problem];
  const { check: said, owner, method, tests } = context;
  return [...lines, indent(said.claim), ...[['Holds when', said.holdsWhen], ['Fails when', said.failsWhen], ['Limits', said.limits]]
    .filter(([, words]) => words).map(([label, words]) => '  ' + label + ' · ' + indent(words)),
    'Intent · ' + posix.join(root, owner.file) + ' · ' + method,
    ...(tests.length ? ['Tests named by Intent · results outside this handoff',
      ...tests.map((t) => '  ' + posix.join(root, t.path) + ' · ' + t.test + ' · ' + t.by)] : [])];
}

// A group of Checks can share one limit. Keep their identities and
// links distinct so the scope of that limit stays unambiguous.
export function connections(links) {
  if (!links.length) return [];
  const groups = Map.groupBy(links, (l) => JSON.stringify([l.root, l.limits, l.records]));
  return ['', 'Intent Checks', ...[...groups.values()].flatMap((group) => [
    ...group.map((l) => '  ' + collection(l.root) + l.check + ' [' + l.state + '] · ' + l.experiments.join(', ')),
    ...dependencies(group[0]).map((line) => '  ' + line),
    '    ' + (group.length > 1 ? 'Shared limit' : 'Limit') + ' · ' + indent(group[0].limits),
  ])];
}

const headings = { analysis: 'Analysis', refinements: 'Refinement', conformance: 'Conformance' };
const operation = { trace: 'recording', test: 'drive test', check: 'check', refine: 'refinement', prove: 'proof' };

function refutation(q) {
  return q.outcome === 'diverges' || q.outcome === 'counterexample';
}

// A list of properties beside the outcome does not say which one broke. `word`
// then names it.
export function reportedOutcome(q, word = q.outcome) {
  const expected = q.state === undefined ? q.asExpected : q.state === 'current';
  const outcome = expected && refutation(q) ? word + ' · as expected' : word;
  return q.violation ? outcome + ' · violates ' + q.violation : outcome;
}

// The run that is shown says "as expected" about today's expectation. A
// reader of the list has to learn that it once said the opposite.
const earlier = (q) => [...(q.expectedBefore ?? []).map((v) => 'expectation changed since run ' + v.run),
  ...(q.disagreements ?? []).map((v) => found(v) + ' in run ' + v.run), ...(q.moved ? ['failure moved since run ' + q.moved.run] : [])];

function row(q) {
  const what = q.program ? operation[q.operation] + ' of ' + q.program : operation[q.operation];
  const state = [q.state, reportedOutcome(q), cutBy(q.restrictions), q.peakCandidates !== undefined && candidates(q.peakCandidates), q.run && 'run ' + q.run, q.recordedAt && 'recorded at ' + q.recordedAt, q.previous && 'previous ' + q.previous, ...earlier(q)].filter(Boolean);
  const role = q.control ? q.control.kind + ' for ' + q.control.for : q.represents;
  return '  ' + [q.id, what, role, ...state].filter(Boolean).join(' · ');
}

export function results(experiments, read) {
  const groups = Map.groupBy(experiments, (q) => section(q.operation));
  return Object.entries(headings).flatMap(([section, title]) => {
    const group = groups.get(section);
    if (!group) return [];
    const example = group.find((q) => q.state !== 'current') ??
      group.find(refutation) ?? group[0];
    return ['', title, ...group.map(row), '  Inspect · ' + read + ' ' + example.id];
  });
}
