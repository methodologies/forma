// Curation affects what a reader sees. It never changes a sealed record.
// Decide at run granularity: retaining one experiment retains the batch.
import { prose } from '../definition.mjs';
import { sameExecution } from '../inputs.mjs';
import { records, requireThat as check } from '../project.mjs';
import { precedes } from './runs.mjs';
import { signature } from './history.mjs';

// Later decisions to keep a result refer to the exact original bytes.
// Give readers the same reason whether it was written at save time or later.
export function contrasts(theory, runs) {
  const all = new Map(runs.map((r) => [r.id, r]));
  const reasons = new Map();
  for (const r of runs) if (r.keep) reasons.set(r.id, { run: r.id, digest: r.digest, because: r.keep });
  for (const note of records(theory, 'contrasts')) {
    const path = theory.key + '/contrasts/' + note.id + '.json';
    const run = all.get(note.id);
    check(run && run.digest === note.runDigest, `Missing or different run for ${path}. Restore the matching pair from Git. ` +
      'If a merge kept the other run, leave this unmatched reason with its original run in Git and remove it from the merge.');
    check(!run.keep, `Two reasons for ${path}. Restore the original records.`);
    reasons.set(note.id, { run: run.id, digest: run.digest, because: prose(note.because, path), noteDigest: note.digest });
  }
  return reasons;
}

export function retention(theory, reviews, release) {
  const { experiments, findings, runs } = theory;
  const reasons = new Map(runs.map((r) => [r.id, new Set()]));
  const keep = (id, why) => reasons.get(id)?.add(why);
  // These stay only for what they show, so their author can let them go. The
  // preview has to say what goes with them.
  const released = new Map();
  const show = (id, why) => id === release ? released.set(id, [...released.get(id) ?? [], why]) : keep(id, why);
  const byDigest = new Map(runs.map((r) => [r.digest, r]));
  const result = (pin) => {
    const run = byDigest.get(pin?.digest);
    if (run && run.id === pin.run) return run.answers.find((a) => a.id === pin.id);
  };
  for (const { run, because } of theory.contrasts) if (run !== release) keep(run, 'Contrast · ' + because);
  for (const q of experiments) {
    if (q.run) keep(q.run, 'Result for ' + q.id);
    if (q.previous) keep(q.previous, 'Previous result for ' + q.id);
    if (q.observationSince) keep(q.observationSince, 'Observed fields changed for ' + q.id);
    for (const id of q.parallel ?? []) keep(id, 'Parallel result for ' + q.id);
    for (const { run } of q.expectedBefore ?? []) show(run, 'Unexpected before the expectation of ' + q.id + ' changed');
    for (const { run } of q.disagreements ?? []) show(run, 'Another outcome for the inputs of ' + q.id);
    if (q.moved) show(q.moved.run, 'Another failure of ' + q.id);
    if (q.state === 'blocked') {
      for (const r of runs) if (r.answers.some((a) => a.id === q.id)) keep(r.id, 'Blocked experiment ' + q.id);
    }
  }
  // A later save can replace a reviewed answer. A review of a trace
  // can still explain which fields were checked on subsequent runs.
  const byId = new Map(runs.map((r) => [r.id, r]));
  const current = new Map(experiments.map((q) => [q.id, q]));
  const unmatched = [];
  for (const review of reviews.values()) {
    const q = current.get(review.id);
    const before = byId.get(review.run);
    if (!before || before.digest !== review.runDigest || !before.answers.some((a) => a.id === review.id)) {
      // A merge can take the run from one branch and the review from
      // another. Keep both files available until the owner resolves it.
      const { id, run, runDigest } = review;
      const why = 'reviews/' + id + '.json refers to a ' + (before ? 'different' : 'missing') + ' run ' + run + '.';
      unmatched.push({ theory: theory.key, kind: 'review', id, run, runDigest, state: 'blocked', reasons: [why],
        action: 'Restore the matching run and review from Git. If a merge chose the other run, keep this review with its original run in the branch history and remove it from the merge.' });
      keep(run, why);
      continue;
    }
    if (!q) {
      // Losing a declaration alone must never queue a review for deletion.
      if (release !== review.run) keep(review.run, 'Review of removed experiment ' + review.id);
      continue;
    }
    const after = byId.get(q.run);
    const replaced = q.state === 'current' && !q.parallel && !q.fieldReview && after && precedes(before, after);
    if (!replaced) keep(review.run, 'Review of ' + review.id);
  }
  for (const f of findings) {
    // A confirmation already carries the earlier names, digests and
    // verdicts. Keep the whole record if the comparison adds evidence.
    for (const pin of f.confirmation?.pins ?? []) {
      const before = result(pin);
      const after = result(f.pins.find((p) => p.id === pin.id));
      if (!before || !after || signature(before) !== signature(after)) keep(pin.run, 'Earlier basis of ' + f.id);
    }
    for (const pin of f.pins) {
      keep(pin.run, 'Cited by ' + f.id);
      const cited = byDigest.get(pin.digest);
      const basis = result(pin);
      // Even after a source change or a later agreement, preserve the
      // evidence that would reopen the finding on the original inputs.
      for (const r of runs) {
        const answer = r.answers.find((a) => a.id === pin.id);
        if (!answer || r === cited) continue;
        if (!basis) keep(r.id, 'Missing citation in ' + f.id);
        else if (!precedes(r, cited) && sameExecution(basis, answer) &&
            signature(answer) !== signature(basis)) keep(r.id, 'Disagreement with ' + f.id);
      }
    }
  }
  return { reasons, unmatched, released };
}

export function inventory(runs, { reasons, released }, contrasts, reviews, experiments) {
  const declared = new Map(experiments.map((q) => [q.id, q.statement]));
  const notes = Map.groupBy(reviews.values(), (v) => v.run);
  const retained = [], removable = [];
  for (const r of runs) {
    const why = [...reasons.get(r.id)];
    const contrast = contrasts.get(r.id);
    const retired = !why.length && notes.get(r.id)?.map(({ id, digest, because, statement }) => {
      const note = { id, digest, because };
      if (!declared.has(id)) note.experimentRemoved = true;
      else if (statement && declared.get(id) !== statement) note.previousStatement = statement;
      return note;
    });
    (why.length ? retained : removable).push({
      id: r.id, digest: r.digest, at: r.at, ...(contrast && { keep: contrast.because }),
      ...(contrast?.noteDigest && { noteDigest: contrast.noteDigest }),
      ...(retired && { reviews: retired }), ...(released.has(r.id) && { released: released.get(r.id) }),
      results: r.answers.map(({ id, outcome, restrictions }) => ({ id, outcome, ...(restrictions?.length && { restrictions }) })), reasons: why,
    });
  }
  return { retained, removable };
}
