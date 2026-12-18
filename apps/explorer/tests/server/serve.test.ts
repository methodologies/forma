import * as Effect from 'effect/Effect';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { serve } from './harness.ts';
import { GENERATION } from '../../src/server/http.ts';
import { setting } from './fixtures.ts';
import type { ProjectReader } from '../../src/server/compute.ts';
import { ReadError } from '../../src/server/message.ts';

test('live data requires the launch credential, origin, host and GET', async (t) => {
  const setup = setting(t);
  const server = await serve(setup);
  t.after(() => server.close());
  const { token, origin, url } = server;
  assert.equal(url, origin + '/#token=' + token);
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  const address = origin + '/api/sheet';
  const auth = { authorization: 'Bearer ' + token };
  const page = await fetch(origin);
  assert.match(page.headers.get('Content-Security-Policy')!, /script-src 'self'/);
  assert.doesNotMatch(await page.text(), /reply|token=/);
  const chunk = await fetch(origin + '/chunks/Details-a9.js');
  assert.match(chunk.headers.get('Content-Type') ?? '', /javascript/);
  assert.match(await chunk.text(), /export const page/);
  assert.equal((await fetch(origin + '/chunks/unknown.js')).status, 404);
  assert.equal((await fetch(address)).status, 401);
  assert.equal((await fetch(address, { headers: { authorization: 'Bearer no' } })).status, 401);
  assert.equal((await fetch(address, { method: 'POST', headers: auth })).status, 405);
  assert.equal((await fetch(address, { headers: { ...auth, origin: 'https://example.com' } })).status, 403);
  for (const headers of [{ host: 'wrong.invalid' }, { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }]) {
    const code = await new Promise<number | undefined>((resolve, reject) => {
      request(address, { headers: { ...auth, ...headers } }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject).end();
    });
    assert.equal(code, 403);
  }
  await server.ready;
  const result = await fetch(address, { headers: auth });
  assert.equal(result.status, 200);
  const sheet = await result.json();
  assert.equal(result.headers.get(GENERATION), sheet.generation);
  const details = origin + '/api/theory?id=' + encodeURIComponent(setup.key);
  assert.equal((await fetch(details, { headers: auth })).status, 400);
  assert.equal((await fetch(details + '&generation=gone', { headers: auth })).status, 409);
  const item = await fetch(details + '&generation=' + sheet.generation, { headers: auth });
  assert.equal((await item.json()).key, setup.key);
  assert.equal(item.headers.get(GENERATION), sheet.generation);
  await server.close();
  const another = await serve(setup);
  assert.notEqual(another.token, token);
  await another.close();
});

test('closing the service interrupts an unfinished first read and releases the port', async (t) => {
  const setup = setting(t);
  let cancelled = false;
  const server = await serve(setup, {
    read: () => Effect.never.pipe(Effect.onInterrupt(() => Effect.sync(() => { cancelled = true; }))),
  });
  t.after(() => server.close());
  const port = Number(new URL(server.origin).port);
  const pending = await fetch(server.origin + '/api/sheet', { headers: { authorization: 'Bearer ' + server.token } });
  assert.equal(pending.status, 202);
  assert.deepEqual(await pending.json(), { pending: true });
  await assert.rejects(serve({ ...setup, port }), /already in use/);
  await server.close();
  assert.ok(cancelled);
  const next = await serve({ ...setup, port });
  t.after(() => next.close());
  assert.equal(next.origin, server.origin);
  assert.notEqual(next.token, server.token);
});

test('a failed computation keeps the old generation and two later changes evict it', async (t) => {
  const setup = setting(t);
  const before = setup.sample();
  let mode = 'first';
  const read: ProjectReader['Service']['read'] = () => Effect.suspend(() => {
    if (mode === 'fail') return Effect.fail(new ReadError({ message: 'temporary failure' }));
    return Effect.succeed({ kind: 'computed' as const, snapshot: mode === 'first' ? before : setup.sample() });
  });
  const server = await serve({ ...setup, everyMs: 20 }, { read });
  t.after(() => server.close());
  const get = (path: string) => fetch(server.origin + '/api/' + path, { headers: { authorization: 'Bearer ' + server.token } });
  const wait = async (test: (status: { generation: string; error: string }) => boolean) => {
    for (let i = 0; i < 100; i++) {
      if (test(await (await get('status')).json())) return;
      await delay(20);
    }
    assert.fail('The read did not settle.');
  };
  await server.ready;
  mode = 'fail';
  await wait((v) => v.error === 'temporary failure');
  assert.equal((await (await get('sheet')).json()).generation, before.generation);
  setup.set('Changed');
  mode = 'second';
  await wait((v) => v.generation === setup.sample().generation);
  const old = 'theory?id=' + setup.key + '&generation=' + before.generation;
  assert.equal((await get(old)).status, 200);
  setup.set('Third');
  await wait((v) => v.generation === setup.sample().generation);
  assert.equal((await get(old)).status, 409);
});
