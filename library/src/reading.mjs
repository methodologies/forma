// A read is pure with respect to the project. The same reading supplies
// the CLI, Explorer and agent handoff. See spec/evidence.md#review.
import { references } from './references.mjs';
import { gaps } from './gaps.mjs';
import { experimentFile } from './layout.mjs';
import { defaults } from './definition.mjs';
import { capture, intentChanges, linkId, rootFlag } from './intent.mjs';
import { comparison, differences, loadTheory, modelInventory, prepare, refinementBoundary } from './inputs.mjs';
import { commandAt, records, requireThat as check, shellPath, theoryArgument } from './project.mjs';
import { checkInterpretation } from './checks/evidence.mjs';
import { pathViolation } from './checks/observations.mjs';
import { independent, precedes, selectRun } from './record/runs.mjs';
import { fingerprint } from './record/json.mjs';
import { contrasts, inventory, retention } from './record/retention.mjs';
import { history, signature } from './record/history.mjs';
import { addresses, meaning } from './accounts/meaning.mjs';
import { representation, system } from './system.mjs';

export { history };

export function assessment(q, result) {
  const { control } = q;
  const expected = control ? control.kind === 'witness' ? 'witness' : 'counterexample' : q.expect ?? defaults[q.operation];
  let asExpected = expected === result.outcome;
  if (control) {
    const reported = result.native.outcome;
    asExpected &&= control.kind === 'witness'
      ? result.native.witnesses.some((item) => item.name === control.name)
      : (reported.name ?? reported.kind) === control.name;
  }
  return { expected, asExpected, ...(control && { required: control.name }) };
}

// A moved theory keeps its local model IDs. Imported models still
// need a qualified address, even if they have the same local name.
function modelPairs(previous, input) {
  const local = (m, first) => m.theory === first.theory ? '#' + m.id : m.ref;
  const models = new Map(previous.models.map((m) => [local(m, previous.models[0]), m]));
  return input.models.flatMap((m) => {
    const prior = models.get(local(m, input.models[0]));
    return prior ? [[prior, m]] : [];
  });
}

export function descriptionChanges(previous, input) {
  return modelPairs(previous, input).flatMap(([prior, model]) =>
    typeof prior.meaning === 'string' && prior.meaning !== model.meaning
      ? [{ ref: model.ref, before: prior.meaning, after: model.meaning }] : []);
}

// Limit the excerpt on each side of the first differing character,
// including for generated one-line sources.
export function sourceChanges(previous, input) {
  return modelPairs(previous, input).flatMap(([prior, { source, ref, path }]) => {
    if (typeof prior.source !== 'string' || prior.source === source) return [];
    const old = prior.source;
    let at = 0, line = 1, start = 0;
    while (old[at] === source[at]) {
      if (source[at] === '\n') {
        line++;
        start = at + 1;
      }
      at++;
    }
    function excerpt(text) {
      const left = at - start <= 144 ? start : at - 72;
      const newline = text.indexOf('\n', at);
      const end = newline < 0 ? text.length : newline;
      const right = Math.min(end, at + 144);
      return (left > start ? '…' : '') + text.slice(left, right) +
        (right < end ? '…' : newline < 0 ? '' : '\n');
    }
    const before = excerpt(old), after = excerpt(source);
    const both = before.endsWith('\n') && after.endsWith('\n');
    return [{ ref, path, previousPath: prior.path ?? prior.file, line,
      before: both ? before.slice(0, -1) : before, after: both ? after.slice(0, -1) : after }];
  });
}

