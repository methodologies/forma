// A read is pure with respect to the project. The same reading supplies
// the CLI, Explorer and agent handoff. See spec/evidence.md#review.
import { isDeepStrictEqual } from 'node:util';
import { address, references } from './references.mjs';
import { gaps } from './gaps.mjs';
import { experimentFile, groups, strays } from './layout.mjs';
import { defaults } from './definition.mjs';
import { capture, intentChanges, intentWords, linkId, rootFlag } from './intent.mjs';
import { answered, comparison, declared, differences, fieldsOf, loadTheory, modelInventory, prepare, refinementBoundary, unjudged, withFields } from './inputs.mjs';
import { attempt, commandAt, records, requireThat as check, shellPath, theoryArgument } from './project.mjs';
import { checkInterpretation } from './checks/evidence.mjs';
import { pathViolation } from './checks/observations.mjs';
import { paths } from './compare.mjs';
import { violated } from './checks/report.mjs';
import { independent, precedes, selectRun } from './record/runs.mjs';
import { fingerprint, sortedBy } from './record/json.mjs';
import { sharedChange } from './record/review.mjs';
import { contrasts, inventory, retention } from './record/retention.mjs';
import { history, signature } from './record/history.mjs';
import { assumed, examinedBy } from './accounts/assumed.mjs';
import { addresses, entriesBehind, findEntry, meaning } from './accounts/meaning.mjs';
import { representation, system } from './system.mjs';
import { behind, parts, unmet } from './wording.mjs';

export { history };

const expectation = ({ control, expect, operation }) =>
  control ? control.kind === 'witness' ? 'witness' : 'counterexample' : expect ?? defaults[operation];

export function assessment(q, result) {
  const { control } = q;
  const expected = expectation(q);
  let asExpected = expected === result.outcome;
  if (control) {
    const reported = result.native.outcome;
    asExpected &&= control.kind === 'witness'
      ? result.native.witnesses.some((item) => item.name === control.name)
      : (reported.name ?? reported.kind) === control.name;
  }
  return { expected, asExpected, ...(control && { required: control.name }) };
}

export const changesSince = (answer, then, q) => differences(answered(answer), withFields(then, q));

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

// A value as a reader sees it. A list of sentences reads on, a list of names
// needs its commas. Anything else has no words, so only its name is given.
function inWords(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && value.length && value.every((v) => typeof v === 'string')) return value.join(/[.!?]$/.test(value[0]) ? ' ' : ', ');
}

// One line for each step. A step keeps its place in the list, so the same
// step with other words is an edit and no new one.
function stepsOf(transitions) {
  const seen = new Map();
  return Object.fromEntries(transitions.map(({ from, action, to, when, effect }) => {
    const step = [from, action, to].join(' → '), n = (seen.get(step) ?? 0) + 1;
    seen.set(step, n);
    return ['transitions · ' + step + (n > 1 ? ' · ' + n : ''), [step, when, effect].filter(Boolean).join(' · ')];
  }));
}

