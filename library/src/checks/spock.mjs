// The only boundary that launches the native tool. See spec/evidence.md.
import { execFile } from 'node:child_process';
import { access, constants, mkdir, mkdtemp, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, delimiter, isAbsolute, join, relative, sep } from 'node:path';
import { promisify } from 'node:util';
import { answered, comparison, differences, withFields } from '../inputs.mjs';
import { applicationFile, relativeTo, requireThat as check } from '../project.mjs';
import { bridge, replayEpisodes } from './driver.mjs';
import { inspect } from './obligations.mjs';
import { readReport } from './report.mjs';
import { events, selection } from './observations.mjs';

import { VERSION, interpret } from './evidence.mjs';
export { VERSION, inspect };
const execute = promisify(execFile);
const inside = (root, path) => {
  const part = relative(root, path);
  return part !== '..' && !part.startsWith('..' + sep) && !isAbsolute(part);
};

async function executable(name, root) {
  const path = process.env[name];
  const help = `Set ${name} to the absolute path of a trusted executable outside the project. ` +
    (path ? `It holds “${path}”.` : (name === 'FORMA_SPOCK' ? 'Install the tool with forma-toolchain.' :
      'Only a proof needs it, and forma-toolchain does not install it.') + ' See forma guide toolchain.');
  check(path && isAbsolute(path) && !inside(root, path), help);
  const resolved = await realpath(path).catch(() => null);
  check(resolved && !inside(root, resolved) && (await stat(resolved)).isFile(), help);
  await access(resolved, constants.X_OK).catch(() => { throw new Error(help); });
  return resolved;
}

