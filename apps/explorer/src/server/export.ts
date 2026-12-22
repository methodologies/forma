import { join, resolve } from 'node:path';
import * as Effect from 'effect/Effect';
import { FileSystem } from 'effect/FileSystem';
import { ProjectReader } from './compute.ts';
import { messageOf } from './message.ts';
import { inlineJson, snapshotDocument } from './document.ts';
import { PORTABLE, readPage } from './page.ts';
import { destinationFor, ExportError } from './paths.ts';

export interface ExportOptions {
  readonly project: string;
  readonly destination: string;
  readonly page?: string;
}

// Acquire the handle exclusively. Cleanup owns only the file we created,
// never a rejected destination or a directory supplied by the caller.
const write = Effect.fn('Explorer.write')(function* (folder: string, html: string) {
  const fs = yield* FileSystem;
  yield* fs.makeDirectory(folder, { recursive: true });
  const path = join(folder, 'index.html');
  const file = yield* fs.open(path, { flag: 'wx', noFollow: true, mode: 0o600 });
  yield* file.writeAll(new TextEncoder().encode(html)).pipe(
    Effect.onError(() => fs.remove(path).pipe(Effect.ignore)),
  );
  return path;
}, Effect.scoped);

export const exportReading = Effect.fn('Explorer.export')(function* ({ project, destination, page = PORTABLE }: ExportOptions) {
  const fs = yield* FileSystem;
  const root = yield* fs.realPath(project);
  const folder = yield* destinationFor(root, destination);
  const built = yield* readPage(page);
  const reader = yield* ProjectReader;
  const found = yield* reader.read(root, []);
  if (found.kind !== 'computed') return yield* new ExportError({ message: 'The export needs a complete generation.' });
  const html = yield* Effect.try({
    try: () => snapshotDocument(built, found.snapshot),
    catch: (cause) => new ExportError({ message: messageOf(cause) }),
  });
  // The page holds the reading as JSON. There a quote, a backslash or an
  // angle bracket of the path is written as an escape.
  for (const path of new Set([root, resolve(project)])) {
    if (html.includes(path) || html.includes(inlineJson(path).slice(1, -1))) return yield* new ExportError({ message: `The export would hold the project's machine path (${path}). Nothing is written.` });
  }
  return yield* write(folder, html);
});
