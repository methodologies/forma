// Spock 0.17.0, checks.md §attachment and §tools. Only examination starts a tool.
import { execFile } from 'node:child_process';
import { access, constants, mkdir, mkdtemp, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, isAbsolute, join, relative, sep } from 'node:path';
import { promisify } from 'node:util';
import { modelText, uniqueJSON } from './json.mjs';

const VERSION = '0.17.0';
const execute = promisify(execFile);
const object = (x) => x !== null && typeof x === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(x));
const text = (x) => typeof x === 'string' && !!x.trim() && x.isWellFormed() && !x.includes('\0');
const texts = (xs) => Array.isArray(xs) && [...xs].every(text);

// Check the declaration when saving, skipping literals, line comments and nested block comments.
// Spock resolves the body, inherited settings and imports at examination.
function declaresModel(source, target) {
  const tokens = /\/\/[^\n]*|\/\*|"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'|\w+|\S/g;
  const comments = /\/\*|\*\//g;
  let before, previous, match;
  let found = 0;
  while ((match = tokens.exec(source))) {
    const token = match[0];
    if (token.startsWith('//')) continue;
    if (token === '/*') {
      comments.lastIndex = tokens.lastIndex;
      let depth = 1;
      while (depth) {
        const next = comments.exec(source);
        if (!next) throw new Error('Close the block comment in the Spock source.');
        depth += next[0] === '/*' ? 1 : -1;
      }
      tokens.lastIndex = comments.lastIndex;
      continue;
    }
    if (token === '"' || token === "'") throw new Error('Close the literal in the Spock source.');
    if (before === 'model' && previous === target && token === '{') found++;
    before = previous;
    previous = token;
  }
  return found === 1;
}

/** Saving and reading an examination require neither Spock nor a solver. */
export function validateSpock(question, files) {
  const fields = ['id', 'ask', 'engine', 'operation', 'file', 'target', 'scope', 'assumptions', 'limits'];
  if (!object(question) || Object.keys(question).length !== fields.length || !fields.every((k) => Object.hasOwn(question, k))) {
    throw new Error('Give the fields of one Spock question.');
  }
  const { id, ask, engine, operation, file, target, scope, assumptions, limits } = question;
  if (engine !== 'spock' || !['check', 'prove'].includes(operation)) throw new Error('Use spock check or spock prove.');
  if (!text(id) || !/^[a-z][a-z0-9-]{0,63}$/.test(id) || !text(ask) || !text(scope) || !texts(assumptions) || !texts(limits) || !limits.length) {
    throw new Error('Give the Spock question an id, ask, scope, assumptions and at least one limit.');
  }
  if (!text(target) || !/^(?:[A-Za-z]\w*|_\w+)$/.test(target)) throw new Error('Give target as one Spock model name.');
  if (!object(files) || !text(file) || !file.endsWith('.spock') || !Object.hasOwn(files, file) || !text(files[file])) {
    throw new Error('Give file as the name of a nonempty .spock file in the packet.');
  }
  const names = new Set();
  for (const [name, source] of Object.entries(files)) {
    if (!/^[A-Za-z0-9_][\w.-]{0,119}$/.test(name) || names.has(name.toLowerCase())) {
      throw new Error('Give each native file a distinct plain ASCII basename.');
    }
    if (!text(source) || Buffer.byteLength(source) > 1024 * 1024) throw new Error(`Give ${name} as nonblank UTF-8 text up to 1 MiB.`);
    names.add(name.toLowerCase());
  }
  if (names.size > 63) throw new Error('Supply at most 63 native files.');
  if (!declaresModel(files[file], target)) throw new Error(`Give ${file} exactly one model named ${target}.`);
}

function inside(root, path) {
  const part = relative(root, path);
  return part !== '..' && !part.startsWith(`..${sep}`) && !isAbsolute(part);
}

async function executable(name, root, project) {
  const path = process.env[name];
  const help = `Set ${name} to the absolute path of a trusted executable outside the project.`;
  if (!path || !isAbsolute(path) || inside(root, path) || inside(project, path)) throw new Error(help);
  const resolved = await realpath(path).catch(() => null);
  if (!resolved || inside(project, resolved) || !(await stat(resolved)).isFile()) throw new Error(help);
  await access(resolved, constants.X_OK).catch(() => { throw new Error(help); });
  return resolved;
}

function failureReason(error) {
  if (error.killed) return 'The tool stopped or reached a limit of 120 seconds or 16 MiB of output.';
  const output = String(error.stderr ?? '').trim() || String(error.stdout ?? '').trim() || error.message;
  // A selection error is on stderr. An engine error is the outcome of the selected model.
  try {
    const report = JSON.parse(output);
    const message = report.outcome?.message ?? report.message;
    if (text(message)) return message.slice(0, 800);
  } catch { /* Inspection prints diagnostics as text. */ }
  return output.slice(0, 800);
}

async function invoke(tool, args, cwd, report = false) {
  const env = { PATH: join(cwd, 'bin'), HOME: cwd, TMPDIR: cwd, NO_COLOR: '1' };
  const options = { cwd, env, timeout: 120_000, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024, encoding: 'buffer' };
  const { stdout } = await execute(tool, args, options).catch((error) => {
    // Violations and unresolved proof obligations also have nonzero exits. Only the report says what happened.
    if (report && [10, 11, 12, 13, 15].includes(error.code) && !error.signal && !error.killed) return error;
    throw new Error(`Spock could not finish ${args[0]}. ${failureReason(error)}`);
  });
  return new TextDecoder('utf-8', { fatal: true }).decode(stdout);
}

