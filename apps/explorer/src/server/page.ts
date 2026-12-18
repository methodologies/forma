import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as Data from 'effect/Data';
import * as Effect from 'effect/Effect';
import { FileSystem } from 'effect/FileSystem';

export const BUILT = fileURLToPath(new URL('../../dist/client/', import.meta.url));
export const PORTABLE = fileURLToPath(new URL('../../dist/snapshot/', import.meta.url));
export const BUILD = 'pnpm build';

export interface Page {
  readonly html: string;
  readonly script: string;
  readonly style: string;
}

export class BuildError extends Data.TaggedError('BuildError')<{ message: string }> {}

function missing(folder: string) {
  return new BuildError({ message: `The Explorer build in ${folder} is incomplete. In a checkout run ${BUILD}. For an installed package, install it again.` });
}

export const readPage = Effect.fn('Explorer.assets')(function* (folder: string) {
  const fs = yield* FileSystem;
  return yield* Effect.all({
    html: fs.readFileString(join(folder, 'index.html')),
    script: fs.readFileString(join(folder, 'explorer.js')),
    style: fs.readFileString(join(folder, 'explorer.css')),
  }, { concurrency: 'unbounded' }).pipe(Effect.mapError(() => missing(folder)));
});

// Resolve the shipped assets once, before listening. No request path
// participates in a filesystem lookup.
export const readAssets = Effect.fn('Explorer.liveAssets')(function* (folder: string) {
  const fs = yield* FileSystem;
  const page = yield* readPage(folder);
  const files = new Map<string, { type: string; body: string }>();
  const script = 'text/javascript; charset=utf-8';
  const index = { type: 'text/html; charset=utf-8', body: page.html };
  files.set('/', index);
  files.set('/index.html', index);
  files.set('/explorer.js', { type: script, body: page.script });
  files.set('/explorer.css', { type: 'text/css; charset=utf-8', body: page.style });
  const chunks = join(folder, 'chunks');
  const names = yield* fs.readDirectory(chunks).pipe(Effect.mapError(() => missing(folder)));
  yield* Effect.forEach(names, Effect.fnUntraced(function* (name) {
    if (!/^[a-zA-Z0-9_-]+\.js$/.test(name)) return;
    const body = yield* fs.readFileString(join(chunks, name)).pipe(Effect.mapError(() => missing(folder)));
    files.set('/chunks/' + name, { type: script, body });
  }), { concurrency: 4, discard: true });
  return files;
});

export type Assets = Effect.Success<ReturnType<typeof readAssets>>;
