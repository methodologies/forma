import { posix } from 'node:path';
import { theoryLabel } from '../../../library/src/browse.mjs';
import { section } from '../../../library/src/layout.mjs';

// Conditions have scopes. Consolidate only identical lines and say
// exactly which experiments they qualify, including those without a run.
export function conditions(experiments, owner) {
  const lines = new Map();
  const add = (q, text) => {
    if (!lines.has(text)) lines.set(text, new Set());
    lines.get(text).add(q.id);
  };
  for (const q of experiments) {
    add(q, 'Scope · ' + q.scope);
    for (const s of q.assumptions ?? []) add(q, 'Assumes · ' + s);
    for (const s of q.subjects ?? []) {
      if (!s.id.startsWith('premise:')) continue;
      const name = s.theory && s.theory !== owner ? theoryLabel(s.theory) + ' · ' : '';
      add(q, name + s.id + ' · ' + s.meaning);
    }
    for (const s of q.limits ?? []) add(q, 'Limit · ' + s);
  }
  const groups = Map.groupBy(lines, ([, ids]) => ids.size === experiments.length ?
    'All experiments here' : [...ids].join(', '));
  return [...groups].flatMap(([heading, rows]) => ['', heading, ...rows.map(([text]) => '  ' + text)]);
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
  const { owner, method, tests } = context;
  return [...lines, context.check.claim,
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
    ...group.map((l) => '  ' + l.root + ' · ' + l.check + ' [' + l.state + '] · ' + l.experiments.join(', ')),
    ...dependencies(group[0]).map((line) => '  ' + line),
    '    ' + (group.length > 1 ? 'Shared limit' : 'Limit') + ' · ' + group[0].limits,
  ])];
}

const headings = { analysis: 'Analysis', refinements: 'Refinement', conformance: 'Conformance' };
const operation = { trace: 'recording', test: 'drive test', check: 'check', refine: 'refinement', prove: 'proof' };

function refutation(q) {
  return q.outcome === 'diverges' || q.outcome === 'counterexample';
}

export function reportedOutcome(q) {
  const expected = q.state === undefined ? q.asExpected : q.state === 'current';
  const outcome = expected && refutation(q) ? q.outcome + ' · as expected' : q.outcome;
  return q.violation ? outcome + ' · violates ' + q.violation : outcome;
}

function row(q) {
  const what = q.program ? operation[q.operation] + ' of ' + q.program : operation[q.operation];
  const state = [q.state, reportedOutcome(q), q.peakCandidates !== undefined && 'Peak candidate states at a step · ' + q.peakCandidates, q.run && 'run ' + q.run, q.previous && 'previous ' + q.previous].filter(Boolean);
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
