import * as NodeWorkerRunner from '@effect/platform-node/NodeWorkerRunner';
import * as Effect from 'effect/Effect';
import { WorkerRunnerPlatform } from 'effect/workers/WorkerRunner';
import { projectReader } from '@forma/library';
import type { WorkerInput, WorkerMessage } from './compute.ts';
import { ReadError } from './message.ts';
import { snapshotOf } from './snapshot.ts';

// Reopen the files on every request. Only the verified record cache
// survives a request, and a known generation needs no second transfer.
const run = Effect.gen(function* () {
  const runner = yield* (yield* WorkerRunnerPlatform).start<WorkerMessage, WorkerInput>();
  const read = projectReader();
  yield* runner.run((port, { project, kept }) => Effect.gen(function* () {
    const graph = yield* Effect.try({ try: () => read(project, undefined, kept), catch: ReadError.from });
    const generation = graph.generation;
    if (kept.includes(generation)) return yield* runner.send(port, { kind: 'kept', generation });
    yield* runner.send(port, { kind: 'computing' });
    const snapshot = yield* snapshotOf(graph);
    yield* runner.send(port, { kind: 'computed', snapshot });
  }).pipe(Effect.catchTag('ReadError', ({ message }) => runner.send(port, { kind: 'failed', error: message }))));
});

await Effect.runPromise(run.pipe(Effect.provide(NodeWorkerRunner.layer)));
