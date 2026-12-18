#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as NodeRuntime from '@effect/platform-node/NodeRuntime';
import * as Effect from 'effect/Effect';
import { FileSystem } from 'effect/FileSystem';
import * as Redacted from 'effect/Redacted';
import { projectBoundary } from '@forma/library';
import { parseLine } from './args.ts';
import { exportReading } from './export.ts';
import { messageOf } from './message.ts';
import { runtime } from './runtime.ts';
import { serve } from './serve.ts';

interface Io {
  readonly from: string;
  readonly write: (text: string) => void;
}

export const main = Effect.fn('Explorer.command')(function* (args: readonly string[], { from, write }: Io) {
  const refuse = (reasons: readonly string[]) => Effect.sync(() => {
    write(reasons.map((reason) => `${reason} (project.md §explore)\n`).join(''));
    return 1;
  });
  const line = parseLine(args);
  if ('refused' in line) return yield* refuse(line.refused);

  return yield* Effect.gen(function* () {
    const fs = yield* FileSystem;
    const project = yield* Effect.try(() => line.project ? resolve(from, line.project) : projectBoundary(from));
    const directory = yield* fs.stat(project).pipe(
      Effect.map((entry) => entry.type === 'Directory'),
      Effect.catch(() => Effect.succeed(false)),
    );
    if (!directory) return yield* refuse([`--project names ${project}, which is no folder. Name the project folder or run forma-explorer inside it.`]);

    if (line.command === 'export') {
      const path = yield* exportReading({ project, destination: resolve(from, line.destination) });
      write(`Exported ${path}\n`);
      return 0;
    }
    const { origin, token } = yield* serve({ project, port: line.port });
    write(`Forma explorer: ${origin}/#token=${Redacted.value(token)}\n`);
    return yield* Effect.never;
  }).pipe(Effect.scoped, Effect.catch((error) => refuse([messageOf(error)])));
});

function isEntry(): boolean {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isEntry()) {
  NodeRuntime.runMain(main(process.argv.slice(2), {
    from: process.env.INIT_CWD ?? process.cwd(),
    write: (text) => process.stdout.write(text),
  }).pipe(
    Effect.provide(runtime),
    Effect.tap((code) => Effect.sync(() => { process.exitCode = code; })),
  ));
}
