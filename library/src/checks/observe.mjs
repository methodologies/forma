// Capture current software observations independently of the model. A
// changed request can be informative even before Spock can accept it.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { firstDifference, observations } from '../compare.mjs';
import { loadTheory } from '../inputs.mjs';
import { applicationPath, bytes, inside, read, requireThat as check } from '../project.mjs';
import { command } from './driver.mjs';
import { omissions } from './observations.mjs';
import { permission, temporary } from './spock.mjs';

function capture(root, owner, env, config) {
  const { program, args, cwd } = command(root, owner, { args: [], ...config });
  return new Promise((resolve, reject) => {
    const child = execFile(program, args, {
      cwd, env, encoding: 'buffer', timeout: 120_000, killSignal: 'SIGKILL', maxBuffer: 8 * 1024 * 1024,
    }, (error, stdout, stderr) => {
      if (error) reject(new Error('Recorder failed. ' + (stderr.toString().trim() || error.message).slice(0, 900)));
      else resolve(stdout);
    });
    child.stdin.end();
  });
}

export async function observe(project, theory, names, { allowExec, ndjson, json }) {
  check(allowExec, permission);
  check(!ndjson || (names.length === 1 && !json), 'Use --ndjson for a single recording without --json.');
  check(new Set(names).size === names.length, 'Choose two different recordings.');
  const { experiments } = loadTheory(theory);
  // Resolve both entries before running either one.
  const selected = names.map((id) => {
    const q = experiments.get(id);
    check(q?.operation === 'trace' && q.recorder, `Declare a recorder on the trace experiment ${id}.`);
    bytes(project.root, applicationPath(theory.area, q.recorder.entry));
    const saved = existsSync(inside(theory.folder, q.trace)) ? read(theory.folder, q.trace, 8 * 1024 * 1024) : null;
    return { q, saved };
  });
  const recordings = [], histories = [];
  for (const { q, saved } of selected) {
    const output = await temporary(project.root, (_, env) => capture(project.root, theory.owner, env, q.recorder));
    const source = new TextDecoder('utf8', { fatal: true }).decode(output);
    const fresh = observations(source);
    histories.push(fresh);
    let difference, problem;
    try { if (saved !== null) difference = firstDifference(observations(saved), fresh); }
    catch (error) { problem = error.message; }
    recordings.push({ id: q.id, recorder: q.recorder, path: theory.key + '/' + q.trace, steps: fresh.length,
      missing: omissions(q.observes, fresh.map((s) => s.values)), saved: saved !== null, difference, problem, ndjson: source });
  }
  return { theory: theory.key, recordings, ...(ndjson && { ndjson: recordings[0].ndjson }),
    ...(histories.length === 2 && { firstDifference: firstDifference(...histories) }) };
}
