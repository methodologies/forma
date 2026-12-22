import { fingerprint, sortedBy } from './json.mjs';

// A reviewed comparison can outlive the full result. Its address still
// belongs to that result, even in a copy held by a finding.
export function reservedRunNames(findings, reviews) {
  const names = new Set();
  function note(review) {
    if (!review) return;
    if (review.run) names.add(review.run);
    for (const ref of review.compared ?? []) names.add(ref.run);
  }
  for (const review of reviews) note(review);
  for (const f of findings) {
    note(f.confirmation);
    for (const pin of [...f.pins, ...(f.confirmation?.pins ?? [])]) {
      names.add(pin.run);
      note(pin.review);
      note(pin.fieldReview);
    }
  }
  return names;
}

// Changes with the same printed reason can start from different versions
// of a file. Compare both sides of each dependency, including absence. The
// result names one edit, so that several experiments can share a judgement.
export function sharedChange(before, after, reasons) {
  if (before.experiment !== after.experiment) return;
  const edits = [];
  for (const key of ['models', 'subjects', 'structure', 'account', 'watched']) {
    const entries = (basis) => new Map((basis[key] ?? []).map((v) => [v.ref ?? v.path, v.hash]));
    const a = entries(before), b = entries(after);
    const keys = sortedBy(new Set([...a.keys(), ...b.keys()]));
    for (const id of keys) if (a.get(id) !== b.get(id)) edits.push([key, id, a.get(id), b.get(id)]);
    // An order change among retained dependencies can carry meaning too.
    const left = [...a.keys()].filter((id) => b.has(id));
    const right = [...b.keys()].filter((id) => a.has(id));
    if (left.some((id, i) => id !== right[i])) return;
  }
  // A reason outside these lists belongs to one experiment alone.
  return edits.length && edits.length === reasons.length ? fingerprint(edits).slice(0, 12) : undefined;
}

export function sharedReviews(theory) {
  const groups = new Map();
  const unmatched = new Set(theory.review.filter((r) => r.kind === 'review').map((r) => r.id));
  for (const q of theory.experiments) {
    if (unmatched.has(q.id) || q.state !== 'review' || !q.change || !q.asExpected || q.observationSince || q.recordedAt || q.parallel) continue;
    if (!groups.has(q.change)) groups.set(q.change, { theory: theory.key, experiments: [], reasons: q.reasons });
    const group = groups.get(q.change);
    group.experiments.push(q.id);
    if (q.recorder) (group.recorders ??= []).push(q.id);
  }
  return [...groups.values()].filter((g) => g.experiments.length > 1);
}
