import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import * as NodeHttpServer from '@effect/platform-node/NodeHttpServer';
import * as Data from 'effect/Data';
import * as Effect from 'effect/Effect';
import { FileSystem } from 'effect/FileSystem';
import * as Redacted from 'effect/Redacted';
import { hold } from './holding.ts';
import { application } from './http.ts';
import { BUILT, readAssets } from './page.ts';

export interface ServeOptions {
  readonly project: string;
  readonly port?: number;
  readonly page?: string;
  readonly everyMs?: number;
}

export class ListenError extends Data.TaggedError('ListenError')<{ message: string }> {}

// The command's scope owns the socket, the polling fibre and the worker.
// Start serving before the first computation completes so the UI can open.
export const serve = Effect.fn('Explorer.serve')(function* ({
  project, port = 0, page = BUILT, everyMs = 3000,
}: ServeOptions) {
  const fs = yield* FileSystem;
  const root = yield* fs.realPath(project);
  const assets = yield* readAssets(page);
  const token = Redacted.make(randomBytes(32).toString('base64url'));
  const socket = createServer();
  const server = yield* NodeHttpServer.make(() => socket, {
    host: '127.0.0.1', port, gracefulShutdownTimeout: '1 second',
  }).pipe(Effect.mapError(({ cause }) => new ListenError({
    message: cause instanceof Error && 'code' in cause && cause.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Choose another port or omit --port.`
      : 'Could not open the loopback server.',
  })));
  if (server.address._tag !== 'InetAddressV4') return yield* new ListenError({ message: 'Expected a loopback address.' });
  const origin = new URL('http://127.0.0.1:' + server.address.port);
  const { current, ready } = yield* hold(root, everyMs);
  yield* server.serve(application(origin, token, assets, current));
  yield* Effect.addFinalizer(() => Effect.sync(() => socket.closeAllConnections()));
  return { origin: origin.origin, token, ready };
});
