import { basename } from 'node:path';
import { object } from '../definition.mjs';
import { requireThat as check } from '../project.mjs';
import { supportsRuntime } from './driver.mjs';
import { readReport } from './report.mjs';

const names = (v) => Array.isArray(v) && v.every((s) => typeof s === 'string' && s.length > 0);
const count = (n) => Number.isSafeInteger(n) && n >= 0;

export function events(source) {
  const rows = [];
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    let event;
    try { event = readReport(line); }
    catch (e) { throw new Error(`Observation line ${index + 1} — ${e.message}`); }
    check(object(event) && object(event.state), `Observation line ${index + 1} needs a state object.`);
    rows.push({ line: index + 1, event });
  }
  check(rows.length, 'Give at least one recorded observation.');
  return rows;
}

export function omissions(required, rows) {
  return required.filter((field) => rows.some((row) => !Object.hasOwn(row ?? {}, field)));
}

// Derive this from the saved native result, including records made
// before the explanatory text was added to the drive report.
export function pathViolation(operation, native) {
  if (operation === 'test' && (native.actual.startsWith('invariant(') || native.actual.startsWith('property('))) {
    return native.actual;
  }
  if (operation === 'trace' && ['invariant', 'step_property'].includes(native.outcome.kind)) {
    const { kind, name, line } = native.outcome;
    return `${kind.replace('_', ' ')} ${name} at line ${line}`;
  }
}

export function readTrace(input, native) {
  const { experiment: q, models, trace } = input;
  const { outcome, coverage, behavior, matched, states, most } = native ?? {};
  check(native?.version === 1 && native.spec === basename(models[0].file) && native.model === q.target &&
    native.trace === basename(q.trace) && ['matches', 'diverges', 'coverage', 'invariant', 'step_property'].includes(outcome?.kind),
  native?.outcome?.message || 'Spock returned a malformed or mismatched observation report.');
  const rows = events(trace.source);
  const violation = outcome.kind === 'invariant' || outcome.kind === 'step_property';
  const diverged = outcome.kind === 'diverges';
  check((most === undefined || count(most)) && count(matched) && count(states) && matched <= states && states === rows.length &&
    (violation || diverged ? matched < states && outcome.line === rows[matched].line : matched === states) &&
    (!diverged || Array.isArray(outcome.misses)) &&
    (!violation || (typeof outcome.name === 'string' && outcome.name.trim() &&
      (outcome.kind !== 'step_property' || matched > 0))) &&
    Array.isArray(behavior) && behavior.length === matched + Number(violation) &&
    behavior.every((step, i) => object(step?.state) && step.line === rows[i].line) &&
    names(coverage?.observed_fields) && names(coverage.missing_fields) && names(coverage.missing_actions),
  'Spock returned an inconsistent history or coverage.');
  const missing = omissions(q.observes, rows.map((r) => r.event.state));
  const result = outcome.kind === 'coverage' || missing.length ? 'inconclusive' :
    violation ? 'counterexample' : outcome.kind;
  let detail = `${matched} of ${states} observations match ${q.target}.`;
  if (violation) detail += ` The model path violates ${pathViolation('trace', native)}.`;
  if (diverged) detail += ` First divergence at line ${outcome.line}.`;
  if (missing.length) detail += ` Missing required observations on one or more lines: ${missing.join(', ')}.`;
  if (outcome.kind === 'coverage') detail += ' ' + outcome.errors.join(' ');
  return { outcome: result, detail, missing };
}

export function selection(input, list) {
  const q = input.experiment;
  const config = list?.[0];
  if (Array.isArray(list) && list.length === 1 && config?.name === q.test &&
      typeof config.model === 'string' && config.model !== q.target) {
    throw new Error(`Test ${q.test} selects model ${config.model}, but the experiment selects ${q.target}. ` +
      'To try another target, use trial --source with a copy whose test block selects that target, alongside --target. No driver ran.');
  }
  check(Array.isArray(list) && list.length === 1 && config?.spec === basename(input.models[0].file) &&
    config.name === q.test && config.model === q.target && config.mode === 'drive' &&
    supportsRuntime(config.runtime) && config.entry === q.driver && !q.driver.includes('=') &&
    names(config.args) && count(config.seeds) && config.seeds > 0 && count(config.steps) && config.steps > 0,
  `Expected exactly test ${q.test} driving ${q.target} with the node, js or exec entry “${q.driver}”. Check the experiment and the native test block.`);
  return config;
}

export function readTest(input, native, config, episodes) {
  const q = input.experiment;
  check(object(native) && ['name', 'model', 'entry', 'spec', 'mode', 'runtime'].every((k) => native[k] === config[k]),
    'Spock returned a mismatched test report.');
  check(native.actual !== 'error', native.detail || 'The test driver failed.');
  check(typeof native.actual === 'string' && count(native.seeds_run) && native.seeds_run > 0 &&
    native.seeds_run <= config.seeds && (native.actual !== 'ok' || native.seeds_run === config.seeds) &&
    count(native.fields_total) && count(native.fields_covered) && native.fields_covered <= native.fields_total &&
    count(native.actions_total) && count(native.actions_covered) && native.actions_covered <= native.actions_total &&
    names(native.missing_fields) && names(native.missing_actions), 'Spock returned invalid test coverage.');
  check(episodes.length >= native.seeds_run && episodes.every((episode) => episode.length &&
    episode.every(({ request, response }, index) => request?.op === (index ? 'step' : 'reset') && object(response))),
  'Missing, incomplete or invalid driver transcript.');
  const missing = omissions(q.observes, episodes.flat().map(({ response }) => response.state));
  const mismatch = ['diverges', 'refused_enabled'].includes(native.actual);
  let outcome = 'inconclusive';
  if (!missing.length) {
    if (mismatch) outcome = 'diverges';
    else if (native.actual === 'ok') outcome = 'matches';
  }
  let detail = `Spock test ${q.test} returned ${native.actual} after ${native.seeds_run} of ${config.seeds} seeds.`;
  // Spock may reset many times while shrinking. Preserve the order and
  // identify the original run, rather than the last attempted reduction.
  const first = count(native.failed_seed) ? episodes.findIndex(([p]) => p.request.seed === native.failed_seed) : -1;
  const failureEpisode = first < 0 ? undefined : first + 1;
  if (mismatch) check(failureEpisode, 'The driver transcript omits the failing seed.');
  if (failureEpisode) detail += ` Failure at seed ${native.failed_seed}, episode ${failureEpisode} of ${episodes.length}.`;
  detail += ` Covered ${native.actions_covered}/${native.actions_total} actions and ${native.fields_covered}/${native.fields_total} fields.`;
  if (pathViolation('test', native)) {
    detail += ' A property failed on the model path. Check the model separately before attributing the failure to the program.';
  }
  if (missing.length) detail += ` Missing required observations: ${missing.join(', ')}.`;
  return { outcome, detail, missing, ...(failureEpisode && { failureEpisode }) };
}