// A fresh record can use more fields than the explanation beside it.
// Compare the last different set, so repeating an unchanged command
// cannot hide the change. An earlier explicit review of this same
// observation boundary ends the search without approving new answers.
function observationReview(answers, selected, current, confirmation, runs) {
  const fields = (a) => new Set(a.native.coverage?.observed_fields ?? []);
  const after = fields(selected.answer);
  const prose = (input) => {
    const { scope, limits, assumptions } = input.experiment;
    return fingerprint({ scope, limits, assumptions,
      premises: input.subjects.filter((s) => s.id.startsWith('premise:')).map((s) => [s.id, s.meaning]) });
  };
  for (let i = answers.indexOf(selected) - 1; i >= 0; i--) {
    const { run, answer } = answers[i];
    if (answer.input.experiment.operation !== 'trace') return;
    const before = fields(answer);
    const added = [...after].filter((k) => !before.has(k));
    const dropped = [...before].filter((k) => !after.has(k));
    if (!added.length && !dropped.length) {
      if (confirmation?.run === run && runs.find((r) => r.id === run)?.digest === confirmation.runDigest &&
          confirmation.interpretation === selected.answer.basis.interpretation) return { review: confirmation };
      continue;
    }
    if (prose(answer.input) !== prose(current)) return;
    const changes = [added.length && 'added ' + added.join(', '), dropped.length && 'lost ' + dropped.join(', ')].filter(Boolean);
    const ids = current.subjects.filter((s) => s.id.startsWith('premise:')).map((s) => s.id);
    return { run, reason: `Observed fields changed since run ${run} — ${changes.join(' and ')}. Review the scope and limits` +
      (ids.length ? ' with ' + ids.join(', ') : '') + '.' };
  }
}

function experimentReading(project, theory, q, runs, confirmation, comparisons) {
  const answers = runs.flatMap((record) => record.answers.filter((a) => a.id === q.id)
    .map((answer) => ({ answer, run: record.id, record })));
  let input, now, at;
  try {
    input = prepare(project, theory, q.id);
    ({ current: now, at } = comparison(input));
    comparisons.set(q.id, at);
  } catch (error) {
    const peers = independent(answers.map((v) => v.record));
    return { ...q, state: 'blocked', reasons: [error.message], previous: answers.at(-1)?.run ?? null,
      ...(peers.length > 1 && { parallel: peers.map((r) => r.id) }) };
  }
  const matches = (answer) => answer.basis.execution === at(answer.basis).execution;
  const matching = answers.filter((v) => matches(v.answer));
  const possible = matching.length ? matching : answers;
  const peers = independent(possible.map((v) => v.record));
  const selected = matching.at(-1);
  const latest = answers.at(-1);
  const saved = selected ?? latest;
  const descriptions = saved && saved.answer.basis.interpretation !== now.interpretation
    ? descriptionChanges(saved.answer.input, input) : [];
  const model = input.models[0];
  const represents = representation(model, q);
  const info = {
    ...q, ...(peers.length > 1 && { parallel: peers.map((r) => r.id) }), ...(represents && { represents }), ...(model.about && { about: model.about }),
    ...(descriptions.length && { descriptionChanges: descriptions }),
    ...(input.account && { account: addresses(input.account) }),
    ...(input.structure && { structure: input.structure }), basis: now, subjects: input.subjects, files: input.models.map((m) => m.path),
    ...(input.driver && { driverFile: input.driver.path }), ...(input.trace && { observationFile: input.trace.path }),
    ...(input.mapping && { mapping: input.mapping, boundary: refinementBoundary(project, theory, q.refinement) }),
  };
  if (!selected) {
    return { ...info, state: latest ? 'stale' : 'unanswered', previous: latest?.run ?? null,
      ...(latest && { sourceChanges: sourceChanges(latest.answer.input, input) }),
      reasons: latest ? differences(latest.answer.basis, at(latest.answer.basis)) : ['No run recorded'] };
  }
  const { answer, run } = selected;
  const then = at(answer.basis);
  if (answer.input.models[0].theory !== theory.key) info.recordedAt = answer.input.models[0].theory;
  const sibling = matching.find((entry) => entry.run !== run && peers.includes(entry.record) &&
    (signature(entry.answer) !== signature(answer) ||
      entry.answer.basis.interpretation !== answer.basis.interpretation));
  if (sibling) return { ...info, state: 'stale', previous: run,
    reasons: [`Parallel runs ${sibling.run} and ${run} have different evidence. Compare both before rerunning.`] };
  const conflict = checkInterpretation(answer);
  if (conflict) return { ...info, state: 'stale', previous: run, reasons: [conflict] };
  const reasons = differences(answer.basis, then);
  if (q.operation === 'trace') {
    const change = observationReview(answers, selected, input, confirmation, runs);
    if (change?.review) info.fieldReview = change.review;
    else if (change) {
      info.observationSince = change.run;
      reasons.push(change.reason);
    }
  }
  // A review applies to exactly the saved observation and interpretation
  // inspected. It cannot revive missing evidence or override an expectation.
  // Keep a reviewed observation visible when the earlier trace that
  // prompted the judgement has since left the reading.
  if (confirmation && [now.interpretation, then.interpretation].includes(confirmation.interpretation) &&
      confirmation.run === run && confirmation.runDigest === runs.find((r) => r.id === run).digest) {
    info.confirmation = confirmation;
    delete info.observationSince;
    reasons.length = 0;
  }
  const { outcome, detail, properties, fairness } = answer;
  const violation = pathViolation(q.operation, answer.native);
  if (violation) info.violation = violation;
  const expected = assessment(q, answer);
  const review = reasons.length > 0;
  if (!expected.asExpected) reasons.push(`Expected ${expected.expected}${expected.required ? ' ' + expected.required : ''}, found ${outcome}`);
  return { ...info, run, ...(q.operation === 'trace' && { peakCandidates: answer.native.most }), state: review ? 'review' : expected.asExpected ? 'current' : 'unexpected',
    outcome, detail, properties, fairness, ...expected, reasons };
}

