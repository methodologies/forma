import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import * as Data from 'effect/Data';
import * as Effect from 'effect/Effect';
import { FileSystem } from 'effect/FileSystem';

export class ExportError extends Data.TaggedError('ExportError')<{ message: string }> {}

function inside(parent: string, child: string) {
  const path = relative(parent, child);
  return path === '' || (path.split(sep)[0] !== '..' && !isAbsolute(path));
}

// A missing child can be created. A broken link to a missing child must
// never be mistaken for a new folder.
export const destinationFor = Effect.fn('Explorer.destination')(function* (root: string, destination: string) {
  const fs = yield* FileSystem;
  let ancestor = resolve(destination);
  const missing: string[] = [];
  while (!(yield* fs.exists(ancestor)) && dirname(ancestor) !== ancestor) {
    const link = yield* fs.readLink(ancestor).pipe(
      Effect.catch((e) => e.reason._tag === 'NotFound' ? Effect.succeed(undefined) : Effect.fail(e)),
    );
    if (link !== undefined) return yield* new ExportError({ message: ancestor + ' is a symbolic link to a path that does not exist.' });
    missing.unshift(basename(ancestor));
    ancestor = dirname(ancestor);
  }
  const parent = yield* fs.realPath(ancestor);
  const folder = join(parent, ...missing);
  if (inside(root, folder)) return yield* new ExportError({ message: 'Export to a new or empty folder outside the project.' });
  if ((yield* fs.stat(parent)).type !== 'Directory' || (!missing.length && (yield* fs.readDirectory(folder)).length)) {
    return yield* new ExportError({ message: 'The export folder must be new or empty. No file is overwritten.' });
  }
  yield* fs.access(parent, { writable: true });
  return folder;
});
