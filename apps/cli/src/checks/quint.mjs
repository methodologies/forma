// One named invariant in Quint's JavaScript simulator (checks.md §attachment and §tools).
import { execFile } from 'node:child_process';
import { access, constants, lstat, mkdtemp, readFile, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, isAbsolute, join, relative, sep } from 'node:path';
import { isDeepStrictEqual, promisify } from 'node:util';
import { uniqueJSON } from './json.mjs';

const VERSION = '0.35.0';
const simulation = { backend: 'typescript', init: 'init', step: 'step', seed: 1, maxSamples: 100, maxSteps: 20, nTraces: 1 };
const execute = promisify(execFile);
const object = (x) => x !== null && typeof x === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(x));
const text = (x) => typeof x === 'string' && !!x.trim() && x.isWellFormed() && !x.includes('\0');
const texts = (xs) => Array.isArray(xs) && [...xs].every(text);

// Imports can read files while Quint parses. Check the source before even typechecking it.
// Strings and comments cannot supply a declaration or hide a second module.
function standalone(source, file, target) {
  const code = source.replace(/(?:^#!|\/\/)[^\n]*|\/\*[\s\S]*?\*\/|\/\*|"[^"]*"|"/g, (part) => {
    if (part === '/*' || part === '"') throw new Error(`Close all comments and strings in ${file}.`);
    return part.startsWith('"') ? '""' : ' ';
  });
  const head = /^\s*module\s+([A-Za-z_]\w*)\s*\{/.exec(code);
  // A source clause contains a string. A record may legitimately have a field called from.
  if (!head || `${head[1]}.qnt` !== file || !/\}\s*$/.test(code) || /\b(module|import)\b|\bfrom\s*""/.test(code.slice(head[0].length))) {
    throw new Error(`Give ${file} one standalone Quint module named after the file, without imports.`);
  }
  // Quint resolves inferred types and aliases. Only declarations in the module itself can be selected.
  const declarations = [];
  let depth = 0;
  for (const [part, kind, name] of code.matchAll(/[{}]|\b(action|invariant|val)\s+(\w+)\s*(?::\s*(?:bool|[A-Z]\w*)\s*)?=(?!=)/g)) {
    if (part === '{') depth++;
    else if (part === '}') depth--;
    else if (depth === 1 && ['init', 'step', target].includes(name)) declarations.push({ kind, name });
  }
  if (depth !== 0 || declarations.length !== 3 || !['init', 'step', target].every((name) =>
    declarations.some((d) => d.name === name && (name === target ? d.kind !== 'action' : d.kind === 'action')))) {
    throw new Error(`Give ${file} init and step actions and a Boolean invariant or val named ${target}.`);
  }
}

/** Check just this source without loading or executing a tool. */
export function validateQuint(q, files) {
  const fields = ['id', 'ask', 'engine', 'operation', 'file', 'target', 'scope', 'assumptions', 'limits'];
  if (!object(q) || Object.keys(q).length !== fields.length || !fields.every((key) => Object.hasOwn(q, key))) {
    throw new Error('Give the fields of one Quint question.');
  }
  const { id, ask, engine, operation, file, target, scope, assumptions, limits } = q;
  if (engine !== 'quint' || operation !== 'simulate') throw new Error('Use quint simulate.');
  if (!text(id) || !/^[a-z][a-z0-9-]{0,63}$/.test(id) || !text(ask) || !text(scope) || !texts(assumptions) || !texts(limits) || !limits.length) {
    throw new Error('Give the Quint question an id, ask, scope, assumptions and at least one limit.');
  }
  if (!text(target) || !/^[A-Za-z_]\w*$/.test(target) || ['_', 'true', 'false', 'init', 'step'].includes(target)) {
    throw new Error('Give target as one Quint invariant name.');
  }
  if (!object(files) || !text(file) || !/^[A-Za-z_]\w{0,115}\.qnt$/.test(file) || !Object.hasOwn(files, file)) {
    throw new Error('Give file as the name of a nonempty .qnt file in the packet.');
  }
  const source = files[file];
  if (!text(source) || Buffer.byteLength(source) > 1024 * 1024) throw new Error('Give the .qnt file as nonempty UTF-8 text up to 1 MiB.');
  standalone(source, file, target);
  return { source, file, target, operation, scope, assumptions: [...assumptions], limits: [...limits] };
}

function inside(root, path) {
  const part = relative(root, path);
  return part !== '..' && !part.startsWith(`..${sep}`) && !isAbsolute(part);
}

async function executable(root) {
  const path = process.env.FORMA_QUINT;
  const help = 'Set FORMA_QUINT to the absolute path of a trusted Quint executable outside the project.';
  if (!text(root) || !isAbsolute(root)) throw new Error('Give Quint the absolute project root.');
  const project = await realpath(root);
  if (!path || !isAbsolute(path) || inside(root, path) || inside(project, path)) throw new Error(help);
  const parent = await realpath(dirname(path)).catch(() => null);
  const resolved = await realpath(path).catch(() => null);
  if (!parent || inside(project, parent) || !resolved || inside(project, resolved) || !(await stat(resolved)).isFile()) throw new Error(help);
  await access(resolved, constants.X_OK).catch(() => { throw new Error(help); });
  return resolved;
}

