// Native check and prove reports. See spec/evidence.md.
import { modelText, uniqueJSON } from './json.mjs';
const object = (x) => x !== null && typeof x === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(x));
const text = (x) => typeof x === 'string' && !!x.trim() && x.isWellFormed() && !x.includes('\0');
const texts = (xs) => Array.isArray(xs) && [...xs].every(text);

function requireReport(valid, part) {
  if (!valid) throw new Error(`Spock returned a malformed or mismatched ${part}.`);
}

const common = ['version', 'spec', 'model', 'outcome', 'seconds', 'unchecked', 'expected', 'expectation_matched', 'passed'];
const fieldsByStage = {
  check: new Set([...common, 'distinct', 'generated', 'depth', 'trace', 'witnesses', 'trace_kind', 'back_to', 'back_step']),
  prove: new Set([...common, 'obligations', 'proved', 'failed', 'unknown', 'failures', 'unknowns']),
};

const plainNumber = (x) => Number.isFinite(x) && !Object.is(x, -0) && (!Number.isInteger(x) || Number.isSafeInteger(x));
const nonzeroInteger = /^-?[1-9]\d*$/;

function count(value) {
  if (object(value) && Object.hasOwn(value, '#bigint')) throw new Error('Spock reported a count Forma cannot keep exactly.');
  return Number.isSafeInteger(value) && value >= 0;
}

// Keep the digits of a large integer without rounding. Counts still require
// safe numbers. The caller says whose text could not be read.
export function exactly(source, malformed, inexact) {
  try {
    return uniqueJSON(source, (value, digits) => {
      if (plainNumber(value)) return value;
      if (nonzeroInteger.test(digits)) return { '#bigint': digits };
      throw new Error(inexact);
    });
  } catch (error) {
    throw error instanceof SyntaxError ? new Error(malformed) : error;
  }
}

// JSONL has one report per selected model. Parsing the whole stream refuses a suite or a partial answer.
export const readReport = (output) =>
  exactly(output, 'Spock did not return one JSON report.', 'Spock reported a number Forma cannot keep exactly.');

export function readSpock({ file, target, operation }, report) {
  requireReport(object(report) && report.version === 1 && report.spec === file && report.model === target, 'model report');
  requireReport(object(report.outcome) && texts(report.unchecked) && plainNumber(report.seconds) && report.seconds >= 0, 'native report');
  if (report.outcome.kind === 'error') throw new Error(`Spock could not answer. ${report.outcome.message}`);
  const stage = operation === 'check' ? 'check report' : 'proof report';
  requireReport(Object.keys(report).every((k) => fieldsByStage[operation].has(k)) &&
    text(report.expected) && typeof report.expectation_matched === 'boolean' && typeof report.passed === 'boolean', stage);
  return operation === 'prove' ? proof(report) : search(report);
}

// A saved state or argument must still carry the exact digits at every level.
function modelValue(value) {
  if (typeof value === 'number') return plainNumber(value);
  if (Array.isArray(value)) return value.every(modelValue);
  if (!object(value)) return true;
  if (!Object.hasOwn(value, '#bigint')) return Object.values(value).every(modelValue);
  const digits = value['#bigint'];
  return Object.keys(value).length === 1 && typeof digits === 'string' &&
    nonzeroInteger.test(digits) && !Number.isSafeInteger(Number(digits));
}

const state = (x) => object(x) && !Object.hasOwn(x, '#bigint') && Object.values(x).every(modelValue);

function action(step) {
  requireReport(object(step) && Array.isArray(step.args) && step.args.every(modelValue) &&
    (step.action === null ? !step.args.length : text(step.action)), 'action');
  return step.args.length ? `${step.action}(${step.args.map(modelText).join(', ')})` : step.action;
}

// Keep arguments separate from the display name when comparing histories.
// An omitted argument list and an empty one both record no arguments.
export function historyStep(label, args, values) {
  const empty = args === undefined || (Array.isArray(args) && !args.length);
  return { label, ...(empty ? {} : { args }), values };
}

function trace(steps, splitArgs = false) {
  requireReport(Array.isArray(steps) && steps.length > 0, 'trace');
  return steps.map((step, i) => {
    const label = action(step);
    requireReport(state(step.state) && (i === 0 ? label === null : label !== null), 'trace step');
    if (splitArgs) return historyStep(step.action ?? 'Initial state', step.args, step.state);
    return { label: label ?? 'Initial state', values: step.state };
  });
}

// The report can contain a failing trace and several independent successful paths.
export function spockPaths(report) {
  const paths = [];
  if (report.trace?.length) paths.push({ label: 'Trace', steps: trace(report.trace, true) });
  for (const witness of report.witnesses ?? []) {
    paths.push({ label: 'Witness · ' + witness.name + ' · ' + witness.kind, steps: trace(witness.trace, true) });
  }
  return paths;
}

// What a search found false. The other requirements can stay unchecked
// beside it. A property about all that can follow a state is false without
// one run to blame, and the report then marks its trace.
export function violated({ outcome, trace }) {
  if (!Array.isArray(trace) || !trace.length) return;
  const { kind, name } = outcome;
  if (kind === 'deadlock') return kind;
  if (kind === 'step_property' && trace.length > 1) return `step property ${name}`;
  if (kind === 'invariant' || kind === 'property') return `${kind} ${name}`;
}

