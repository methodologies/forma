// Writes and handoffs. All decisions about relevance are explicit and local.
import { existsSync, unlinkSync } from 'node:fs';
import { runSpock, permission } from './checks/spock.mjs';
import { prose, terms } from './definition.mjs';
import { basis, loadTheory, prepare } from './inputs.mjs';
import { accountChecks } from './accounts/context.mjs';
import { system } from './system.mjs';
import { capture, intentChanges, isCheck, linkId, nearest, reliedOnRecords, rootFlag } from './intent.mjs';
import { discover, id, inside, install, locked, records, requireThat as check } from './project.mjs';
import { assessment, evidenceOf, history, reader, reading, runInventory } from './reading.mjs';
import { reservedRunNames, sharedReviews } from './record/review.mjs';
import { contrasts } from './record/retention.mjs';
import { runName, selectRun } from './record/runs.mjs';
import { fingerprint, sortedBy } from './record/json.mjs';
import { pinSources } from './references.mjs';
import { FORMA_VERSION } from './version.mjs';

function available(theory, name) {
  runName(name);
  const runs = history(theory);
  check(!runs.some((r) => r.id === name), 'Run ' + name + ' already exists. Choose a distinct name or use trial.');
  contrasts(theory, runs);
  const reserved = reservedRunNames(records(theory, 'findings'), records(theory, 'reviews'));
  check(!reserved.has(name), 'A reference reserves the name ' + name + '. Restore the missing run or use another name.');
  return sortedBy(runs.map((r) => r.digest));
}

export async function execute(project, theory, selected, { trial = false, variation, allowExec, name, keep } = {}) {
  const after = trial ? null : available(theory, name);
  if (keep !== undefined) prose(keep, '--keep');
  const names = selected.length ? selected : [...loadTheory(theory).experiments.keys()];
  check(names.length === new Set(names).size, 'List each experiment only once.');
  check(names.length === 1 || !(variation?.target || variation?.source), 'Choose one experiment for the trial variation.');
  check(names.length, 'Add an experiment before running Spock. See forma guide model.');
  const inputs = names.map((name) => prepare(project, theory, name, variation));
  check(!inputs.some((i) => i.experiment.operation === 'test') || allowExec, permission);
  const answers = [];
  for (const input of inputs) {
    const { experiment: q } = input;
    try {
      const answer = await runSpock(project.root, theory.owner, input, allowExec);
      answers.push({ id: q.id, basis: basis(input), input, ...answer, ...assessment(q, answer) });
    } catch (error) { throw new Error(`${theory.key} · ${q.id} — ${error.message}`); }
  }
  const data = { build: FORMA_VERSION, answers };
  if (trial) return { theory: theory.key, trial: true, ...data };
  return locked(theory, () => {
    const fresh = discover(project.root, project.area);
    const place = fresh.select(theory.key);
    for (const answer of answers) {
      const current = basis(prepare(fresh, place, answer.id));
      check(answer.basis.interpretation === current.interpretation,
        `Inputs for ${answer.id} changed during execution. No run saved.`);
    }
    // A concurrent, independently named save is a sibling. Only runs
    // actually present before execution may be listed as predecessors.
    available(place, name);
    return install(place, 'runs', name, { ...data, after, ...(keep && { keep }) });
  });
}

export function keepRun(theory, name, because) {
  prose(because, '--because');
  return locked(theory, () => {
    const runs = history(theory);
    const run = selectRun(runs, name);
    check(run, `No run ${name} here. Restore the original file before keeping it.`);
    check(!contrasts(theory, runs).has(name), `Run ${name} already has a reason. See forma runs THEORY.`);
    return install(theory, 'contrasts', run.id, { runDigest: run.digest, because });
  });
}

