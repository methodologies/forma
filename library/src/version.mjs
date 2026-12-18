// Identify the Library and CLI sources in a run, including local changes.

import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Every file under a folder, by its path relative to the folder with `/` between names, sorted. */
export function filesUnder(root, prefix = '') {
  const found = [];
  for (const name of readdirSync(join(root, prefix))) {
    const path = prefix ? `${prefix}/${name}` : name;
    if (lstatSync(join(root, path)).isDirectory()) found.push(...filesUnder(root, path));
    else found.push(path);
  }
  return found.sort(byName);
}

/**
 * The first twelve hexadecimal digits of the SHA-256 over Forma's source files:
 * every file under library/src and apps/cli/src, in sorted path order, each as its path, a NUL, its length in bytes, a NUL,
 * and its bytes.
 */
export function sourceDigest(root = fileURLToPath(new URL('../../', import.meta.url))) {
  const hash = createHash('sha256');
  for (const path of [...filesUnder(root, 'apps/cli/src'), ...filesUnder(root, 'library/src')]) {
    const bytes = readFileSync(join(root, path));
    hash.update(`${path}\0${bytes.length}\0`);
    hash.update(bytes);
  }
  return hash.digest('hex').slice(0, 12);
}

/** Forma's package.json, read once. */
export const PACKAGE = Object.freeze(JSON.parse(readFileSync(new URL('../../apps/cli/package.json', import.meta.url), 'utf8')));

/** Forma as every basis names it: `{ version, source }`, its package version and its source digest. */
export const FORMA = Object.freeze({ version: PACKAGE.version, source: sourceDigest() });

/** Forma's version as one string, `<package version>+<source digest>`, which the parsers' caches are keyed by. */
export const FORMA_VERSION = `${FORMA.version}+${FORMA.source}`;