function search(report) {
  const { model, distinct, generated, depth, unchecked, trace_kind, back_to, back_step, witnesses = [] } = report;
  const { kind, name } = report.outcome;
  requireReport([distinct, generated, depth].every(count) && generated >= distinct && Array.isArray(report.trace), 'check report');
  requireReport(['ok', 'assumption', 'invariant', 'step_property', 'property', 'deadlock'].includes(kind) &&
    (['ok', 'deadlock'].includes(kind) ? name === undefined : text(name)) &&
    Object.keys(report.outcome).length === (name === undefined ? 1 : 2), 'check outcome');
  const states = distinct === 1 ? '1 distinct state' : `${distinct} distinct states`;
  const violation = violated(report);
  let detail = `Spock check returned ${kind}${name ? ' ' + name : ''} for model ${model}.`;
  if (violation === 'deadlock') detail = `Spock check found a deadlock in model ${model}.`;
  else if (violation && !trace_kind) detail = `Spock check found a run in model ${model} that violates ${violation}.`;
  else if (violation) detail = `Spock check found ${violation} false in model ${model}.`;
  detail += ` ${states}, ${generated} generated, depth ${depth}.`;
  let steps = [];
  let outcome = 'inconclusive';
  if (kind === 'ok' || kind === 'assumption') {
    requireReport(report.trace.length === 0, 'check trace');
    if (kind === 'ok' && distinct > 0 && depth > 0) outcome = 'no-counterexample';
    else if (kind === 'ok') detail += ' The report shows no complete, nonempty search.';
    else detail += ' The assumption failed before the search began.';
  } else {
    steps = trace(report.trace);
    requireReport(kind !== 'step_property' || steps.length > 1, 'step property trace');
    if (violation) outcome = 'counterexample';
  }
  if (trace_kind !== undefined) {
    requireReport(kind === 'property' && ['branching_prefix', 'probability_initial'].includes(trace_kind), 'trace kind');
    detail += ' The search was complete. This property is about everything that can follow the last state shown, so no single run breaks it.';
  }
  if (back_to !== undefined || back_step !== undefined) {
    requireReport(kind === 'property' && !trace_kind && count(back_to) && back_to < steps.length, 'loop');
    if (back_step === undefined) {
      requireReport(back_to === steps.length - 1, 'stutter');
      detail += ' The last state stutters.';
    } else {
      const label = action(back_step);
      requireReport(text(label), 'loop action');
      detail += ` ${label} returns to state ${back_to + 1}.`;
    }
  }
  requireReport(Array.isArray(witnesses), 'witnesses');
  for (const witness of witnesses) {
    requireReport(object(witness) && text(witness.name) && ['reachability', 'fair_reachability'].includes(witness.kind), 'witness');
    const path = trace(witness.trace);
    detail += ` A ${witness.kind} witness reaches ${witness.name} in ${path.length} ${path.length === 1 ? 'state' : 'states'}.`;
    if (outcome === 'no-counterexample') {
      steps = path;
      outcome = 'witness';
    }
  }
  if (unchecked.length) {
    // One false property is news, whatever else is left to check.
    if (!violation) outcome = 'inconclusive';
    detail += ` Unchecked requirements include ${unchecked.join(', ')}.`;
  }
  return { outcome, detail, steps };
}

const obligationKinds = new Set(['vacuity', 'init_type', 'init_inductive', 'init_property', 'step_type',
  'step_inductive', 'safety_invariant', 'step_property', 'well_defined']);
const obligation = (item) => object(item) && obligationKinds.has(item.kind) && text(item.label);

function checkFailure(failure) {
  requireReport(obligation(failure) && text(failure.target) &&
    (failure.action === null || text(failure.action)), 'failed obligation');
  for (const step of [failure.pre, failure.post]) {
    if (step === undefined) continue;
    action(step);
    requireReport(state(step.state), 'proof state');
  }
  const reach = failure.reachability;
  if (reach === undefined) return;
  requireReport(object(reach) && (reach.kind === 'unreachable' ? count(reach.depth) :
    reach.kind === 'reachable' && count(reach.steps) && trace(reach.witness).length === reach.steps + 1), 'reachability report');
}

// A failed obligation may start from an unreachable state. Keep induction and reachability
// diagnostics in the proof report, separate from the steps of an explicit-state search.
function proof(report) {
  const { model, obligations, proved, failed, unknown, unchecked, failures = [], unknowns = [] } = report;
  const { kind } = report.outcome;
  requireReport([obligations, proved, failed, unknown].every(count) && obligations === proved + failed + unknown, 'proof report');
  requireReport(Object.keys(report.outcome).length === 1 && kind === (failed ? 'failed' : unknown ? 'unknown' : 'proved') &&
    Array.isArray(failures) && failures.length === failed && Array.isArray(unknowns) && unknowns.length === unknown, 'proof outcome');
  let detail = `Spock prove checked model ${model}. ${proved} of ${obligations} obligations proved, ${failed} failed, ${unknown} unknown.`;
  for (const failure of failures) {
    checkFailure(failure);
    detail += ` Failed ${failure.kind} obligation “${failure.label}”.`;
  }
  for (const pending of unknowns) {
    requireReport(obligation(pending) && text(pending.reason), 'unknown obligation');
    detail += ` Unknown ${pending.kind} obligation “${pending.label}” (${pending.reason}).`;
  }
  if (unchecked.length) detail += ` Unchecked requirements include ${unchecked.join(', ')}.`;
  const complete = kind === 'proved' && obligations > 0 && unchecked.length === 0;
  return { outcome: complete ? 'proved' : 'inconclusive', detail, steps: [] };
}
