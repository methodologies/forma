// An explicit --allow-exec runs trusted code from the directory
// that its entry is relative to.
// The proxy preserves each exchange before returning it to Spock, including
// probes and shrunk attempts. It forwards the original JSON without rounding.
import { spawn } from 'node:child_process';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { isDeepStrictEqual } from 'node:util';
import { applicationFile, inside, requireThat as check } from '../project.mjs';
import { modelText } from './json.mjs';
import { readReport } from './report.mjs';

export const supportsRuntime = (name) => ['node', 'js', 'exec'].includes(name);

export function command(root, owner, { entry, args, runtime }) {
  const { shared, path } = applicationFile(entry);
  const cwd = shared ? root : owner;
  const file = inside(cwd, path);
  check(supportsRuntime(runtime) && Array.isArray(args) && args.every((s) => typeof s === 'string'),
    'Unsupported driver configuration.');
  return runtime === 'exec' ? { program: file, args, cwd } : { program: process.execPath, args: [file, ...args], cwd };
}

// This function is written to the temporary executable. Keep its imports local.
async function proxy({ program, args, cwd, log, said }) {
  const { spawn } = await import('node:child_process');
  const { appendFileSync, openSync } = await import('node:fs');
  const { createInterface } = await import('node:readline');
  // Give the driver the file itself. A pipe could lose the last words of a
  // program that has just crashed.
  const child = spawn(program, args, { cwd, stdio: ['pipe', 'pipe', openSync(said, 'a')] });
  const replies = createInterface({ input: child.stdout, crlfDelay: Infinity })[Symbol.asyncIterator]();
  try {
    for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
      child.stdin.write(line + '\n');
      if (JSON.parse(line).op === 'quit') break;
      const answer = await replies.next();
      if (answer.done) throw new Error('Driver exited before responding.');
      appendFileSync(log, '{"request":' + line + ',"response":' + answer.value + '}\n');
      process.stdout.write(answer.value + '\n');
    }
  } finally {
    child.stdin.end();
    child.kill();
  }
}

export async function bridge(work, root, owner, config) {
  const file = join(work, 'adapter.mjs');
  const log = join(work, 'exchanges.ndjson');
  const said = join(work, 'driver.err');
  const start = JSON.stringify({ ...command(root, owner, config), log, said });
  await writeFile(file, `#!/usr/bin/env node\nawait (${proxy.toString()})(${start});\n`, { flag: 'wx', mode: 0o700 });
  return {
    file,
    // Spock reports that a driver stopped, and only the driver knows why.
    async words() {
      const text = (await readFile(said, 'utf8').catch(() => '')).trim();
      return text && '. The driver wrote · ' + text.slice(0, 900);
    },
    async read() {
      const size = (await stat(log).catch(() => null))?.size ?? 0;
      check(size && size <= 16 * 1024 * 1024, 'Missing or oversized driver transcript. Check the adapter and reduce the seed or step count.');
      const episodes = [];
      for (const line of (await readFile(log, 'utf8')).trimEnd().split('\n')) {
        const pair = readReport(line);
        if (pair.request?.op === 'reset') episodes.push([]);
        check(episodes.length, 'Driver transcript must begin with reset.');
        episodes.at(-1).push(pair);
      }
      return episodes;
    },
  };
}

export async function replayEpisodes(root, owner, config, episodes, env, start) {
  const { program, args, cwd } = command(root, owner, config);
  let requests = 0;
  const changes = [];
  for (const [i, episode] of episodes.entries()) {
    const child = spawn(program, args, { env, cwd, stdio: ['pipe', 'pipe', 'pipe'], timeout: 30_000, killSignal: 'SIGKILL' });
    const replies = createInterface({ input: child.stdout, crlfDelay: Infinity })[Symbol.asyncIterator]();
    let error = '';
    child.on('error', (e) => { error = e.message; });
    child.stdin.on('error', (e) => { error = e.message; });
    child.stderr.on('data', (bytes) => { if (error.length < 1000) error += bytes; });
    try {
      for (const [j, { request, response }] of episode.entries()) {
        child.stdin.write(modelText(request) + '\n');
        const next = await replies.next();
        check(!next.done, `Driver stopped at episode ${i + start}, request ${j + 1}. ${error}`);
        const actual = readReport(next.value);
        if (!isDeepStrictEqual(actual, response)) changes.push({ episode: i + start, step: j + 1, request, recorded: response, actual });
        requests++;
      }
      child.stdin.end('{"op":"quit"}\n');
    } finally { child.kill(); }
  }
  return { episodes: episodes.length, requests, changes, identical: !changes.length };
}
