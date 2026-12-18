import * as Context from 'effect/Context';
import * as Data from 'effect/Data';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';
import * as Schema from 'effect/Schema';
import { Snapshot, type Sheet, type Status, type Theory } from '../../domain/reading.ts';

export class InvalidReading extends Data.TaggedError('InvalidReading')<{ message: string }> {}
export class RequestFailed extends Data.TaggedError('RequestFailed')<{ message: string; status?: number }> {}
export type ReadFailure = InvalidReading | RequestFailed;

export class ReadingSource extends Context.Service<ReadingSource, {
  readonly sheet: Effect.Effect<Sheet, ReadFailure>;
  readonly theory: (generation: string, key: string) => Effect.Effect<Theory, ReadFailure>;
  readonly status: Effect.Effect<Status, ReadFailure>;
}>()('forma/ReadingSource') {}

export const unavailable = () => new InvalidReading({ message: 'The selected theory is unavailable in this reading.' });

// Decode once for the lifetime of the layer. Opening a saved passage never
// acquires a transport, touches session storage or needs another generation.
export function offlineSource(json: string) {
  return Layer.effect(ReadingSource, Effect.gen(function* () {
    const snapshot = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Snapshot))(json).pipe(
      Effect.mapError(() => new InvalidReading({ message: 'The exported reading is incomplete or invalid. Export the project again.' })),
    );
    const { sheet, generation, computedAt } = snapshot;
    return ReadingSource.of({
      sheet: Effect.succeed(sheet),
      theory: (requested, key) => {
        const item = snapshot.theories[key];
        return requested === generation && item?.key === key ? Effect.succeed(item) : Effect.fail(unavailable());
      },
      status: Effect.succeed({ generation, computedAt, refreshing: false, error: null }),
    });
  }));
}