export function savedRuns(project, theory, { apply, release } = {}) {
  function inspect(p, t) {
    const selection = runInventory(p, t, release);
    if (release) {
      const conflict = selection.unmatched?.find((r) => r.run === release);
      if (conflict) throw new Error(conflict.reasons[0] + ' ' + conflict.action);
      const candidate = selection.removable.find((r) => r.id === release);
      const saved = selection.retained.find((r) => r.id === release);
      check(candidate || saved, 'No run ' + release + ' here.');
      check(candidate, 'Keep ' + release + ' — ' + saved?.reasons.join(', ') + '.');
      selection.removable = [candidate];
    }
    // A preview writes nothing. Bind the copyable command to these
    // exact files, including any separate reasons and superseded reviews.
    const files = sortedBy(selection.removable, (r) => r.id).map(({ id, digest, noteDigest, reviews }) =>
      ({ id, digest, noteDigest, reviews }));
    const plan = fingerprint({ root: p.root, theory: t.key, release, files }).slice(0, 24);
    return { theory: t.key, ...selection, ...(release && { release }), plan };
  }
  if (apply === undefined) return inspect(project, theory);
  return locked(theory, () => {
    // Read under the writer lock, then verify the entire plan against a
    // fresh discovery before touching any of the explicitly eligible files.
    const preview = inspect(project, theory);
    check(apply === preview.plan, 'The plan does not match the current selection. Nothing removed. Run prune without --apply to review the files.');
    const fresh = discover(project.root, project.area);
    const place = fresh.select(theory.key);
    check(fingerprint(preview) === fingerprint(inspect(fresh, place)), 'The evidence changed. Inspect the cleanup again.');
    const paths = preview.removable.flatMap((r) => [
      ...(r.noteDigest ? [inside(place.folder, 'contrasts/' + r.id + '.json')] : []),
      ...(r.reviews ?? []).map((v) => inside(place.folder, 'reviews/' + v.id + '.json')),
      inside(place.folder, 'runs/' + r.id + '.json'),
    ]);
    for (const path of paths) unlinkSync(path);
    return { ...preview, applied: true };
  });
}

function reference(t, { id, run }) {
  const record = t.runs.find((r) => r.id === run);
  const answer = record?.answers.find((a) => a.id === id);
  check(answer, `Restore ${id} in run ${run} before recording this judgement.`);
  return { id, run, digest: record.digest, outcome: answer.outcome };
}

function pinExperiments(t, on, finding) {
  return terms(on, 'experiments', true).map((name) => {
    const q = t.experiments.find((q) => q.id === name);
    check(q?.basis, `Unknown or blocked experiment “${name}”. Read ${t.key} to check its inputs.`);
    if (!finding) return { id: q.id, basis: q.basis };
    check(q.run && ['current', 'unexpected'].includes(q.state),
      `Record a run for ${name} with the current interpretation before using it in a finding.`);
    return { ...reference(t, q), ...(q.confirmation && { review: q.confirmation }),
      ...(q.fieldReview && { fieldReview: q.fieldReview }) };
  });
}

// Only the author decides whether a finding supports or challenges
// a claim. A shared theory or expected failure cannot decide it.
function judgements(t, on, options, previous) {
  const { supports, challenges, clearJudgements } = options;
  check(!clearJudgements || !(supports || challenges), 'Use --clear-judgements on its own.');
  check(!clearJudgements || previous, 'Use --clear-judgements with --replace.');
  const values = supports || challenges || clearJudgements ? options : previous;
  const result = {}, seen = new Set();
  const covered = new Set(t.experiments.filter((q) => on.includes(q.id)).flatMap((q) => q.account?.claims ?? []));
  for (const key of ['supports', 'challenges']) {
    if (!values?.[key]) continue;
    for (const ref of terms(values[key], key, true)) {
      check(!seen.has(ref), 'Choose one relationship to ' + ref + ' in this finding.');
      check(covered.has(ref), 'No selected experiment addresses ' + ref + '. Review the finding and its claims.');
      seen.add(ref);
    }
    result[key] = values[key];
  }
  return result;
}