async function invoke(tool, cwd, args) {
  const options = {
    cwd, env: { HOME: cwd, TMPDIR: cwd, PATH: cwd, NO_COLOR: '1' },
    timeout: 30_000, killSignal: 'SIGKILL', maxBuffer: 1024 * 1024,
  };
  try {
    const { stdout } = await execute(tool, args, options);
    return { code: 0, stdout };
  } catch (error) {
    // Quint also exits one on a violation. Require a native answer before interpreting it.
    if (error.code === 1 && !error.signal && !error.killed && args[0] !== '--version') return { code: 1 };
    const reason = error.killed ? 'It exceeded its time or output limit.' : 'Check FORMA_QUINT.';
    throw new Error(`Quint could not finish ${args[0]}. ${reason}`);
  }
}

async function readReport(path, stage) {
  let report;
  try {
    const info = await lstat(path);
    if (!info.isFile() || info.size > 16 * 1024 * 1024) throw new Error();
    const source = new TextDecoder('utf-8', { fatal: true }).decode(await readFile(path));
    report = uniqueJSON(source, (value, digits) => {
      // Quint integers have no precision limit. Keep their digits in Quint's trace format.
      if (Number.isSafeInteger(value)) return value;
      if (!/^-?\d+$/.test(digits)) throw new Error();
      return { '#bigint': digits };
    });
  } catch {
    throw new Error(`Quint did not return a readable ${stage} report.`);
  }
  const reason = report?.errors?.[0]?.explanation;
  if (text(reason)) throw new Error(`Quint could not finish ${stage}. ${reason.slice(0, 600)}`);
  const fields = ['stage', 'warnings', 'modules', 'table', 'types', 'effects', 'errors'];
  if (stage === 'running') fields.push('status', 'trace', 'seed', 'message');
  if (report?.stage !== stage || !Object.keys(report).every((key) => fields.includes(key)) ||
      !Array.isArray(report.errors) || report.errors.length || !Array.isArray(report.warnings) ||
      !Array.isArray(report.modules) || report.modules.length !== 1 || !object(report.types) || !object(report.table) || !object(report.effects)) {
    throw new Error(`Quint did not return a valid ${stage} report for one module.`);
  }
  return report;
}

function subject(typed, main, target) {
  const [module] = typed.modules;
  const defs = module?.declarations;
  if (module?.name !== main || !Array.isArray(defs) || !defs.every((d) => object(d) && !['import', 'instance'].includes(d.kind))) {
    throw new Error(`Quint did not typecheck the standalone module ${main}.`);
  }
  for (const name of ['init', 'step', target]) {
    const matches = defs.filter((d) => d.name === name);
    const [def] = matches;
    const kinds = name === target ? ['invariant', 'val'] : ['action'];
    if (matches.length !== 1 || def.kind !== 'def' || !kinds.includes(def.qualifier) || !object(def.expr) ||
        !Number.isSafeInteger(def.id) || typed.table[def.id]?.name !== name || typed.types[def.id]?.type?.kind !== 'bool') {
      throw new Error(`Quint did not find init and step actions and a Boolean invariant named ${target} in ${main}.`);
    }
  }
  return defs;
}

// In 0.35.0, run adds the resolved command-line names to the typecheck lookup table.
// It resolves properties first, then the actions and properties used by the simulator.
function checkSelection(typed, report, defs, target) {
  const extra = Object.keys(report.table).filter((key) => !Object.hasOwn(typed.table, key)).map((key) => report.table[key]);
  const observations = defs.filter((d) => d.qualifier === 'observation').sort((a, b) => a.id - b.id).map((d) => d.name);
  const properties = [target, ...observations];
  const names = [...properties, 'init', 'step', ...properties];
  if (!isDeepStrictEqual(typed.modules, report.modules) || !isDeepStrictEqual(typed.types, report.types) ||
      !isDeepStrictEqual(typed.effects, report.effects) || !Object.keys(typed.table).every((k) => isDeepStrictEqual(typed.table[k], report.table[k])) ||
      extra.length !== names.length || !names.every((name, i) => {
        const def = defs.find((d) => d.name === name);
        const selected = extra[i];
        return selected?.kind === 'def' && selected.name === name && selected.id === def.id &&
          selected.qualifier === def.qualifier && isDeepStrictEqual(selected.expr, def.expr);
      })) {
    throw new Error(`Quint did not simulate the checked module with init, step and ${target}.`);
  }
}

function malformed() {
  throw new Error('Quint returned a malformed state trace.');
}

