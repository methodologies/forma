import * as Effect from 'effect/Effect';
import type * as Layer from 'effect/Layer';
import * as Schedule from 'effect/Schedule';
import * as Stream from 'effect/Stream';
import * as Atom from 'effect/reactivity/Atom';
import { ReadingSource, type ReadFailure } from './source.ts';

// One runtime per launch. Sheet and detail atoms share the layer while
// mounted. A new launch cannot reuse the previous reader’s cached values.
export function readingAtoms(source: Layer.Layer<ReadingSource, ReadFailure>, offline: boolean) {
  const runtime = Atom.runtime(source);
  const sheet = runtime.atom(Effect.flatMap(ReadingSource, (source) => source.sheet));
  // A family keeps its members by weak references, and a page that shows a
  // member keeps it alive. Nothing would keep a family inside another one.
  // Its loss would ask for an open theory again, after the server let it go.
  const detail = Atom.family((address: string) => {
    const [generation, id] = JSON.parse(address) as [string, string];
    return runtime.atom(Effect.flatMap(ReadingSource, (source) => source.theory(generation, id)));
  });
  const details = (generation: string, id: string) => detail(JSON.stringify([generation, id]));
  // A new sheet starts a new status stream. Even a late response for
  // the old generation cannot change the refresh prompt on its successor.
  // A failed poll is a status, so the stream can recover on its next tick.
  // Spacing begins after completion. No second request can race the first.
  const status = Atom.family((_generation: string) => runtime.atom(Stream.fromEffectSchedule(
    Effect.flatMap(ReadingSource, (source) => source.status).pipe(
      Effect.catch((error) => Effect.succeed({ generation: null, error: error.message })),
    ),
    Schedule.spaced('3500 millis'),
  )));
  return { sheet, details, status, offline };
}

export type Reader = ReturnType<typeof readingAtoms>;
