import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Effect from 'effect/Effect';
import * as Fiber from 'effect/Fiber';
import * as Layer from 'effect/Layer';
import * as Redacted from 'effect/Redacted';
import * as HttpClient from 'effect/http/HttpClient';
import * as HttpClientResponse from 'effect/http/HttpClientResponse';
import * as Registry from 'effect/reactivity/AtomRegistry';
import * as TestClock from 'effect/testing/TestClock';
import { readingAtoms } from '../../src/client/reading/atoms.ts';
import { liveSource } from '../../src/client/reading/live.ts';
import { offlineSource, ReadingSource } from '../../src/client/reading/source.ts';
import { setting } from '../server/fixtures.ts';

function session(answer: (url: URL) => Response) {
  const client = HttpClient.make((request, url) => Effect.sync(() => {
    assert.equal(request.headers.authorization, 'Bearer launch');
    assert.equal(url.origin, 'http://127.0.0.1:3322');
    assert.equal(url.href.includes('launch'), false);
    return HttpClientResponse.fromWeb(request, answer(url));
  }));
  return liveSource('http://127.0.0.1:3322', Redacted.make('launch')).pipe(
    Layer.provide(Layer.succeed(HttpClient.HttpClient, client)),
  );
}

test('only a pending first reading is retried, with a delay between requests', async (t) => {
  const { sheet, generation } = setting(t).sample();
  const requests: string[] = [];
  const layer = session((url) => {
    requests.push(url.pathname);
    if (requests.length === 1) return Response.json({ pending: true }, { status: 202 });
    if (url.pathname === '/api/theory') return Response.json({ error: 'Load the new reading.' }, { status: 409 });
    return Response.json(sheet, { headers: { 'Forma-Generation': generation } });
  });
  await Effect.runPromise(Effect.gen(function* () {
    const source = yield* ReadingSource;
    const pending = yield* Effect.forkChild(source.sheet);
    yield* TestClock.adjust('349 millis');
    assert.deepEqual(requests, ['/api/sheet']);
    yield* TestClock.adjust('1 millis');
    assert.equal((yield* Fiber.join(pending)).generation, generation);
    const error = yield* Effect.flip(source.theory('evicted', 'editor/forma/retry'));
    assert.equal(error._tag, 'RequestFailed');
    assert.equal(error.status, 409);
    assert.equal(error.message, 'Load the new reading.');
    assert.deepEqual(requests, ['/api/sheet', '/api/sheet', '/api/theory']);
  }).pipe(Effect.provide(layer), Effect.provide(TestClock.layer())));
});

test('a detail from a different generation or theory cannot fill the selected passage', async (t) => {
  const { sample, key } = setting(t);
  const { sheet, generation, theories } = sample();
  const layer = session((url) => {
    const headers = { 'Forma-Generation': url.searchParams.get('id') === key ? 'old' : generation };
    if (url.pathname === '/api/sheet') return Response.json(sheet, { headers: { 'Forma-Generation': 'old' } });
    assert.equal(url.searchParams.get('generation'), generation);
    return Response.json(theories[key], { headers });
  });
  await Effect.runPromise(Effect.gen(function* () {
    const source = yield* ReadingSource;
    assert.match((yield* Effect.flip(source.sheet)).message, /different generation/);
    assert.match((yield* Effect.flip(source.theory(generation, key))).message, /different generation/);
    assert.match((yield* Effect.flip(source.theory(generation, 'other'))).message, /unavailable/);
  }).pipe(Effect.provide(layer)));
});

test('the offline layer needs no HTTP service and rejects mixed readings at acquisition', async (t) => {
  const { sample, key } = setting(t);
  const snapshot = sample();
  const { sheet, generation } = snapshot;
  const open = Effect.gen(function* () {
    const source = yield* ReadingSource;
    assert.equal((yield* source.sheet).generation, generation);
    assert.equal((yield* source.theory(generation, key)).key, key);
    assert.equal((yield* Effect.flip(source.theory('old', key)))._tag, 'InvalidReading');
    assert.equal((yield* Effect.flip(source.theory(generation, 'missing')))._tag, 'InvalidReading');
  });
  await Effect.runPromise(open.pipe(Effect.provide(offlineSource(JSON.stringify(snapshot)))));
  for (const json of ['{', JSON.stringify({ ...snapshot, sheet: { ...sheet, generation: 'old' } })]) {
    const failure = await Effect.runPromise(Effect.service(ReadingSource).pipe(Effect.provide(offlineSource(json)), Effect.flip));
    assert.equal(failure._tag, 'InvalidReading');
  }
});

test('a mounted detail is shared only within one launch and generation and is cancelled at teardown', () => {
  const started: string[] = [];
  const stopped: string[] = [];
  const make = (name: string) => readingAtoms(Layer.succeed(ReadingSource, ReadingSource.of({
    sheet: Effect.never, status: Effect.never,
    theory: (generation, id) => Effect.gen(function* () {
      const request = [name, generation, id].join('/');
      started.push(request);
      return yield* Effect.never.pipe(Effect.onInterrupt(() => Effect.sync(() => { stopped.push(request); })));
    }),
  })), false);
  const registry = Registry.make();
  const first = make('first');
  const next = make('next');
  try {
    registry.mount(first.details('a', 'retry'));
    registry.mount(first.details('a', 'retry'));
    registry.mount(first.details('b', 'retry'));
    registry.mount(next.details('a', 'retry'));
    assert.deepEqual(started, ['first/a/retry', 'first/b/retry', 'next/a/retry']);
  } finally {
    registry.dispose();
  }
  assert.deepEqual(stopped.sort(), started);
});
