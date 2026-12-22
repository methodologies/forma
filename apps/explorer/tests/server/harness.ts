// The Playwright and node:test boundaries own a scope until teardown.
// Production code has no detached runtime or manual close protocol.
import * as NodeFileSystem from '@effect/platform-node/NodeFileSystem';
import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import * as Layer from 'effect/Layer';
import * as Redacted from 'effect/Redacted';
import * as Scope from 'effect/Scope';
import { ProjectReader } from '../../src/server/compute.ts';
import { exportReading as capture, type ExportOptions } from '../../src/server/export.ts';
import { runtime } from '../../src/server/runtime.ts';
import { serve as listen, type ServeOptions } from '../../src/server/serve.ts';

const services = (reader?: ProjectReader['Service']) =>
  reader ? Layer.merge(NodeFileSystem.layer, Layer.succeed(ProjectReader, reader)) : runtime;

export const exportReading = (options: ExportOptions, reader?: ProjectReader['Service']) =>
  Effect.runPromise(capture(options).pipe(Effect.provide(services(reader))));

export async function serve(options: ServeOptions, reader?: ProjectReader['Service']) {
  const scope = Scope.makeUnsafe();
  const close = Scope.close(scope, Exit.void);
  const server = await Effect.runPromise(Effect.gen(function* () {
    const context = yield* Layer.build(services(reader));
    return yield* listen(options).pipe(Effect.provide(context));
  }).pipe(Scope.provide(scope), Effect.onError(() => close)));
  const token = Redacted.value(server.token);
  return {
    token, origin: server.origin,
    url: server.origin + '/#token=' + token,
    ready: Effect.runPromise(server.ready),
    close: () => Effect.runPromise(close),
  };
}