export function find(project, theory, name, options) {
  return locked(theory, () => {
    const { read, follow } = reader(project);
    const t = read(theory);
    const previous = t.findings.find((f) => f.id === name);
    const exists = !!previous;
    check(!exists || options.replace, `Finding ${name} exists. Read the original and use --replace to reconsider it.`);
    check(!options.replace || exists, `No existing finding ${name} to replace.`);
    const { on, conclusion, because, reopen } = options;
    return install(theory, 'findings', id(name, 'finding ID'), {
      conclusion: prose(conclusion, '--conclusion'), because: prose(because, '--because'), reopen: prose(reopen, '--reopen'),
      pins: pinExperiments(t, on, true), ...judgements(t, on, options, previous),
      ...pinSources(project, follow, t.key + '#' + name, previous, options),
    }, exists);
  });
}

export function link(project, theory, key, options) {
  const { intentRoot, limits, on } = options;
  check(!options.renew || options.because === undefined, 'Choose --renew to keep the reason or --because to replace it.');
  const root = intentRoot ?? nearest(project, theory.owner);
  return locked(theory, () => {
    const t = reading(project, theory);
    const sameCheck = t.links.filter((l) => l.check === key);
    // A newly nested Intent collection must not redirect an edit to an
    // existing connection, even when both collections contain this ID.
    if (!intentRoot && sameCheck.some((l) => l.root !== root)) {
      const choices = [...new Set([...sameCheck.map((l) => l.root), root])];
      throw new Error(`A link to ${key} exists outside the nearest collection. Choose ${choices.map(rootFlag).join(' or ')} for this link.`);
    }
    const saved = sameCheck.find((l) => l.root === root);
    check(!options.renew || saved, `There is no previous link to renew at ${root}. ` +
      'Use --because for a new connection. Check the saved links first and name any dependencies with --relies.');
    const because = options.renew ? saved.because : options.because;
    check(!(options.clearRelies && options.relies), 'Choose --relies or --clear-relies.');
    const relies = options.clearRelies ? [] : options.relies ?? saved?.relies ?? [];
    const context = capture(project, root, key, terms(relies, '--relies'));
    const pins = pinExperiments(t, on, false);
    const record = install(theory, 'links', linkId(root, key), {
      root, check: key, claim: context.check.claim, because: prose(because, '--because'),
      limits: prose(limits, '--limits'), relies, pins, context,
    }, true);
    if (!saved) return { record };
    const removedExperiments = saved.pins.map((p) => p.id).filter((id) => !on.includes(id));
    const removedDependencies = (saved.relies ?? []).filter((id) => !relies.includes(id));
    const previousLimit = saved.limits !== record.limits ? saved.limits : undefined;
    return { record, change: { removedExperiments, removedDependencies, previousLimit } };
  });
}