// The lowered model resolves inheritance and imports. Spock can otherwise prove implicit type obligations
// alone, and check can switch to proof on an abstract model. Only the proof inspection allows unbound inputs.
function inspect(ir, { operation, file, target }) {
  const models = [...ir.matchAll(/^    model: Model \{\n([\s\S]*?)^    \},$/gm)];
  const model = models[0]?.[1];
  if (!ir.startsWith(`Program {\n    files: [\n        "${file}",\n`) || models.length !== 1 ||
      !model.startsWith(`        name: "${target}",\n`)) throw new Error(`Spock did not select just model ${target} in ${file}.`);
  const property = /^        (?:invariants|inductive|step_properties|properties): \[\n            (?:FnId\(|Property \{)$/m.test(model);
  if (!property && !(operation === 'check' && /^        deadlock: true,$/m.test(model))) {
    throw new Error(`Spock model ${target} has no property for ${operation}.`);
  }
}

/** The npm launcher finds Node by name and Spock finds Z3 by name. Neither sees the caller's PATH. */
export async function runSpock(question, files, root) {
  validateSpock(question, files);
  const { operation, file, target } = question;
  const sources = Object.entries(files).filter(([name]) => name.endsWith('.spock'));
  if (!text(root) || !isAbsolute(root)) throw new Error('Give Spock the absolute project root.');
  const project = await realpath(root);
  const spock = await executable('FORMA_SPOCK', root, project);
  const prove = operation === 'prove';
  const solver = prove && await executable('FORMA_Z3', root, project);
  const work = await mkdtemp(join(tmpdir(), 'forma-spock-'));
  try {
    if (!isAbsolute(work) || work.includes(delimiter)) throw new Error('Use an absolute temporary folder with no path separator in its name.');
    await mkdir(join(work, 'bin'));
    const node = await realpath(process.execPath);
    if (!inside(project, node)) await symlink(node, join(work, 'bin', 'node'));
    if ((await invoke(spock, ['--version'], work)).trim() !== `spock ${VERSION}`) throw new Error(`FORMA_SPOCK must supply Spock ${VERSION}.`);
    let version = VERSION;
    if (prove) {
      const z3 = /^Z3 version (\d+\.\d+\.\d+(?:\.\d+)?)(?: [^\r\n]*)?$/.exec((await invoke(solver, ['--version'], work)).trim());
      if (!z3) throw new Error('FORMA_Z3 did not report a Z3 version.');
      version += ` (Z3 ${z3[1]})`;
      await symlink(solver, join(work, 'bin', 'z3'));
    }
    for (const [name, source] of sources) await writeFile(join(work, name), source, { flag: 'wx' });
    const selection = ['--model', target, '--root', '.', '--workers', '1', '--no-cache', '--', file];
    const ir = await invoke(spock, ['check', '--ir', '--no-config', ...(prove ? ['--symbolic'] : []), ...selection], work);
    inspect(ir, { operation, file, target });
    const flags = prove ? ['--solver', 'z3', '--timeout', '10'] : ['--no-config', '--exact', '--max-distinct', '1000000'];
    const output = await invoke(spock, [operation, '--json', '--ignore-expect', ...flags, ...selection], work, true);
    const native = readReport(output);
    return { version, native, ...readSpock(question, native) };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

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

// JSONL has one report per selected model. Parsing the whole stream refuses a suite or a partial answer.
function readReport(output) {
  let report;
  try {
    report = uniqueJSON(output, (value, digits) => {
      if (plainNumber(value)) return value;
      // Keep the token's digits in Quint's trace format. Counts still require safe numbers.
      if (nonzeroInteger.test(digits)) return { '#bigint': digits };
      throw new Error('Spock reported a number Forma cannot keep exactly.');
    });
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('Spock did not return one JSON report.');
    throw error;
  }
  return report;
}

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

function trace(steps) {
  requireReport(Array.isArray(steps) && steps.length > 0, 'trace');
  return steps.map((step, i) => {
    const label = action(step);
    requireReport(state(step.state) && (i === 0 ? label === null : label !== null), 'trace step');
    return { label: label ?? 'Initial state', values: step.state };
  });
}

// The report can contain a failing trace and several independent successful paths.
export function spockPaths(report) {
  const paths = [];
  if (report.trace?.length) paths.push({ label: 'Trace', steps: trace(report.trace) });
  for (const witness of report.witnesses ?? []) {
    paths.push({ label: 'Witness · ' + witness.name + ' · ' + witness.kind, steps: trace(witness.trace) });
  }
  return paths;
}

// A check can demonstrate a violation even when Spock leaves other requirements unchecked.
export function spockRunViolation({ outcome, trace, trace_kind }) {
  if (trace_kind !== undefined || !Array.isArray(trace) || !trace.length) return;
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
  const violation = spockRunViolation(report);
  let detail = `Spock check returned ${kind}${name ? ' ' + name : ''} for ${model}.`;
  if (violation === 'deadlock') detail = `Spock check found a deadlock in model ${model}.`;
  else if (violation) detail = `Spock check found a run in model ${model} that violates ${violation}.`;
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
    detail += ` The ${trace_kind} alone cannot show a violating run.`;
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
    outcome = 'inconclusive';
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
  let detail = `Spock prove checked ${model}. ${proved} of ${obligations} obligations proved, ${failed} failed, ${unknown} unknown.`;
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