// A restored address can hold different bytes.
// Resolve each citation before looking up its current experiment.
export function pinnedAnswer(runs, pin) {
  const run = runs.find((r) => r.id === pin.run && r.digest === pin.digest);
  return run?.answers.find((a) => a.id === pin.id && a.outcome === pin.outcome);
}

export const evidenceOf = ({ id, run, outcome, available }) => ({ id, run, outcome, available });

function pinChanges(experiments, pins, comparisons, { answers, runs } = {}) {
  const reasons = [], disagreements = [], byInputs = new Map();
  for (const pin of pins) {
    const answer = answers?.get(pin);
    if (answers && !answer) reasons.push(`${pin.id} run ${pin.run} is missing or changed`);
    const q = experiments.find((q) => q.id === pin.id);
    if (!q?.basis) {
      reasons.push(`${pin.id} is ${q ? 'blocked' : 'missing'}`);
      continue;
    }
    // A link can predate any run and carries its own basis.
    if (answers && !answer) continue;
    const at = comparisons.get(pin.id);
    const prior = answer ? answer.basis : pin.basis;
    const then = at(prior);
    const matches = (a) => a.basis.execution === at(a.basis).execution;
    if (answer && q.state === 'stale' && matches(answer)) {
      reasons.push(`${pin.id} needs a new run — ${q.reasons.join(' ')}`);
    }
    if (answer && q.run && matches(answer)) {
      const original = signature(answer);
      const pinned = runs.find((r) => r.id === pin.run);
      const contrary = runs.findLast((r) => r !== pinned && !precedes(r, pinned) && r.answers.some((a) =>
        a.id === pin.id && matches(a) && signature(a) !== original));
      if (contrary) {
        reasons.push(`${pin.id} has different evidence in run ${contrary.id}`);
        disagreements.push({ id: pin.id, run: contrary.id });
      }
    }
    if (answer && pin.review && matches(answer) &&
        [q.basis.interpretation, then.interpretation].includes(pin.review.interpretation)) continue;
    const changes = differences(prior, then);
    if (!changes.length && pin.review) changes.push('reviewed interpretation');
    if (changes.length) {
      const key = JSON.stringify(changes);
      if (!byInputs.has(key)) byInputs.set(key, { names: [], changes });
      byInputs.get(key).names.push(pin.id);
    }
  }
  // Display the affected names together. Confirmations compare the
  // actual input versions separately, never this summary.
  for (const { names, changes } of byInputs.values()) reasons.push(`${names.join(', ')} changed — ${changes.join(', ')}`);
  return { reasons, ...(disagreements.length && { disagreements }) };
}

function readLink(project, experiments, link, comparisons) {
  check(link.id === linkId(link.root, link.check), `The saved Check key for ${link.check} is inconsistent.`);
  const { reasons } = pinChanges(experiments, link.pins, comparisons);
  let current = null;
  if (!link.context) reasons.push('The saved link has no Check context.');
  try {
    current = capture(project, link.root, link.check, link.relies);
    if (link.context) reasons.push(...intentChanges(link.context, current).map((c) => 'Changed ' + c));
  } catch (error) { reasons.push(error.message); }
  return { ...link, current, state: reasons.length ? 'review' : 'current', reasons };
}