// Reconsider one named judgement. Never apply the decision to a set of
// dependants implicitly or treat a fresh interpretation as a new execution.
export function confirm(project, theory, kind, selection, { because, by, intentRoot }) {
  const keys = Array.isArray(selection) ? selection : [selection];
  const [key] = keys;
  check(keys.length && new Set(keys).size === keys.length, 'Name each item exactly once.');
  check(keys.length === 1 || kind === 'experiment', 'Confirm one finding or link at a time.');
  check(['experiment', 'finding', 'link'].includes(kind), 'Choose experiment, finding or link.');
  check(!intentRoot || kind === 'link', 'Use --intent-root only with a link.');
  const note = { because: prose(because, '--because'), ...(by !== undefined && { by: prose(by, '--by') }) };
  return locked(theory, () => {
    const { read, follow } = reader(project);
    const t = read(theory);
    if (kind === 'experiment') {
      const records = keys.map((name) => {
        const conflict = t.review.find((r) => r.kind === 'review' && r.id === name);
        if (conflict) throw new Error(conflict.reasons[0] + ' ' + conflict.action);
        const q = t.experiments.find((e) => e.id === name);
        check(q?.run && q.state === 'review', `Only a changed interpretation with matching execution inputs can be confirmed. Read ${name}.`);
        const run = t.runs.find((r) => r.id === q.run);
        return { key: id(name), data: { ...note, run: run.id, runDigest: run.digest,
          interpretation: q.basis.interpretation, changes: q.reasons,
          ...(q.observationSince && { compared: [reference(t, { id: q.id, run: q.observationSince })] }),
          statement: q.statement, scope: q.scope, assumptions: q.assumptions, limits: q.limits } };
      });
      if (keys.length > 1) check(sharedReviews(t).some((group) => keys.every((name) => group.experiments.includes(name))),
        'These experiments need separate judgements. Use review to see shared changes.');
      const reviews = records.map((item) => install(theory, 'reviews', item.key, item.data, true));
      return reviews.length === 1 ? reviews[0] : { theory: t.key, reviews };
    }
    if (kind === 'finding') {
      const f = t.findings.find((item) => item.id === key);
      check(f?.state === 'reopen', `No open review for finding ${key}.`);
      check(f.pins.every((p) => p.available), 'Restore missing evidence before confirming this finding.');
      const pins = pinExperiments(t, f.pins.map((p) => p.id), true);
      check(pins.every((p, i) => p.outcome === f.pins[i].outcome),
        'A cited outcome changed. Revisit the conclusion with forma find --replace.');
      return install(theory, 'findings', id(key), {
        conclusion: f.conclusion, because: f.because, reopen: f.reopen, pins,
        ...judgements(t, pins.map((p) => p.id), {}, f),
        ...pinSources(project, follow, t.key + '#' + key, f, { confirm: true }),
        confirmation: { ...note, previous: f.digest, changes: f.reasons,
          ...(f.disagreements && { compared: f.disagreements.map((p) => reference(t, p)) }),
          pins: f.pins.map(({ available, ...pin }) => pin) },
      }, true);
    }
    const links = t.links.filter((l) => l.check === key && (!intentRoot || l.root === intentRoot));
    check(links.length === 1, links.length ? 'Choose a collection with --intent-root.' : 'No saved link to ' + key);
    const [l] = links;
    check(l.state === 'review', 'This link has no open review.');
    check(l.current && l.context && !intentChanges(l.context, l.current).length,
      'Review the Check and scope. Use forma link --renew if the reason survives, or --because to replace it.');
    const pins = pinExperiments(t, l.pins.map((p) => p.id), false);
    return install(theory, 'links', l.id, { root: l.root, check: key, claim: l.claim, context: l.current,
      because: l.because, limits: l.limits, relies: l.relies, pins,
      confirmation: { ...note, previous: l.digest, changes: l.reasons } }, true);
  });
}

export function unlink(theory, key, root) {
  return locked(theory, () => {
    const candidates = records(theory, 'links').filter((l) => l.check === key && (!root || l.root === root));
    check(candidates.length === 1, candidates.length ? 'Name the collection with --intent-root.' : `No saved link to ${key}.`);
    const [saved] = candidates;
    const path = inside(theory.folder, 'links/' + linkId(saved.root, key) + '.json');
    check(existsSync(path), 'The link has moved.');
    unlinkSync(path);
    return { theory: theory.key, removed: key, root: saved.root };
  });
}

// An ID can be reused by independent collections. Show the other
// addresses without treating their links as evidence for this owner.
export function otherLinks(theories, root, keys) {
  return theories.flatMap((t) => t.links.filter((l) => l.root !== root && keys.has(l.check))
    .map((l) => ({ theory: t.key, root: l.root, check: l.check })));
}

// A contrast is a reason to revisit a saved run, never an additional
// answer to a Check. Keep only the experiment IDs relevant to this link.
function comparisonsFor(t, ids) {
  if (!t.contrasts.length) return [];
  const runs = new Map(t.runs.map((r) => [r.digest, r]));
  return t.contrasts.flatMap(({ run, digest, because }) => {
    const experiments = runs.get(digest).answers.map((a) => a.id).filter((id) => !ids || ids.has(id));
    return experiments.length ? [{ run, digest, because, experiments }] : [];
  });
}

