// Names are addresses. Only an observed predecessor establishes order.
// A clock or a lexical sort cannot resolve competing saves on two branches.
import { compare, sortedBy } from './json.mjs';

const named = (id) => typeof id === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(id);

export function runName(id) {
  if (!named(id)) throw new Error('Give this result a name with --name NAME, such as --name lost-reply. ' +
    'Start with a lower-case letter and use letters, digits or hyphens (64 characters at most). Use trial to leave no record.');
  return id;
}

export function runSelector(value) {
  if (!named(value)) throw new Error('Give the saved run name. See forma runs THEORY.');
  return value;
}

export function validAddress(record) {
  const { id, after, keep } = record;
  return named(id) && (keep === undefined || (typeof keep === 'string' && keep.trim().length > 0)) &&
    Array.isArray(after) && after.every((digest, i) => typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest) &&
      digest !== record.digest && (!i || after[i - 1] < digest));
}

export function selectRun(runs, selector) {
  const name = runSelector(selector);
  return runs.find((r) => r.id === name);
}

// The digest list covers every run present at the start of a save. A
// pruned file need not be kept to connect two surviving observations.
const seen = new WeakMap();
function observed(run) {
  if (!seen.has(run)) seen.set(run, new Set(run.after));
  return seen.get(run);
}

export function precedes(earlier, later) {
  return observed(later).has(earlier.digest);
}

export function independent(runs) {
  return runs.filter((r) => !runs.some((other) => precedes(r, other)));
}

export function ordered(runs) {
  const pending = new Map();
  const next = new Map();
  for (const r of runs) next.set(r, []);
  for (const r of runs) {
    const prior = runs.filter((p) => precedes(p, r));
    pending.set(r, prior.length);
    for (const earlier of prior) next.get(earlier).push(r);
  }
  const ready = sortedBy(runs.filter((r) => !pending.get(r)), (r) => r.id);
  const result = [];
  while (ready.length) {
    const r = ready.shift();
    result.push(r);
    for (const child of next.get(r)) {
      pending.set(child, pending.get(child) - 1);
      if (!pending.get(child)) ready.push(child);
    }
    ready.sort((a, b) => compare(a.id, b.id));
  }
  if (result.length !== runs.length) throw new Error('Cyclic run ancestry. Restore the original files.');
  return result;
}
