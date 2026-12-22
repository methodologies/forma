import assert from 'node:assert/strict';
import { isBuiltin } from 'node:module';
import { relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));

// A build leaves out what no page calls. A development server hands over
// each module as it is, and the first one that needs Node ends the page.
test('no module that a page loads needs Node', async () => {
  const needs: string[] = [];
  await build({ root, logLevel: 'error', build: { write: false }, plugins: [{ name: 'node-imports', enforce: 'pre', resolveId(id, importer = root) {
    if (isBuiltin(id)) needs.push(relative(root, importer) + ' needs ' + id);
  } }] });
  assert.deepEqual(needs, []);
});
