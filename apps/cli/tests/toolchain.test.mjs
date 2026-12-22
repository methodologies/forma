import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const script = join(import.meta.dirname, '../src/setup-toolchain.mjs');
const home = join(import.meta.dirname, '../../..'), system = process.platform + '-' + process.arch;
const pin = JSON.parse(readFileSync(join(import.meta.dirname, '../src/toolchain.json'), 'utf8'))[system];
// The installer leaves the archive beside the program it installed.
const archive = process.env.FORMA_SPOCK && pin && join(dirname(process.env.FORMA_SPOCK), pin.name);
const installed = { skip: !(archive && existsSync(archive)) && 'Set FORMA_SPOCK to a Spock that forma-toolchain installed, with its archive beside it.' };

function folder(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'forma-tools-')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
// The installer reaches for the network only without an archive. The one
// test that goes that far brings an answer of its own.
const install = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

test('a damaged archive, a longer one and a folder behind a link are refused, and nothing is left', (t) => {
  const dir = folder(t), into = join(dir, 'tools'), broken = join(dir, 'broken.tar.gz');
  writeFileSync(broken, 'invalid');
  const refused = install('--archive', broken, '--into', into);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /Wrong archive size or SHA-256 for spock-/);
  assert.deepEqual(readdirSync(into), []);
  mkdirSync(join(dir, 'real'));
  symlinkSync(join(dir, 'real'), join(dir, 'link'));
  assert.match(install('--archive', broken, '--into', join(dir, 'link')).stderr, /Choose a real installation directory/);
  assert.deepEqual(readdirSync(join(dir, 'real')), []);
});

test('the pinned archive installs, installs again without a change and never replaces another program', installed, (t) => {
  const into = join(folder(t), 'tools'), spock = join(into, 'spock');
  const first = install('--archive', archive, '--into', into);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /Spock 0\.18\.0 is ready[\s\S]*export FORMA_SPOCK='.*\/spock'/);
  assert.deepEqual(readdirSync(into).sort(), ['spock', pin.name]);
  const program = readFileSync(spock);
  // The second run finds the archive the first one left.
  const again = JSON.parse(install('--into', into, '--json').stdout);
  assert.deepEqual([again.spock, again.version, again.sha256], [spock, '0.18.0', pin.sha256]);
  assert.deepEqual(readFileSync(spock), program);
  writeFileSync(spock, '#!/bin/sh\necho mine\n');
  const kept = install('--into', into);
  assert.equal(kept.status, 1);
  assert.match(kept.stderr, /A different executable already occupies .*Choose an empty directory with --into/);
  assert.equal(readFileSync(spock, 'utf8'), '#!/bin/sh\necho mine\n');
  assert.deepEqual(readdirSync(into).sort(), ['spock', pin.name]);
  // One wrong byte in an archive of the right size.
  const bytes = readFileSync(archive);
  bytes[bytes.length - 1] ^= 1;
  const damaged = join(dirname(into), 'damaged.tar.gz');
  writeFileSync(damaged, bytes);
  assert.match(install('--archive', damaged, '--into', join(dirname(into), 'other')).stderr, /Wrong archive size or SHA-256/);
});

// The same installer with an archive of our own behind the pin. Whatever
// comes after the checksum can go wrong without a second real archive.
function pinned(t, fill) {
  const dir = folder(t), into = join(dir, 'tools'), name = 'spock-test.tar.gz', packed = join(dir, name);
  for (const path of ['library/src', 'library/package.json', 'apps/cli/src', 'apps/cli/package.json']) cpSync(join(home, path), join(dir, path), { recursive: true });
  symlinkSync(realpathSync(join(home, 'library/node_modules')), join(dir, 'library/node_modules'));
  fill(packed, (text) => {
    writeFileSync(join(dir, 'spock'), text, { mode: 0o755 });
    assert.equal(spawnSync('/usr/bin/tar', ['-czf', packed, '-C', dir, 'spock']).status, 0);
  });
  const data = readFileSync(packed);
  const pins = (value) => writeFileSync(join(dir, 'apps/cli/src/toolchain.json'), JSON.stringify(value));
  pins({ [system]: { name, bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') } });
  const run = (args, load = []) => spawnSync(process.execPath, [...load, join(dir, 'apps/cli/src/setup-toolchain.mjs'), ...args, '--into', into], { encoding: 'utf8' });
  return { into, name, packed, data, pins, run, left: () => existsSync(into) ? readdirSync(into).sort() : [] };
}
const answers = (code) => ['--import', 'data:text/javascript,' + encodeURIComponent(`globalThis.fetch = async (url) => { ${code} };`)];

test('an archive with the right checksum can still hold no program, or another version of it', (t) => {
  const empty = pinned(t, (packed) => writeFileSync(packed, 'no archive at all'));
  const refused = empty.run(['--archive', empty.packed]);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /Cannot extract the pinned Spock binary/);
  assert.deepEqual(empty.left(), []);
  const older = pinned(t, (packed, pack) => pack('#!/bin/sh\necho spock 0.1.0\n'));
  assert.match(older.run(['--archive', older.packed]).stderr, /The extracted Spock did not report version 0\.18\.0/);
  assert.deepEqual(older.left(), []);
});

test('without an archive the installer fetches the pinned one, and says when it cannot', (t) => {
  const f = pinned(t, (packed, pack) => pack('#!/bin/sh\necho spock 0.18.0\n'));
  const missing = f.run([], answers("return new Response('gone', { status: 404 });"));
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Spock download failed \(HTTP 404\)/);
  assert.deepEqual(f.left(), []);
  // What arrives has to be what was pinned.
  assert.match(f.run([], answers("return new Response('something else');")).stderr, /Wrong archive size or SHA-256/);
  const source = JSON.stringify(f.data.toString('base64'));
  const done = f.run(['--json'], answers(`if (!String(url).endsWith('/v0.18.0/${f.name}')) throw new Error(url); return new Response(Buffer.from(${source}, 'base64'));`));
  assert.equal(done.status, 0, done.stderr);
  assert.equal(JSON.parse(done.stdout).spock, join(f.into, 'spock'));
  assert.deepEqual(f.left(), ['spock', f.name]);
  f.pins({});
  assert.match(f.run([]).stderr, new RegExp('No Spock archive pinned for ' + system + '\\. Supply FORMA_SPOCK manually'));
});

test('the reference names the archives the installer accepts, with the address it uses', () => {
  const page = readFileSync(new URL('../../../docs/reference/toolchain.md', import.meta.url), 'utf8');
  const pins = Object.values(JSON.parse(readFileSync(new URL('../src/toolchain.json', import.meta.url), 'utf8')));
  assert.equal(pins.length, 4);
  for (const { name, bytes, sha256 } of pins) {
    assert.ok(page.includes('`' + name + '` | ' + bytes.toLocaleString('en-US') + ' | `' + sha256 + '` |'), name);
  }
  const source = readFileSync(new URL('../src/setup-toolchain.mjs', import.meta.url), 'utf8');
  const [, base] = /'(https:[^']+\/v)'/.exec(source), [, version] = /Spock\s+(\d+\.\d+\.\d+)/.exec(page);
  assert.ok(page.includes(base + version + '/'));
});