function valueOf(expr) {
  if (!object(expr) || expr.id !== 0) malformed();
  const { kind, value, opcode, args } = expr;
  if (kind === 'int' && (Number.isSafeInteger(value) || (object(value) && typeof value['#bigint'] === 'string' &&
      Object.keys(value).length === 1 && /^-?\d+$/.test(value['#bigint'])))) return value;
  if (kind === 'str' && typeof value === 'string' && value.isWellFormed()) return value;
  if (kind === 'bool' && typeof value === 'boolean') return value;
  if (kind !== 'app' || !Array.isArray(args)) malformed();
  const items = args.map(valueOf);
  if (opcode === 'List') return items;
  if (opcode === 'Set') return { '#set': items };
  if (opcode === 'Tup') return { '#tup': items };
  if (opcode === 'Map' && items.every((p) => p?.['#tup']?.length === 2)) return { '#map': items.map((p) => p['#tup']) };
  if (opcode === 'variant' && items.length === 2 && text(items[0])) return { tag: items[0], value: items[1] };
  if (opcode !== 'Rec' || items.length % 2 !== 0) malformed();
  const fields = new Map();
  for (let i = 0; i < items.length; i += 2) {
    if (!text(items[i]) || fields.has(items[i])) malformed();
    fields.set(items[i], items[i + 1]);
  }
  return Object.fromEntries(fields);
}

function trace(report, defs) {
  const vars = defs.filter((d) => d.kind === 'var');
  if (!Array.isArray(report.trace) || report.trace.length > simulation.maxSteps + 1 ||
      (report.status === 'violation' && !report.trace.length)) malformed();
  return report.trace.map((state, i) => {
    if (state?.kind !== 'app' || state.opcode !== 'Rec') malformed();
    const values = valueOf(state);
    if (Object.keys(values).length !== vars.length || !vars.every((v) => Object.hasOwn(values, v.name))) malformed();
    for (const v of vars) {
      const kind = report.types[v.id]?.type?.kind;
      const value = values[v.name];
      if (!kind || (kind === 'int' && !Number.isSafeInteger(value) && !value?.['#bigint']) ||
          (kind === 'bool' && typeof value !== 'boolean') || (kind === 'str' && typeof value !== 'string')) malformed();
    }
    return { label: i === 0 ? 'init' : 'step', values };
  });
}

export function readQuint({ file, target }, native) {
  const { report } = native;
  if (!object(report) || report.stage !== 'running' || !Array.isArray(report.modules) || report.modules.length !== 1 ||
      !object(report.types) || !object(report.table) || !Array.isArray(report.errors) || report.errors.length ||
      !Number.isSafeInteger(report.seed) || report.seed < 0) malformed();
  const defs = subject(report, file.slice(0, -4), target);
  const violated = report.status === 'violation' && report.message === 'Invariant violated';
  if (!violated && (report.status !== 'ok' || report.message !== undefined)) malformed();
  return { outcome: violated ? 'counterexample' : 'inconclusive', steps: trace(report, defs) };
}

/** Model inputs and tool arguments are fixed before any child starts (checks.md §tools). */
export async function runQuint(q, files, root) {
  const { source, file, target, operation, scope, assumptions, limits } = validateQuint(q, files);
  const main = file.slice(0, -4);
  const tool = await executable(root);
  const work = await mkdtemp(join(tmpdir(), 'forma-quint-'));
  try {
    if (!isAbsolute(work) || work.includes(delimiter)) throw new Error('Use an absolute temporary folder with no path separator in its name.');
    // The npm executable starts with /usr/bin/env node. Do not search the caller's PATH.
    await symlink(process.execPath, join(work, 'node'));
    if ((await invoke(tool, work, ['--version'])).stdout.trim() !== VERSION) throw new Error(`FORMA_QUINT must supply Quint ${VERSION}.`);
    await writeFile(join(work, file), source, { flag: 'wx' });
    const checked = await invoke(tool, work, ['typecheck', file, '--out', 'types.json']);
    const typed = await readReport(join(work, 'types.json'), 'typechecking');
    if (checked.code !== 0) throw new Error(`Quint could not typecheck ${file}.`);
    const defs = subject(typed, main, target);
    const { backend, init, step, seed, maxSamples, maxSteps, nTraces } = simulation;
    const { code } = await invoke(tool, work, [
      'run', file, '--main', main, '--backend', backend, '--init', init, '--step', step, '--invariants', target,
      '--seed', String(seed), '--max-samples', String(maxSamples), '--max-steps', String(maxSteps), '--n-traces', String(nTraces),
      '--out', 'run.json',
    ]);
    const report = await readReport(join(work, 'run.json'), 'running');
    checkSelection(typed, report, defs, target);
    const native = { operation, file, target, scope, assumptions, limits, ...simulation, report };
    if (code !== (report.status === 'violation' ? 1 : 0)) {
      throw new Error(`Quint did not give a consistent simulation result for ${target}.`);
    }
    const { outcome, steps } = readQuint(q, native);
    const violated = outcome === 'counterexample';
    const detail = violated ? `Quint found a counterexample to ${target}. The trace has seed ${report.seed}.`
      : steps.length ? `Quint found no violation of ${target} in a sample of up to ${maxSamples} runs of at most ${maxSteps} steps. The question remains open.`
      : `Quint returned no initial state for ${target}. The sample is inconclusive.`;
    return { outcome, version: VERSION, detail, steps, native };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
