import * as Effect from 'effect/Effect';
import { type TestContext } from 'node:test';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readProject as buildGraph } from '@forma/library';
import type { Graph } from '../../src/domain/reading.ts';
import { snapshotOf } from '../../src/server/snapshot.ts';

type DeepWritable<T> = T extends object ? { -readonly [K in keyof T]: DeepWritable<T[K]> } : T;
// A reading that a test can still change.
export type Draft = DeepWritable<typeof Graph.Encoded>;

export function setting(t: TestContext) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'forma-view-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const project = join(root, 'project');
  const page = join(root, 'page');
  const key = 'editor/forma/retry';
  mkdirSync(join(project, key), { recursive: true });
  mkdirSync(join(page, 'chunks'), { recursive: true });
  writeFileSync(join(page, 'chunks/Details-a9.js'), 'export const page = 1;');
  const set = (title: string) => writeFileSync(join(project, key, 'theory.json'), JSON.stringify({ format: 4, title }));
  set('A lost reply and a retry');
  writeFileSync(join(page, 'index.html'), '<html><head><link href="./explorer.css"><script src="./explorer.js"></script></head><body></body></html>');
  writeFileSync(join(page, 'explorer.css'), 'body { color: black }');
  writeFileSync(join(page, 'explorer.js'), 'window.x = "</script>";');
  return { root, project, key, page, set, sample: () => Effect.runSync(snapshotOf(buildGraph(project))) };
}