function failureReason(error) {
  if (error.killed || error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') return 'Reached a limit of 120 seconds or 16 MiB of output.';
  const output = String(error.stderr ?? '').trim() || String(error.stdout ?? '').trim() || error.message;
  try {
    const report = JSON.parse(output);
    const message = report.outcome?.message ?? report.message;
    if (typeof message === 'string') return message.slice(0, 800);
  } catch { /* The model inspector prints diagnostics as plain text. */ }
  return output.slice(0, 800);
}

export async function temporary(root, run) {
  const work = await mkdtemp(join(tmpdir(), 'forma-spock-'));
  try {
    check(isAbsolute(work) && !work.includes(delimiter), 'Use an absolute temporary directory without a path-list separator.');
    const node = await realpath(process.execPath);
    check(!inside(root, node), 'Run Forma with a trusted Node installation outside the project.');
    const bin = join(work, 'bin');
    await mkdir(bin);
    await symlink(node, join(bin, 'node'));
    const env = { PATH: bin, HOME: work, TMPDIR: work, NO_COLOR: '1' };
    return await run(work, env);
  } finally { await rm(work, { recursive: true, force: true }); }
}

async function invoke(tool, args, cwd, env, exits = []) {
  const options = { cwd, env, timeout: 120_000, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024, encoding: 'buffer' };
  const { stdout } = await execute(tool, args, options).catch((error) => {
    // Violations and unresolved obligations can also have a nonzero exit.
    if (exits.includes(error.code) && !error.signal && !error.killed) return error;
    const reason = failureReason(error);
    const hint = reason.includes('branching properties with state or step constraints') ?
      '. Use a finite model without search constraints and state its limits. See forma guide model.' : '';
    throw new Error(`Spock could not ${args[0] === 'x' ? 'read this model' : 'finish ' + args[0]}. ${reason}${hint}`);
  });
  return new TextDecoder('utf-8', { fatal: true }).decode(stdout);
}

async function withSpock(root, input, run) {
  const spock = await executable('FORMA_SPOCK', root);
  const proof = input.experiment.operation === 'prove';
  const solver = proof && await executable('FORMA_Z3', root);
  return temporary(root, async (work, env) => {
    const call = (args, exits) => invoke(spock, args, work, env, exits);
    check((await call(['--version'])).trim() === 'spock ' + VERSION, `FORMA_SPOCK must supply Spock ${VERSION}.`);
    let version = VERSION;
    if (proof) {
      const z3 = /^Z3 version (\d+\.\d+\.\d+(?:\.\d+)?)(?: [^\r\n]*)?$/.exec((await invoke(solver, ['--version'], work, env)).trim());
      check(z3, 'FORMA_Z3 did not report a Z3 version.');
      version += ` (Z3 ${z3[1]})`;
      await symlink(solver, join(work, 'bin', 'z3'));
    }
    for (const { file: path, source } of input.models) {
      const file = basename(path);
      await writeFile(join(work, file), source, { flag: 'wx' });
    }
    return run({ call, version, work, file: basename(input.models[0].file) });
  });
}

async function search(input, { call, file }) {
  const { experiment: q } = input;
  const proof = q.operation === 'prove';
  const operation = proof ? 'prove' : 'check';
  const selected = ['--model', q.target, '--root', '.', '--workers', '1', '--no-cache', '--', file];
  const ir = await call(['x', 'ir', ...(proof ? ['--symbolic'] : []), ...selected]);
  const obligations = inspect(ir, input);
  const flags = proof ? ['--solver', 'z3', '--timeout', '10'] : ['--no-config', '--exact', '--max-distinct', '1000000'];
  const native = readReport(await call([operation, '--local', '--json', '--ignore-expect', ...flags, ...selected], [10, 11, 12, 13, 15]));
  return { native, ...obligations, restrictions: missed(obligations.restrictions, native), ...interpret(input, native) };
}

// Constants that miss an assumption end the work before it starts. A search
// names the assumption. A proof says only that they do not fit all of its
// assumptions together.
function missed(restrictions, native) {
  const { kind, name } = native?.outcome ?? {}, assumed = restrictions.filter((r) => r.kind === 'assumption');
  const vacuous = native?.failures?.some((f) => f.kind === 'vacuity') && (assumed.length > 1 ? 'together' : true);
  const unmet = (r) => assumed.includes(r) && (vacuous || (kind === r.kind && r.name === name));
  return restrictions.map((r) => unmet(r) ? { ...r, unmet: vacuous || true } : r);
}

async function trace(input, { call, work, file }) {
  const q = input.experiment;
  events(input.trace.source);
  const traceName = basename(q.trace);
  await writeFile(join(work, traceName), input.trace.source, { flag: 'wx' });
  const native = readReport(await call(['trace', '--root', '.', '--no-daemon', '--json',
    '--model', q.target, '--require-fields', q.observes.join(','), file, traceName], [12, 13, 14, 16]));
  return { native, ...interpret(input, native) };
}

async function drive(input, root, owner, { call, work, file }) {
  const q = input.experiment;
  const args = ['test', '--local', '--root', '.', '--json', '--test', q.test];
  const config = selection(input, readReport(await call([...args, '--list', file])));
  const adapter = await bridge(work, root, owner, config);
  const list = readReport(await call([...args, '--entry-bin', config.entry + '=' + adapter.file, file], [1]));
  const failed = !Array.isArray(list) || list.length !== 1 || list[0]?.actual === 'error';
  check(!failed, (list?.[0]?.detail || 'Expected one test result. Check the driver entry and protocol.') + (failed ? await adapter.words() : ''));
  const [native] = list;
  // A native replay command points to the now disposable proxy. Preserve
  // the command shape without publishing an unusable machine-specific path.
  for (const path of [adapter.file, adapter.file.replaceAll("'", "'\\''")]) native.replay &&= native.replay.replaceAll(path, '<adapter>');
  const episodes = await adapter.read();
  return { config, episodes, native, ...interpret(input, native, config, episodes) };
}

export const permission = 'This operation runs project code. Inspect the driver or recorder and pass --allow-exec to continue.';

export async function runSpock(root, owner, input, allowExec = false) {
  const { operation } = input.experiment;
  check(operation !== 'test' || allowExec, permission);
  return withSpock(root, input, async (ctx) => {
    const answer = operation === 'test' ? await drive(input, root, owner, ctx)
      : operation === 'trace' ? await trace(input, ctx) : await search(input, ctx);
    return { version: ctx.version, ...answer };
  });
}

export async function generate(root, input, seed, steps) {
  const { target } = input.experiment;
  // Generating a possible history needs no proof solver or implementation.
  const specimen = { ...input, experiment: { ...input.experiment, operation: 'check' } };
  return withSpock(root, specimen, async ({ call, file }) => {
    const native = readReport(await call(['trace', 'gen', '--no-daemon', '--json', '--root', '.', '--model',
      target, '--steps', String(steps), '--seed', String(seed), file]));
    check(native?.spec === file && native.model === target && native.seed === seed &&
      native.traces?.length === 1 && typeof native.traces[0]?.ndjson === 'string', 'Spock could not generate a single history.');
    events(native.traces[0].ndjson);
    return { origin: 'model', seed, target, ndjson: native.traces[0].ndjson, actions: native.covered_actions };
  });
}

export async function replay(root, owner, current, answer, allowExec, episode) {
  const saved = answer.input.experiment;
  check(current.experiment.operation === 'test' && saved.operation === 'test' && answer.config &&
    answer.episodes?.length, 'Replay needs a recorded drive test.');
  check(current.experiment.driver === answer.config.entry && current.experiment.test === answer.config.name,
    `This run used test ${answer.config.name} with driver ${answer.config.entry}. ` +
    'Replay requires the same test name and driver path. Use the earlier checkout or record a new test. No driver ran.');
  check(!episode || answer.episodes[episode - 1], `No recorded episode ${episode} in this run.`);
  const episodes = episode ? [answer.episodes[episode - 1]] : answer.episodes;
  const inputChanges = differences(answered(answer), withFields(comparison(current).at(answer.basis), current.experiment));
  // Reproduce the recorded invocation even after the native model
  // changes. Replay never asks Spock for the current test block.
  const { runtime, entry, args } = answer.config;
  const directory = applicationFile(entry).shared ? '.' : relativeTo(root, owner);
  const launch = { runtime, entry, args, directory };
  check(allowExec, permission + ' Saved driver settings at the current location · ' + JSON.stringify(launch));
  const replies = await temporary(root, (_, env) => replayEpisodes(root, owner, launch, episodes, env, episode ?? 1));
  const driver = { ...current.driver, recordedHash: answer.input.driver.hash };
  // A shorter attempt can agree. Only the failing episode repeats the disagreement.
  const disagreed = !!answer.failureEpisode && (!episode || episode === answer.failureEpisode);
  return { recordedOutcome: answer.outcome, disagreed, observes: saved.observes, launch, driver, inputChanges, ...replies };
}
