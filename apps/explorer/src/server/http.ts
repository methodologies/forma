import { createHash, timingSafeEqual } from 'node:crypto';
import * as Effect from 'effect/Effect';
import * as Redacted from 'effect/Redacted';
import { HttpServerRequest } from 'effect/http/HttpServerRequest';
import * as Response from 'effect/http/HttpServerResponse';
import type { Assets } from './page.ts';
import { status, type Store } from './store.ts';

export const GENERATION = 'Forma-Generation';
const jsonType = 'application/json; charset=utf-8';
const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "connect-src 'self'",
  "img-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');
const safeHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': policy,
};

const digest = (text: string) => createHash('sha256').update(text).digest();
const authorised = (header: string | undefined, token: Redacted.Redacted<string>) =>
  header?.startsWith('Bearer ') === true && timingSafeEqual(digest(header.slice('Bearer '.length)), digest(Redacted.value(token)));

const json = (code: number, value: unknown) => Response.jsonUnsafe(value, {
  status: code, headers: { 'Cache-Control': 'no-store', ...(code === 405 ? { Allow: 'GET' } : {}) },
});
const found = (generation: string, body: string) => Response.text(body, {
  contentType: jsonType, headers: { 'Cache-Control': 'no-store', [GENERATION]: generation },
});

function api(url: URL, state: Store) {
  if (url.pathname === '/api/status') return json(200, status(state));
  const detail = url.pathname === '/api/theory';
  if (!detail && url.pathname !== '/api/sheet') return json(404, { error: 'The available reads are status, sheet and theory.' });
  const id = url.searchParams.get('id') ?? '';
  const generation = url.searchParams.get('generation');
  if (detail && !id) return json(400, { error: 'Choose a theory with id=<id>.' });
  if (detail && !generation) return json(400, { error: 'Give the generation of the current sheet.' });
  if (!state.active) return state.error === null ? json(202, { pending: true }) : json(503, { error: state.error });
  if (!detail) return found(state.active.generation, state.active.sheet);
  const reading = [state.active, state.previous].find((item) => item?.generation === generation);
  if (!reading) return json(409, { error: 'That reading is no longer kept. Load the new reading.' });
  const body = reading.theories.get(id);
  return body === undefined ? json(404, { error: 'This reading holds nothing by that id.' }) : found(reading.generation, body);
}

export function application(origin: URL, token: Redacted.Redacted<string>, files: Assets, current: Effect.Effect<Store>) {
  return Effect.gen(function* () {
    const request = yield* HttpServerRequest;
    const { headers } = request;
    if (headers.host !== origin.host || (headers.origin !== undefined && headers.origin !== origin.origin))
      return json(403, { error: 'Only the serving loopback origin is allowed.' });
    const site = headers['sec-fetch-site'];
    if (site && site !== 'same-origin' && site !== 'none') return json(403, { error: 'Cross-site requests are refused.' });
    if (request.method !== 'GET') return json(405, { error: 'The explorer answers GET reads only.' });
    const url = URL.parse(request.url, origin);
    if (!url || url.origin !== origin.origin) return json(400, { error: 'Use a local Explorer address.' });
    if (url.pathname.startsWith('/api/')) {
      if (!authorised(headers.authorization, token))
        return json(401, { error: 'Open the launch URL printed by forma-explorer serve to read this project.' });
      return api(url, yield* current);
    }
    const file = files.get(url.pathname);
    if (!file) return json(404, { error: 'No such file of the explorer.' });
    return Response.text(file.body, { contentType: file.type, headers: { 'Cache-Control': 'no-cache' } });
  }).pipe(Effect.map(Response.setHeaders(safeHeaders)));
}