function pending(reading, { invocation: cli = commandAt(), namesInAreas }, unmatched = []) {
  const theory = theoryArgument(reading.key, namesInAreas);
  const work = [...unmatched];
  function add(item, kind, action, command) {
    if (item.state === 'current') return;
    work.push({ theory: reading.key, kind, id: kind === 'link' ? item.check : item.id,
      ...(kind === 'link' && { root: item.root }), state: item.state, reasons: item.reasons, action, ...(command && { command }) });
  }
  if (!reading.experiments.length) work.push({ theory: reading.key, kind: 'theory', id: reading.name, state: 'open',
    reasons: ['No experiments yet'], action: 'State the behaviour to test and the observation that would refute it. See forma guide model.' });
  for (const q of reading.experiments) {
    if (q.state === 'current') continue;
    const target = `${theory} ${q.id}`;
    if (q.state === 'blocked') add(q, 'experiment', 'Restore the input or repair its declaration. Keep the saved runs intact.');
    else if (q.state === 'unexpected') add(q, 'experiment',
      (q.violation ? `The model path violates ${q.violation}. Check the model separately. ` : '') +
      `Inspect ${q.id} in run ${q.run} before changing the model or expectation.`,
      `${cli} read --run ${q.run} ${target}`);
    else if (q.state === 'review') {
      if (unmatched.some((r) => r.id === q.id)) {
        add(q, 'experiment', 'Resolve the unmatched review before confirming the current interpretation.');
        continue;
      }
      const reminder = q.operation === 'trace'
        ? (q.recorder ? `Inspect ${q.recorder.entry} before comparing fresh observations. ` : 'Collect a new recording if the software changed. ') +
          'A trace check reads the saved file. ' : '';
      add(q, 'experiment', reminder + 'Review the claim and its limits. Use forma confirm only if the evidence still applies.',
        q.recorder ? `${cli} observe --allow-exec ${target}` : `${cli} read ${target}`);
    } else {
      const instruction = q.operation === 'test' ? 'Inspect the driver and the code it runs. Rebuild any compiled inputs before allowing execution.'
        : q.operation === 'trace' ? 'Check the saved recording. Collect it again first if the software changed.'
        : 'Try the current model. Save an informative result with run --name NAME.';
      add(q, 'experiment', instruction, `${cli} trial${q.operation === 'test' ? ' --allow-exec' : ''} ${target}`);
    }
  }
  for (const link of reading.links) {
    if (link.state === 'current') continue;
    const flag = rootFlag(link.root);
    const action = !link.current ? 'Restore the missing Intent records or reconsider the connection before using forma unlink.'
      : !link.context || intentChanges(link.context, link.current).length
        ? 'Compare the saved and live Check. Renew the scope and limits with forma link.'
        : 'Review the experiments. Use forma confirm only if the connection still holds.';
    add(link, 'link', `${action} Select ${flag} for this connection.`,
      `${cli} handoff ${flag} ${shellPath(link.check)}`);
  }
  for (const finding of reading.findings) add(finding, 'finding',
    'Read the cited results and reopening condition. Use forma confirm for unchanged conclusions or forma find --replace to revise the argument.',
    `${cli} read --finding ${finding.id} ${theory}`);
  return work;
}

function interpretRuns(project, theory, runs, reviews) {
  const { data } = loadTheory(theory);
  const comparisons = new Map();
  const experiments = data.experiments.map((q) => ({ ...experimentReading(project, theory, q, runs, reviews.get(q.id), comparisons),
    definition: theory.key + '/' + experimentFile(q) }));
  const findings = records(theory, 'findings').map((f) => {
    const answers = new Map(f.pins.map((pin) => [pin, pinnedAnswer(runs, pin)]));
    const changes = pinChanges(experiments, f.pins, comparisons, { answers, runs });
    const pins = f.pins.map((pin) => ({ ...pin, available: !!answers.get(pin) }));
    return { ...f, pins, ...changes, state: changes.reasons.length ? 'reopen' : 'current' };
  });
  const links = records(theory, 'links').map((link) => readLink(project, experiments, link, comparisons));
  let models, modelError;
  try { models = modelInventory(project, theory); }
  catch (error) { models = data.models; modelError = error.message; }
  const { key, name, area } = theory;
  const result = { key, name, area, ...data, models, experiments, findings, links, runs };
  try {
    const { records } = meaning(system(project), data, data.subjects);
    if (records.length) result.account = addresses(records);
  } catch (error) { modelError = [modelError, error.message].filter(Boolean).join(' '); }
  result.gaps = gaps(result);
  return { result, modelError };
}

