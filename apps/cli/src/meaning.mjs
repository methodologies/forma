import { isDeepStrictEqual } from 'node:util';
import { theoryLabel } from '../../../library/src/browse.mjs';

const lines = (values) => values?.length ? values.join(' · ') : 'none';
const name = (s, owner) => (s.theory && s.theory !== owner ? theoryLabel(s.theory) + ' · ' : '') + s.id;

function terms(subjects, owner) {
  const entries = new Map();
  for (const s of subjects ?? []) {
    const id = name(s, owner);
    entries.set(id, s.meaning);
    if (s.failsWhen) entries.set(id + ' fails when', s.failsWhen);
  }
  return entries;
}

function changes(before, after) {
  const result = [];
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    if (before.get(key) !== after.get(key)) result.push('  ' + key + ' · ' + (after.get(key) ?? 'no longer used'));
  }
  return result;
}

// A confirmation records the new interpretation. It never edits the
// original experiment or the meanings captured with the result.
export function interpretation(theory, current, saved, input) {
  const q = saved ?? current;
  if (!q) return [];
  const owner = input?.models[0].theory ?? theory;
  const meanings = terms(input?.subjects ?? current?.subjects, owner);
  const result = ['', (saved ? 'Scope as run · ' : 'Scope · ') + q.scope,
    ...(q.assumptions ?? []).map((s) => 'Assumes · ' + s), ...q.limits.map((s) => 'Limit · ' + s)];
  if (meanings.size) result.push('', saved ? 'Meanings as run' : 'Meanings',
    ...Array.from(meanings, ([id, meaning]) => '  ' + id + ' · ' + meaning));
  if (!saved || !current) return result;

  const changed = [];
  if (current.statement !== saved.statement) changed.push('  Current statement · ' + current.statement);
  if (current.scope !== saved.scope) changed.push('  Scope · ' + current.scope);
  if (!isDeepStrictEqual(saved.assumptions ?? [], current.assumptions ?? [])) changed.push('  Assumptions · ' + lines(current.assumptions));
  if (!isDeepStrictEqual(saved.limits, current.limits)) changed.push('  Limits · ' + lines(current.limits));
  if (current.subjects) {
    if (current.represents !== input.models[0].represents) changed.push('  Model · ' + (current.represents ?? 'unspecified'));
    if (current.program !== saved.program) changed.push('  Program · ' + (current.program ?? 'unspecified'));
    changed.push(...changes(meanings, terms(current.subjects, theory)));
  }
  if (changed.length) result.push('', 'Current interpretation', ...changed);
  return result;
}
