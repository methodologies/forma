#!/usr/bin/env node
// Install only on an explicit request. A verified local archive works offline.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { VERSION } from '../../../library/src/checks/spock.mjs';
import { requireThat as check } from '../../../library/src/project.mjs';
import { sha256 } from '../../../library/src/record/json.mjs';

const system = process.platform + '-' + process.arch;
const pin = JSON.parse(readFileSync(new URL('./toolchain.json', import.meta.url)))[system];
const args = { archive: { type: 'string' }, into: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean' } };
const usage = 'forma-toolchain [--archive FILE] [--into DIR] [--json]';

async function install(options) {
  check(pin, 'No Spock archive pinned for ' + system + '. Supply FORMA_SPOCK manually.');
  const folder = resolve(options.into ?? join(homedir(), '.cache/forma/spock', VERSION, system));
  const destination = join(folder, 'spock');
  mkdirSync(folder, { recursive: true });
  check(lstatSync(folder).isDirectory(), 'Choose a real installation directory.');
  const archive = join(folder, pin.name);
  const url = 'https://github.com/leostera/spock/releases/download/v' + VERSION + '/' + pin.name;
  let data;
  if (options.archive || existsSync(archive)) data = readFileSync(options.archive || archive);
  else {
    const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
    check(response.ok, `Spock download failed (HTTP ${response.status}).`);
    data = Buffer.from(await response.arrayBuffer());
  }
  check(data.length === pin.bytes && sha256(data) === pin.sha256, `Wrong archive size or SHA-256 for ${pin.name}.`);
  const stage = mkdtempSync(join(folder, '.install-'));
  try {
    const extracted = spawnSync('/usr/bin/tar', ['-xzOf', '-', 'spock'], { input: data, maxBuffer: 128 * 1024 * 1024 });
    check(extracted.status === 0 && extracted.stdout.length, 'Cannot extract the pinned Spock binary with /usr/bin/tar.');
    const binary = join(stage, 'spock');
    writeFileSync(binary, extracted.stdout, { flag: 'wx', mode: 0o755 });
    const version = spawnSync(binary, ['--version'], { encoding: 'utf8', timeout: 15000, env: { HOME: stage } });
    check(version.status === 0 && version.stdout.trim() === 'spock ' + VERSION, 'The extracted Spock did not report version ' + VERSION + '.');
    writeFileSync(join(stage, pin.name), data);
    if (existsSync(destination)) {
      check(lstatSync(destination).isFile() && sha256(readFileSync(destination)) === sha256(extracted.stdout),
        'A different executable already occupies ' + destination + '. Choose an empty directory with --into.');
    }
    renameSync(join(stage, pin.name), archive);
    renameSync(binary, destination);
    return { spock: destination, version: VERSION, archive, sha256: pin.sha256 };
  } finally { rmSync(stage, { recursive: true, force: true }); }
}

try {
  const { values } = parseArgs({ options: args });
  if (values.help) console.log(usage);
  else {
    const installed = await install(values);
    if (values.json) console.log(JSON.stringify(installed));
    else {
      console.log(`Spock ${VERSION} is ready. Set this in your shell.\n\nexport FORMA_SPOCK='${installed.spock.replaceAll("'", "'\\''")}'`);
      console.log('\nFor proofs also set FORMA_Z3 to the absolute path of a trusted Z3 executable.');
    }
  }
} catch (error) {
  console.error('forma-toolchain — ' + error.message);
  process.exitCode = 1;
}