function local(project, theory, decode, release) {
  const runs = history(theory, decode);
  const reviews = new Map(records(theory, 'reviews').map((r) => [r.id, r]));
  const reading = interpretRuns(project, theory, runs, reviews);
  const { result } = reading;
  const kept = contrasts(theory, runs);
  result.contrasts = [...kept.values()];
  const { reasons, unmatched } = retention(result, reviews, release);
  // Recheck the projection before hiding any evidence. In particular,
  // dropping an intervening trace must never change a review decision.
  const removed = new Set(runs.filter((r) => !reasons.get(r.id).size && (!release || r.id === release)).map((r) => r.id));
  if (removed.size) {
    const visible = runs.filter((r) => !removed.has(r.id));
    const remaining = new Map([...reviews].filter(([, review]) => !removed.has(review.run)));
    const { result: proposed } = interpretRuns(project, theory, visible, remaining);
    const state = ({ experiments, findings, links }) => fingerprint({ experiments, findings, links });
    if (state(result) === state(proposed)) result.runs = visible;
    else for (const why of reasons.values()) if (!why.size) why.add('Preserves the current reading');
  }
  const selection = inventory(runs, reasons, kept, reviews, result.experiments);
  if (unmatched.length) selection.unmatched = unmatched;
  return { ...reading, inventory: selection };
}

export function runInventory(project, theory, release) {
  return local(project, theory, undefined, release).inventory;
}

export function reader(project, decode) {
  const cache = new Map();
  function load(theory) {
    if (!cache.has(theory)) cache.set(theory, local(project, theory, decode));
    return cache.get(theory);
  }
  const sources = references(project, (place) => load(place).result);
  function read(theory) {
    const { result, inventory, modelError } = load(theory);
    for (const finding of result.findings) sources.resolve(finding);
    result.review = pending(result, project, inventory.unmatched);
    if (modelError) result.review.push({ theory: result.key, kind: 'model', id: result.name, state: 'blocked',
      reasons: [modelError], action: 'Check the model files and imports in ' + result.key + '/theory.json.' });
    return result;
  }
  return { read, follow: sources.follow };
}

export function reading(project, theory) {
  return reader(project).read(theory);
}

export function allReadings(project, decode) {
  const theories = [], issues = [...system(project).issues];
  const { read } = reader(project, decode);
  for (const t of project.selection) {
    try { theories.push(read(t)); }
    catch (error) {
      issues.push({ theory: t.key, kind: 'theory', id: t.name, state: 'blocked', reasons: [error.message],
        action: 'Repair this theory. Other theories remain available.' });
    }
  }
  return { theories, issues };
}

export function summary(t) {
  const { key, area, name, title } = t;
  return { key, area, name, title, models: t.models.length, experiments: t.experiments.length, runs: t.runs.length,
    findings: t.findings.length, links: t.links.length, review: t.review.length };
}

// One choice rule for command-line comparisons, replay and both readers.
// An experiment removed from the live definition can still have a cited result.
export function runChoices(t, experiment) {
  const q = t.experiments.find((e) => e.id === experiment);
  if (q?.parallel) return q.parallel;
  if (q?.run || q?.previous) return [q.run ?? q.previous];
  return independent(t.runs.filter((r) => r.answers.some((a) => a.id === experiment))).map((r) => r.id);
}

export function recorded(project, theory, experiment, name, selector = '--run') {
  let run;
  if (name) run = selectRun(history(theory), name);
  else {
    const t = reading(project, theory);
    const choices = runChoices(t, experiment);
    check(choices.length <= 1, `Parallel runs answer ${experiment}. Choose ${choices.map((id) => selector + ' ' + id).join(' or ')}.`);
    run = t.runs.find((r) => r.id === choices[0]);
  }
  const answer = run?.answers.find((a) => a.id === experiment);
  check(answer, `No recorded answer for ${experiment}${name ? ' in run ' + name : ''}.`);
  return { run: run.id, at: run.at, answer };
}