export function related(theories, key, root, { includeContrasts = false } = {}) {
  return theories.flatMap((t) => t.links.filter((l) => l.check === key && (!root || root === l.root)).map((link) => {
    const ids = new Set(link.pins.map((p) => p.id));
    return {
      theory: t.key, root: link.root, relies: link.relies, records: reliedOnRecords(link),
      ...(includeContrasts && { contrasts: comparisonsFor(t, ids) }),
      confirmation: link.confirmation, state: link.state, reasons: link.reasons, because: link.because, limits: link.limits,
      experiments: t.experiments.filter((q) => ids.has(q.id)).map(experimentSummary),
      gaps: t.gaps.filter((v) => v.link === link.id || (v.kind === 'boundary' && ids.has(v.id))),
      findings: t.findings.filter((f) => f.pins.some((p) => ids.has(p.id))).map((f) => ({ id: f.id, state: f.state, conclusion: f.conclusion, from: f.from })),
    };
  }));
}

function experimentSummary(q) {
  const { id, statement, confirmation, fieldReview, operation, model, target, about, program, represents, structure, state, run, outcome, violation, reasons, scope, limits,
    assumptions, properties, fairness, observes, recorder, peakCandidates, mapping, refinement, boundary, recordedAt } = q;
  return { id, statement, ...(q.account && { account: q.account }), confirmation, fieldReview, operation, model, target, about, program, represents, structure, state, run, outcome, violation, reasons, scope, limits,
    assumptions, properties, fairness, observes, recorder, peakCandidates, mapping, refinement, boundary, recordedAt };
}

export function handoff(project, key, root, theories) {
  if (isCheck(key)) {
    root ??= '.';
    const links = related(theories, key, root, { includeContrasts: true });
    const accounts = accountChecks(system(project).accounts, root, project.area).get(key);
    const others = otherLinks(theories, root, new Set([key]));
    let context = null, problem;
    try { context = capture(project, root, key); }
    catch (error) {
      if (!links.length && !accounts) {
        if (!others.length) throw error;
        const flags = [...new Set(others.map((l) => rootFlag(l.root)))];
        throw new Error(error.message + ' This ID has saved links elsewhere. Inspect with ' + flags.join(' or ') + '.');
      }
      problem = error.message;
    }
    return { check: key, root, context, links, otherLinks: others, problem, ...(accounts && { accounts }),
      next: links.length ? 'Inspect each experiment and its limits. Intent alone records how this Check is applied.'
        : accounts ? 'The account names this Check. No experiment link interprets it here.'
        : others.length ? 'No links here. Check the collection before relying on another link with the same ID.'
        : 'Decide whether any part of the Check can be explored with an executable model.' };
  }
  const t = reading(project, project.select(key));
  return {
    theory: t.key, title: t.title, about: t.about, ...(t.account && { account: t.account }), transitions: t.transitions, gaps: t.gaps, experiments: t.experiments.map(experimentSummary),
    findings: t.findings.map(({ id, conclusion, because, reopen, state, reasons, pins, confirmation, from, supports, challenges }) => ({
      id, conclusion, ...(supports && { supports }), ...(challenges && { challenges }), because, reopen, state, reasons, confirmation, from, evidence: pins.map(evidenceOf),
    })),
    contrasts: comparisonsFor(t),
    premises: t.subjects.filter((s) => s.id.startsWith('premise:')),
    checks: t.links.map((link) => {
      const { root, check, claim, state, because, limits, relies, reasons, pins } = link;
      return { root, check, claim, state, because, limits, relies, reasons, records: reliedOnRecords(link),
        experiments: pins.map((p) => p.id) };
    }),
    review: t.review, next: t.review[0]?.action ?? 'Challenge the scope, a premise or a mapping before extending this conclusion.',
  };
}
