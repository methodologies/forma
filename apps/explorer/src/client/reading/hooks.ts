import { useAtomRefresh, useAtomValue } from '@effect/atom-react';
import * as Option from 'effect/Option';
import * as Atom from 'effect/reactivity/Atom';
import * as AsyncResult from 'effect/reactivity/AsyncResult';
import type { Theory } from '../../domain/reading.ts';
import type { Reader } from './atoms.ts';
import type { ReadFailure } from './source.ts';

const emptyDetail = Atom.make(AsyncResult.initial<Theory, ReadFailure>());
const idle = Atom.make(AsyncResult.initial());

function failure<A, E extends { message: string }>(result: AsyncResult.AsyncResult<A, E>) {
  if (!AsyncResult.isFailure(result)) return;
  return Option.getOrUndefined(AsyncResult.error(result))?.message ?? 'Cannot open this reading.';
}

export function useSheet(reader: Reader) {
  const current = useAtomValue(reader.sheet);
  const refresh = useAtomRefresh(reader.sheet);
  const sheet = Option.getOrUndefined(AsyncResult.value(current));
  const poll = useAtomValue(!reader.offline && sheet ? reader.status(sheet.generation) : idle);
  const status = Option.getOrUndefined(AsyncResult.value(poll));
  const error = failure(current) ?? failure(poll) ?? status?.error;
  const changed = !!status?.generation && sheet?.generation !== status.generation;
  return { sheet, error, changed, refresh, loading: current.waiting };
}

export interface Detail { theory?: Theory; error?: string; retry: () => void }

export function useTheory(reader: Reader, generation: string, id?: string): Detail {
  const detail = id ? reader.details(generation, id) : emptyDetail;
  const result = useAtomValue(detail);
  const retry = useAtomRefresh(detail);
  return { theory: Option.getOrUndefined(AsyncResult.value(result)), error: failure(result), retry };
}
