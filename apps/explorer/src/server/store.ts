import * as Effect from 'effect/Effect';
import { complete, type Snapshot, type Status } from '../domain/reading.ts';
import type { Computed } from './compute.ts';
import { ReadError } from './message.ts';

// Serialise once per generation. Only this process holds evidence payloads.
// The shared SQLite index holds the addresses needed to navigate them.
interface Reading {
  readonly generation: string;
  readonly computedAt: string;
  readonly sheet: string;
  readonly theories: ReadonlyMap<string, string>;
}

export interface Store {
  readonly active?: Reading;
  readonly previous?: Reading;
  readonly refreshing: boolean;
  readonly error: string | null;
}

export const empty: Store = { refreshing: false, error: null };

export function generations({ active, previous }: Store): string[] {
  return active ? [active.generation, ...(previous ? [previous.generation] : [])] : [];
}

export function status({ active, refreshing, error }: Store): Status {
  return { generation: active?.generation ?? null, computedAt: active?.computedAt ?? null, refreshing, error };
}

const encode = (snapshot: Snapshot): Effect.Effect<Reading, ReadError> => {
  if (!complete(snapshot)) return Effect.fail(new ReadError({ message: 'The sheet and details do not describe the same generation.' }));
  return Effect.try({
    try: () => ({
      generation: snapshot.generation,
      computedAt: snapshot.computedAt,
      sheet: JSON.stringify(snapshot.sheet),
      theories: new Map(Object.entries(snapshot.theories).map(([key, theory]) => [key, JSON.stringify(theory)])),
    }),
    catch: ReadError.from,
  });
};

// After A → B → A → C the reader on A can still finish that reading.
// Always rotate by last use, including a return to a cached generation.
export const advance = Effect.fn('Explorer.advance')(function* (state: Store, found: Computed) {
  const generation = found.kind === 'kept' ? found.generation : found.snapshot.generation;
  const retained = [state.active, state.previous].find((r) => r?.generation === generation);
  const active = found.kind === 'computed' ? yield* encode(found.snapshot) : retained;
  if (!active) return yield* new ReadError({ message: 'The server no longer holds the requested generation.' });
  const previous = state.active?.generation === generation ? state.previous : state.active;
  return { ...empty, active, previous } satisfies Store;
});
