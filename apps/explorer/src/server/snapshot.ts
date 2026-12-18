import * as Clock from 'effect/Clock';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import { Graph, type Sheet, type Snapshot } from '../domain/reading.ts';
import { ReadError } from './message.ts';

export const snapshotOf = Effect.fn('Explorer.snapshot')(function* (value: unknown) {
  const { generation, build, theories, map } = yield* Schema.decodeUnknownEffect(Graph)(value).pipe(
    Effect.mapError(() => new ReadError({ message: 'The Library returned an invalid project reading.' })),
  );
  const computedAt = new Date(yield* Clock.currentTimeMillis).toISOString();
  const keys = new Set(theories.map((t) => t.key));
  if (keys.size !== theories.length) return yield* new ReadError({ message: 'Two theories have the same address.' });
  if (map.theories.length !== keys.size || map.theories.some((t, i) => t.key !== theories[i]?.key)) {
    return yield* new ReadError({ message: 'The project map and its theories have different addresses.' });
  }
  const sheet: Sheet = { ...map, generation, build, computedAt };
  return { generation, computedAt, sheet, theories: Object.fromEntries(theories.map((t) => [t.key, t])) } satisfies Snapshot;
});
