import * as Data from 'effect/Data';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';
import type * as Redacted from 'effect/Redacted';
import * as Schedule from 'effect/Schedule';
import * as Schema from 'effect/Schema';
import * as FetchHttpClient from 'effect/http/FetchHttpClient';
import * as HttpClient from 'effect/http/HttpClient';
import * as Request from 'effect/http/HttpClientRequest';
import { Sheet, Status, Theory } from '../../domain/reading.ts';
import { InvalidReading, ReadingSource, RequestFailed, unavailable } from './source.ts';

class Pending extends Data.TaggedError('Pending') {}
const refusal = Schema.Struct({ error: Schema.String });
const invalid = () => new InvalidReading({ message: 'The server returned an invalid reading. Refresh the project.' });
const different = () => new InvalidReading({ message: 'The server returned a different generation. Refresh the reading.' });

// This layer accepts an HttpClient so the protocol can be tested without a
// browser. The credential is scoped to this launch, never to a module or URL.
export function liveSource(origin: string, token: Redacted.Redacted<string> | undefined) {
  return Layer.effect(ReadingSource, Effect.gen(function* () {
    if (!token) return yield* new RequestFailed({ message: 'Open the launch URL printed by forma-explorer serve to read this project.' });
    const client = yield* HttpClient.HttpClient;
    const request = Effect.fn('Explorer.request')(function* (path: string) {
      const req = Request.get(new URL('/api/' + path, origin)).pipe(Request.bearerToken(token));
      const response = yield* client.execute(req).pipe(
        Effect.provideService(FetchHttpClient.RequestInit, { cache: 'no-store', credentials: 'omit', redirect: 'error' }),
        Effect.mapError(() => new RequestFailed({ message: 'Could not reach the Explorer. Check that the server is running.' })),
      );
      const body = yield* response.json.pipe(Effect.mapError(invalid));
      if (response.status === 202) return yield* new Pending();
      if (response.status !== 200) {
        const message = Schema.is(refusal)(body) ? body.error : 'Could not read the project.';
        return yield* new RequestFailed({ status: response.status, message });
      }
      return { body, generation: response.headers['forma-generation'] };
    });
    // The server may still be building its first complete reading. Never
    // retry a refused request or silently advance a generation on a 409.
    const read = (path: string) => request(path).pipe(
      Effect.retry({ while: (e) => e._tag === 'Pending', schedule: Schedule.spaced('350 millis') }),
      Effect.catchTag('Pending', () => Effect.fail(invalid())),
    );
    return ReadingSource.of({
      sheet: Effect.gen(function* () {
        const { body, generation } = yield* read('sheet');
        const value = yield* Schema.decodeUnknownEffect(Sheet)(body).pipe(Effect.mapError(invalid));
        if (value.generation !== generation) return yield* different();
        return value;
      }),
      theory: Effect.fn('Explorer.theory')(function* (generation, id) {
        const reply = yield* read('theory?' + new URLSearchParams({ generation, id }));
        if (reply.generation !== generation) return yield* different();
        const value = yield* Schema.decodeUnknownEffect(Theory)(reply.body).pipe(Effect.mapError(invalid));
        if (value.key !== id) return yield* unavailable();
        return value;
      }),
      status: read('status').pipe(
        Effect.flatMap(({ body }) => Schema.decodeUnknownEffect(Status)(body).pipe(Effect.mapError(invalid))),
      ),
    });
  }));
}

export const browserSource = (origin: string, token?: Redacted.Redacted<string>) =>
  liveSource(origin, token).pipe(Layer.provide(FetchHttpClient.layer));
