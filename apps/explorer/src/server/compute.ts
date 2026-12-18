import { Worker } from 'node:worker_threads';
import * as NodeWorker from '@effect/platform-node/NodeWorker';
import * as Context from 'effect/Context';
import * as Duration from 'effect/Duration';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';
import * as Queue from 'effect/Queue';
import * as RcRef from 'effect/RcRef';
import * as Semaphore from 'effect/Semaphore';
import * as Workers from 'effect/workers/Worker';
import type { Snapshot } from '../domain/reading.ts';
import { ReadError } from './message.ts';

export type Computed = { kind: 'kept'; generation: string } | { kind: 'computed'; snapshot: Snapshot };
export interface WorkerInput { project: string; kept: string[] }
export type WorkerMessage = { kind: 'computing' } | Computed | { kind: 'failed'; error: string };

export class ProjectReader extends Context.Service<ProjectReader, {
  readonly read: (project: string, kept: readonly string[], computing?: Effect.Effect<void>) => Effect.Effect<Computed, ReadError>;
}>()('forma/ProjectReader') {}

// A worker keeps the Library's cache. Its receive loop and queue live in
// the same scope. A crash wakes a waiting read, even before the first reply.
const connect = Effect.gen(function* () {
  const platform = yield* Workers.WorkerPlatform;
  const worker = yield* platform.spawn<WorkerMessage, WorkerInput>(0);
  const inbox = yield* Queue.make<WorkerMessage, ReadError>();
  yield* worker.run((message) => Queue.offer(inbox, message)).pipe(
    Effect.onExit(() => Queue.fail(inbox, new ReadError({ message: 'The Explorer worker stopped before completing the reading.' }))),
    Effect.forkScoped,
  );
  return Effect.fn('ProjectReader.receive')(function* (input: WorkerInput, computing: Effect.Effect<void>) {
    yield* worker.send(input).pipe(Effect.mapError(ReadError.from));
    for (;;) {
      const reply = yield* Queue.take(inbox);
      if (reply.kind === 'failed') return yield* new ReadError({ message: reply.error });
      if (reply.kind !== 'computing') return reply;
      yield* computing;
    }
  });
});

// A cancelled exchange must retire its worker before the next request.
// Otherwise a reply from the abandoned request could satisfy its successor.
const make = Effect.gen(function* () {
  const current = yield* RcRef.make({
    acquire: connect.pipe(
      Effect.provideService(Workers.CloseTimeout, Duration.seconds(1)),
      Effect.mapError(ReadError.from),
    ),
    idleTimeToLive: Duration.infinity,
  });
  const lock = yield* Semaphore.make(1);
  return ProjectReader.of({
    read: (project, kept, computing = Effect.void) => lock.withPermits(1)(Effect.gen(function* () {
      const receive = yield* RcRef.get(current);
      return yield* receive({ project, kept: [...kept] }, computing);
    }).pipe(Effect.onError(() => RcRef.invalidate(current)), Effect.scoped)),
  });
});

const entry = import.meta.url.endsWith('.ts') ? './reading-worker.ts' : './reading-worker.js';

export const workerLayer = Layer.effect(ProjectReader, make).pipe(
  Layer.provide(NodeWorker.layer(() => new Worker(new URL(entry, import.meta.url), { execArgv: [] }))),
);
