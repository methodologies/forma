import * as Deferred from 'effect/Deferred';
import * as Effect from 'effect/Effect';
import * as Ref from 'effect/Ref';
import * as Schedule from 'effect/Schedule';
import { ProjectReader } from './compute.ts';
import { advance, empty, generations, type Store } from './store.ts';

// One writer publishes a complete generation in a single Ref update.
// Readers can continue to use its predecessor during a slow or failed read.
export const hold = Effect.fn('Explorer.hold')(function* (project: string, everyMs: number) {
  const reader = yield* ProjectReader;
  const state = yield* Ref.make<Store>(empty);
  const first = yield* Deferred.make<void>();
  const computing = Ref.update(state, (s) => ({ ...s, refreshing: true }));
  const refresh = Effect.gen(function* () {
    const previous = yield* Ref.get(state);
    const found = yield* reader.read(project, generations(previous), computing);
    const next = yield* advance(previous, found);
    yield* Ref.set(state, next);
  }).pipe(
    Effect.catch((error) => Ref.update(state, (s) => ({ ...s, refreshing: false, error: error.message }))),
    Effect.ensuring(Deferred.succeed(first, undefined)),
  );
  yield* Effect.addFinalizer(() => Ref.set(state, empty));
  yield* refresh.pipe(Effect.repeat(Schedule.spaced(everyMs)), Effect.forkScoped);
  return { current: Ref.get(state), ready: Deferred.await(first) };
});