// Every declared field that differs between a saved answer and today's
// files, under the reason a review gives for it. A judgement needs both
// versions, and a name alone would send the reader to look for them. The
// sources of a model have a comparison of their own.
export function wordChanges(previous, input) {
  function declared({ experiment: { id: _, ...q }, models, subjects, account = [], structure = [] }) {
    const here = models[0].theory, items = new Map();
    function add(kind, { owner, id }, declaration) {
      // A moved theory keeps its own names. The reason uses today's address.
      const full = owner ? owner + '#' + id : id;
      items.set(kind + ' ' + (owner === here ? '#' + id : full),
        { reason: [kind, full].filter(Boolean).join(' '), fields: new Map(fieldsOf(declaration)) });
    }
    add('experiment', {}, { ...q, expect: expectation(q) });
    for (const { id, theory, ref, path, source, ...m } of models) add('model', { owner: theory, id }, m);
    for (const { id, theory, ...s } of subjects) add('subject', { owner: theory, id }, s);
    for (const { kind, ref, transitions = [], ...v } of account) add('component', { id: kind + ' ' + ref }, { ...v, ...stepsOf(transitions) });
    for (const { id, ...part } of structure) add('system', { id }, part);
    return items;
  }
  const then = declared(previous), now = declared(input);
  return [...new Set([...then.keys(), ...now.keys()])].flatMap((key) => {
    const before = then.get(key), after = now.get(key), { reason } = after ?? before;
    const names = new Set([...before?.fields.keys() ?? [], ...after?.fields.keys() ?? []]);
    return [...names].flatMap((name) => {
      const [was, is] = [before, after].map((item) => item?.fields.get(name));
      // Of a part that came or went, only what it says is worth reading.
      const field = name.split(' · ')[0];
      if (isDeepStrictEqual(was, is) || (!(before && after) && !Object.hasOwn(parts, field))) return [];
      const [old, current] = [was, is].map(inWords);
      return [{ reason, field, ...(old && { before: old }), ...(current && { after: current }) }];
    });
  });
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
function observationReview(answers, selected, current, confirmation) {
  const fields = (a) => new Set(a.native.coverage?.observed_fields ?? []);
  const after = fields(selected.answer);
  function moved(answer) {
    const before = fields(answer);
    const added = [...after].filter((k) => !before.has(k)), dropped = [...before].filter((k) => !after.has(k));
    return [added.length && 'added ' + added.join(', '), dropped.length && 'lost ' + dropped.join(', ')].filter(Boolean);
  }
  const words = ({ scope, limits, assumptions = [] }) =>
    fingerprint({ scope, limits, assumptions: assumptions.map((a) => [a.name, a.statement]) });
  const prose = (input) => words({ ...input.experiment, assumptions: assumed(input) });
  // A judgement was about these fields under these conditions. It holds for
  // every later recording that has both. A review made while the fields
  // stayed the same was about something else.
  const at = answers.findIndex(({ run, record }) => run === confirmation?.run && record.digest === confirmation.runDigest);
  const judged = at >= 0 && words(confirmation) === prose(current) && (!!confirmation.compared ||
    answers.slice(0, at).some(({ answer }) => answer.input.experiment.operation === 'trace' && moved(answer).length));
  for (let i = answers.indexOf(selected); i >= 0; i--) {
    const { run, answer } = answers[i];
    if (answer.input.experiment.operation !== 'trace') return;
    const changes = moved(answer);
    if (!changes.length) {
      if (judged && i === at) return { review: confirmation };
      continue;
    }
    if (prose(answer.input) !== prose(current)) return;
    const names = assumed(current).map((a) => a.name);
    return { run, reason: `Observed fields changed since run ${run} — ${changes.join(' and ')}. Review the scope and limits` +
      (names.length ? ' with ' + names.join(', ') : '') + '.' };
  }
}

// A test can answer differently for the same declared inputs, because
// something nobody declared has changed or because the program is not
// steady. The last answer is the one in use. It never hides the others.
function disagreeing(matching, selected) {
  const { outcome } = selected.answer;
  return matching.filter(({ answer: a }) => a.outcome !== outcome).map(({ run, answer: a }) => {
    const refutes = refuted(a);
    return { run, outcome: a.outcome, ...(refutes && { refutes }) };
  });
}

// Where an answer failed. A false property has a name. A program or a
// detailed design leaves its model at a step.
function failedOn(answer) {
  const { operation } = answer.input.experiment, name = operation !== 'refine' && refuted(answer);
  if (name) return name;
  const steps = paths(answer)[(answer.failureEpisode ?? 1) - 1]?.steps;
  return steps?.at(operation === 'trace' ? answer.native.matched : -1)?.label;
}

// An expectation names an outcome and no place. One defect that gives way to
// another would go on looking expected. A result about another target is
// another question.
function apart(q, earlier, answer) {
  const [before, after] = [earlier, answer].map((a) => a.input.experiment);
  if (!['counterexample', 'diverges'].includes(answer.outcome) || earlier.outcome !== answer.outcome ||
      before.operation !== after.operation || before.target !== after.target || ![earlier, answer].every((a) => assessment(q, a).asExpected)) return;
  const was = failedOn(earlier), now = failedOn(answer);
  if (was && now && was !== now) return { was, now };
}

/** The last of the earlier answers that failed as expected somewhere else. */
export function moved(q, answers) {
  const { answer } = answers.at(-1);
  for (const { run, answer: earlier } of answers.slice(0, -1).reverse()) {
    const found = apart(q, earlier, answer);
    if (found) return { run, ...found };
  }
}

// An unwelcome answer can be made to look expected by editing one word.
// Name the run that surprised its author under the earlier expectation.
function surprises(q, answers) {
  const expected = expectation(q), required = q.control?.name;
  return answers.filter(({ answer: a }) => !a.asExpected && (a.expected !== expected || a.required !== required))
    .map(({ run, answer: a }) => {
      const refutes = refuted(a);
      return { run, expected: a.expected, ...(a.required && { required: a.required }), outcome: a.outcome, ...(refutes && { refutes }) };
    });
}

// What an experiment says about components, whichever file is missing.
function meant({ experiment, models, subjects, account = [] }) {
  const input = { experiment, models, subjects, account }, examined = examinedBy(input), assumptions = assumed(input);
  return { ...(account.length && { account: addresses(account) }), ...(examined.length && { examined }), ...(assumptions.length && { assumptions }) };
}

// A missing file takes the answer away, and nothing of what the experiment
// examines, takes for granted and hands on. Where the declaration itself
// leads nowhere, `lost` gets the reasons, and this is not all.
function known(project, theory, q, lost = []) {
  const { account, ...plan } = declared(project, theory, q, lost);
  // The other theory has its own place in the review.
  const boundary = q.refinement && attempt([], () => refinementBoundary(project, theory, q.refinement));
  return { ...meant({ ...plan, experiment: q, account: account.records }), ...(boundary && { boundary }), ...(lost.length && { incomplete: true }) };
}

function experimentReading(project, theory, q, runs, confirmation, prepared) {
  const answers = runs.flatMap((record) => record.answers.filter((a) => a.id === q.id)
    .map((answer) => ({ answer, run: record.id, record })));
  const expectedBefore = surprises(q, answers);
  let input, now, at;
  try {
    input = prepare(project, theory, q.id);
    ({ current: now, at } = comparison(input));
    prepared.set(q.id, { input, at });
  } catch (error) {
    const peers = independent(answers.map((v) => v.record)), lost = [], still = known(project, theory, q, lost);
    return { ...q, ...still, state: 'blocked', reasons: [...new Set([error.message, ...lost])], previous: answers.at(-1)?.run ?? null,
      ...(peers.length > 1 && { parallel: peers.map((r) => r.id) }), ...(expectedBefore.length && { expectedBefore }) };
  }
  const matches = (answer) => answer.basis.execution === at(answer.basis).execution;
  const matching = answers.filter((v) => matches(v.answer));
  const possible = matching.length ? matching : answers;
  const peers = independent(possible.map((v) => v.record));
  const selected = matching.at(-1);
  const latest = answers.at(-1);
  const saved = selected ?? latest;
  const words = saved && saved.answer.basis.interpretation !== now.interpretation ? wordChanges(saved.answer.input, input) : [];
  const model = input.models[0];
  const represents = representation(model, q);
  const info = {
    ...q, ...(peers.length > 1 && { parallel: peers.map((r) => r.id) }), ...(represents && { represents }), ...(model.about && { about: model.about }),
    ...(words.length && { wordChanges: words }), ...(expectedBefore.length && { expectedBefore }),
    ...meant(input),
    ...(input.structure && { structure: input.structure }), basis: now, subjects: input.subjects, files: input.models.map((m) => m.path),
    ...(input.driver && { driverFile: input.driver.path }), ...(input.trace && { observationFile: input.trace.path }),
    ...(input.mapping && { mapping: input.mapping, boundary: refinementBoundary(project, theory, q.refinement) }),
  };
  if (!selected) {
    return { ...info, state: latest ? 'stale' : 'unanswered', previous: latest?.run ?? null,
      ...(latest && { sourceChanges: sourceChanges(latest.answer.input, input) }),
      reasons: latest ? changesSince(latest.answer, at(latest.answer.basis), q) : ['No run recorded'] };
  }
  const { answer, run } = selected;
  const then = at(answer.basis);
  if (answer.input.models[0].theory !== theory.key) info.recordedAt = answer.input.models[0].theory;
  const sibling = matching.find((entry) => entry.run !== run && peers.includes(entry.record) &&
    (signature(entry.answer) !== signature(answer) ||
      entry.answer.basis.interpretation !== answer.basis.interpretation));
  if (sibling) return { ...info, state: 'stale', previous: run,
    reasons: [`Parallel runs ${sibling.run} and ${run} ` + (signature(sibling.answer) === signature(answer) ?
      'agree, and were made under different words.' : 'have different evidence.') + ' Compare both before rerunning.'] };
  const conflict = checkInterpretation(answer);
  if (conflict) return { ...info, state: 'stale', previous: run, reasons: [conflict] };
  const disagreements = disagreeing(matching, selected);
  if (disagreements.length) info.disagreements = disagreements;
  const elsewhere = moved(q, answers.slice(0, answers.indexOf(selected) + 1));
  if (elsewhere) info.moved = elsewhere;
  // A review applies to exactly the saved answer and interpretation that
  // somebody inspected. After a further edit it still settles what it saw,
  // so only the rest is open.
  // One that does not say what it saw settles nothing.
  const reviewed = confirmation?.basis && confirmation.run === run && confirmation.runDigest === selected.record.digest;
  const confirmed = reviewed && [now.interpretation, then.interpretation].includes(confirmation.interpretation);
  let base = answer.basis, reasons = changesSince(answer, then, q);
  if (reviewed && !confirmed && reasons.length) {
    base = confirmation.basis;
    const { at: when, by, because, changes } = confirmation;
    reasons = unjudged([base, withFields(at(base), q)], [answered(answer), withFields(then, q)]);
    info.settled = { at: when, ...(by && { by }), because, changes };
  }
  const change = sharedChange(base.meaning, now.meaning, reasons);
  if (change) info.change = change;
  if (q.operation === 'trace') {
    const change = observationReview(answers, selected, input, confirmation);
    if (change?.review) info.fieldReview = change.review;
    else if (change) {
      info.observationSince = change.run;
      reasons.push(change.reason);
    }
  }
  // It cannot revive missing evidence or override an expectation. Keep a
  // reviewed observation visible when the earlier trace that prompted the
  // judgement has since left the reading. The review also holds while each
  // part is either as it was reviewed or as it was run.
  if (confirmed || (info.settled && !reasons.length)) {
    info.confirmation = confirmation;
    for (const open of ['observationSince', 'settled', info.fieldReview === confirmation && 'fieldReview']) delete info[open];
    reasons.length = 0;
  }
  const { outcome, detail, properties, fairness, restrictions, constants } = answer;
  const violation = pathViolation(q.operation, answer.native);
  if (violation) info.violation = violation;
  Object.assign(info, foundBy(answer, q.control ?? null));
  const expected = assessment(q, answer);
  const review = reasons.length > 0;
  if (!expected.asExpected) reasons.push(unmet({ ...info, ...expected, outcome }));
  return { ...info, run, ...(q.operation === 'trace' && { peakCandidates: answer.native.most }), state: review ? 'review' : expected.asExpected ? 'current' : 'unexpected',
    outcome, detail, properties, fairness, ...(restrictions && { restrictions, constants }), ...expected, reasons };
}

// Spock stops at the first violation, so this names one property that
// failed. It says nothing about the others on the same list. A recording, a
// test and a check with requirements still open can each show one.
export function refuted({ native, input }) {
  const { operation } = input.experiment;
  if (operation === 'test') return /^(?:invariant|property)\((.+)\)$/.exec(native.actual)?.[1];
  const { kind, name } = native.outcome;
  if (operation === 'trace' ? ['invariant', 'step_property'].includes(kind) : violated(native)) return name ?? kind;
}

/** What an answer broke or reached. One search can reach several witnesses.
 * Give the history of the one this control asked for, or say which other
 * one it found. */
export function foundBy(answer, control = answer.input.experiment.control) {
  const refutes = refuted(answer), result = refutes ? { refutes } : {};
  const { trace, witnesses = [] } = answer.native;
  if (control?.kind === 'fault') return trace?.length ? { ...result, steps: trace.length } : result;
  const found = witnesses.find((w) => w.name === control?.name) ?? witnesses[0];
  return found ? { ...result, reaches: found.name, steps: found.trace.length } : result;
}

// A restored address can hold different bytes.
// Resolve each citation before looking up its current experiment.
export function pinnedAnswer(runs, pin) {
  const run = runs.find((r) => r.id === pin.run && r.digest === pin.digest);
  return run?.answers.find((a) => a.id === pin.id && a.outcome === pin.outcome);
}

export const evidenceOf = ({ id, run, outcome, restrictions, available }) => ({ id, run, outcome, ...(restrictions && { restrictions }), available });

function pinChanges(experiments, pins, prepared, { answers, runs } = {}) {
  const reasons = [], disagreements = [], byInputs = new Map();
  for (const pin of pins) {
    const answer = answers?.get(pin);
    if (answers && !answer) reasons.push(`${pin.id} run ${pin.run} is missing or changed`);
    const q = experiments.find((q) => q.id === pin.id);
    // The conclusion rests on this answer, whichever one is in use today.
    const conflict = answer && checkInterpretation(answer);
    if (!q?.basis) {
      reasons.push(`${pin.id} is ${q ? 'blocked' : 'missing'}`, ...(conflict ? [`${pin.id} run ${pin.run} — ${conflict}`] : []));
      continue;
    }
    // A link can predate any run and carries its own basis.
    if (answers && !answer) continue;
    const { input, at } = prepared.get(pin.id);
    const matches = (a) => a.basis.execution === at(a.basis).execution;
    if (answer && q.state === 'stale' && matches(answer)) {
      reasons.push(`${pin.id} needs a new run — ${q.reasons.join(' ')}`);
    }
    if (conflict && !reasons.at(-1)?.includes(conflict)) reasons.push(`${pin.id} run ${pin.run} — ${conflict}`);
    // An answer that leaves something out would differ from any other.
    if (answer && !conflict && q.run && matches(answer)) {
      const original = signature(answer);
      const pinned = runs.find((r) => r.id === pin.run);
      const contrary = runs.findLast((r) => r !== pinned && !precedes(r, pinned) && r.answers.some((a) =>
        a.id === pin.id && matches(a) && signature(a) !== original));
      if (contrary) {
        reasons.push(`${pin.id} has different evidence in run ${contrary.id}`);
        disagreements.push({ id: pin.id, run: contrary.id });
      }
    }
    // The conclusion can rest on where a failure showed.
    const elsewhere = answer && q.run && apart(input.experiment, answer, runs.find((r) => r.id === q.run).answers.find((a) => a.id === pin.id));
    if (elsewhere) reasons.push(`${pin.id} fails on ${elsewhere.now} today, and failed on ${elsewhere.was} when it was cited`);
    // Somebody can cite an answer under other words than the ones it was
    // run with. The citation then keeps what was read, as every link does.
    const read = pin.basis ?? answered(answer), changes = differences(read, withFields(at(read), input.experiment));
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

function readLink(project, experiments, link, prepared) {
  check(link.id === linkId(link.root, link.check), `The saved Check key for ${link.check} is inconsistent.`);
  const { reasons } = pinChanges(experiments, link.pins, prepared);
  let current = null, words = [];
  if (!link.context) reasons.push('The saved link has no Check context.');
  try {
    current = capture(project, link.root, link.check, link.relies);
    if (link.context) {
      reasons.push(...intentChanges(link.context, current).map((c) => 'Changed ' + c));
      words = intentWords(link.context, current);
    }
  } catch (error) { reasons.push(error.message); }
  return { ...link, current, state: reasons.length ? 'review' : 'current', reasons, ...(words.length && { wordChanges: words }) };
}

// The conclusion that was cited and the one that stands there today.
const conclusions = ({ from = [] }) => from.filter((v) => v.currentConclusion && v.currentConclusion !== v.conclusion)
  .map((v) => ({ reason: `Cited finding ${address(v)} changed.`, field: 'conclusion', before: v.conclusion, after: v.currentConclusion }));

// Only the sentences behind an open reason. A settled one was read before.
function wordsOf({ reasons, wordChanges = [] }) {
  const open = reasons.flatMap((reason) => behind(reason, wordChanges));
  return open.length ? { wordChanges: open } : {};
}

function pending(reading, { invocation: cli = commandAt(), namesInAreas, theories }, unmatched = []) {
  const theory = theoryArgument(reading.key, namesInAreas);
  const work = [...unmatched];
  const due = (items) => items.filter((item) => item.state !== 'current');
  function add(item, kind, action, command) {
    work.push({ theory: reading.key, kind, id: kind === 'link' ? item.check : item.id,
      ...(kind === 'link' && { root: item.root }), state: item.state, reasons: item.reasons, ...wordsOf(item), ...(item.settled && { settled: item.settled }),
      action, ...(command && { command }) });
  }
  const open = (reasons, action) => work.push({ theory: reading.key, kind: 'theory', id: reading.name, state: 'open', reasons, action });
  if (!reading.experiments.length) open(['No experiments yet'], 'State what must be true and the history that would refute it. See forma guide model.');
  const lost = strays(theories.get(reading.key).folder);
  if (lost.length) open(lost.map((file) => 'Forma does not read ' + reading.key + '/' + file + ', which looks like an experiment.'),
    'Move it into ' + Object.keys(groups).join('/, ').replace(/, ([^,]*)$/, ' or $1') + '/.');
  for (const q of due(reading.experiments)) {
    const target = `${theory} ${q.id}`;
    if (q.state === 'blocked') add(q, 'experiment', 'Restore the input or repair its declaration. Keep the saved runs intact.');
    else if (q.state === 'unexpected') add(q, 'experiment',
      (q.violation ? `The model path violates ${q.violation}. Check the model separately. ` : '') +
      `Inspect ${q.id} in run ${q.run} before changing the model or expectation.`,
      `${cli} read ${target} --run ${q.run}`);
    else if (q.state === 'review') {
      if (unmatched.some((r) => r.id === q.id)) {
        add(q, 'experiment', 'Resolve the unmatched review before confirming the current interpretation.');
        continue;
      }
      const reminder = q.operation === 'trace'
        ? (q.recorder ? `Inspect ${q.recorder.entry} before comparing fresh observations. ` : 'Collect a new recording if the software changed. ') +
          'A trace check reads the saved file. ' : '';
      add(q, 'experiment', reminder + 'Review the statement and its limits. Use forma confirm only if the evidence still applies.',
        q.recorder ? `${cli} observe ${target} --allow-exec` : `${cli} read ${target}`);
    } else {
      const instruction = q.operation === 'test' ? 'Inspect the driver and the code it runs. Rebuild any compiled inputs before allowing execution.'
        : q.operation === 'trace' ? 'Check the saved recording. Collect it again first if the software changed.'
        : 'Try the current model. Save an informative result with run --name NAME.';
      add(q, 'experiment', instruction, `${cli} trial ${target}${q.operation === 'test' ? ' --allow-exec' : ''}`);
    }
  }
  for (const link of due(reading.links)) {
    const flag = rootFlag(link.root);
    const action = !link.current ? 'Make the Check readable again. Use forma unlink only if the connection no longer fits.'
      : !link.context || intentChanges(link.context, link.current).length
        ? 'Compare the saved and live Check. Renew the scope and limits with forma link.'
        : 'Review the experiments. Use forma confirm only if the connection still holds.';
    // A collection at the project root goes without saying. The command names it.
    add(link, 'link', action + (link.root === '.' ? '' : ` Select ${flag} for this connection.`),
      `${cli} handoff ${flag} ${shellPath(link.check)}`);
  }
  for (const finding of due(reading.findings)) add({ ...finding, wordChanges: conclusions(finding) }, 'finding',
    'Read the cited results and reopening condition. Use forma confirm for unchanged conclusions or forma find --replace to revise the argument.',
    `${cli} read ${theory} --finding ${finding.id}`);
  return work;
}

// A saved position holds an address. Name what stands there today, or
// leave the address alone when the entry has gone.
function positionsOf(finding, accounts) {
  return ['supports', 'challenges'].flatMap((relationship) => (finding[relationship] ?? []).map((ref) => {
    const found = findEntry(accounts, ref);
    return { relationship, ref, ...(found && { kind: found.kind, title: found.item.title }) };
  }));
}

function interpretRuns(project, theory, runs, reviews) {
  const { data } = loadTheory(theory);
  const prepared = new Map();
  const experiments = data.experiments.map((q) => ({ ...experimentReading(project, theory, q, runs, reviews.get(q.id), prepared),
    definition: theory.key + '/' + experimentFile(q) }));
  const findings = records(theory, 'findings').map((f) => {
    const answers = new Map(f.pins.map((pin) => [pin, pinnedAnswer(runs, pin)]));
    const changes = pinChanges(experiments, f.pins, prepared, { answers, runs });
    // A citation in a list has to say that its search was cut short.
    const pins = f.pins.map((pin) => {
      const answer = answers.get(pin);
      return { ...pin, ...(answer?.restrictions?.length && { restrictions: answer.restrictions }), available: !!answer };
    });
    const positions = positionsOf(f, system(project).accounts);
    return { ...f, ...(positions.length && { positions }), pins, ...changes, state: changes.reasons.length ? 'reopen' : 'current' };
  });
  const links = records(theory, 'links').map((link) => readLink(project, experiments, link, prepared));
  const { key, name, area } = theory, faults = [];
  // The theory and each of its models can lead nowhere. Each is repaired in
  // a place of its own, and keeps what can still be read.
  function fault(kind, id, lost, action) {
    if (lost.length) faults.push({ theory: key, kind, id, state: 'blocked', reasons: [...new Set(lost)], action });
  }
  const models = modelInventory(project, theory).map(({ model, lost }) => {
    // What is built into a model reads the same as with an experiment, and
    // leads nowhere in the same way.
    const open = [], { assumptions, incomplete } = known(project, theory, { id: '', operation: 'check', model: model.id }, open);
    fault('model', model.id, [...lost, ...open], 'Repair the source of ' + model.id + ' or its entry in ' + key + '/theory.json.');
    return { ...model, ...(assumptions && { assumptions }), ...(incomplete && { incomplete }) };
  });
  const result = { key, name, area, ...data, models, experiments, findings, links, runs };
  const lost = [], properties = data.subjects.filter((s) => s.id.startsWith('property:'));
  system(project).resolve(data.about, undefined, lost);
  const { records: entries } = meaning(system(project), { examines: [...data.examines ?? [], ...entriesBehind(properties)] }, data.subjects, false, lost);
  if (entries.length) result.account = addresses(entries);
  fault('theory', name, lost, 'Repair about or examines in ' + key + '/theory.json, or refersTo in ' + key + '/vocabulary.json.');
  result.gaps = gaps(result, (q) => prepared.get(q.id)?.input.models);
  return { result, faults };
}

function local(project, theory, decode, release) {
  // The declaration speaks first. It says best what is wrong as a whole.
  loadTheory(theory);
  const runs = history(theory, decode);
  const reviews = new Map(records(theory, 'reviews').map((r) => [r.id, r]));
  const reading = interpretRuns(project, theory, runs, reviews);
  const { result } = reading;
  const kept = contrasts(theory, runs);
  result.contrasts = [...kept.values()];
  const uses = retention(result, reviews, release), { reasons, unmatched } = uses;
  // Recheck the projection before hiding any evidence. In particular,
  // dropping an intervening trace must never change a review decision.
  const removed = new Set(runs.filter((r) => !reasons.get(r.id).size && (!release || r.id === release)).map((r) => r.id));
  if (removed.size) {
    const visible = runs.filter((r) => !removed.has(r.id));
    const remaining = new Map([...reviews].filter(([, review]) => !removed.has(review.run)));
    const { result: proposed } = interpretRuns(project, theory, visible, remaining);
    // An earlier surprise, another outcome and a failure that moved have
    // their own reason to stay and their own release.
    const state = ({ experiments, findings, links }) =>
      fingerprint({ experiments: experiments.map(({ expectedBefore, disagreements, moved, ...q }) => q), findings, links });
    if (state(result) === state(proposed)) result.runs = visible;
    else for (const why of reasons.values()) if (!why.size) why.add('Preserves the current reading');
  }
  const selection = inventory(runs, uses, kept, reviews, result.experiments);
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
    const { result, inventory, faults } = load(theory);
    for (const finding of result.findings) sources.resolve(finding);
    result.review = pending(result, project, inventory.unmatched);
    result.review.push(...faults);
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
