import type { Sheet, Standing } from '../../domain/reading.ts';

export type Place =
  | { kind: 'examination'; id?: string; revision?: string | number; question?: string; declaration?: string; transition?: string }
  | { kind: 'subject' | 'check'; id?: string }
  | { kind: 'compare'; id?: string; left?: string; right?: string }
  | { kind: 'brief'; id?: string };

/** Hash addresses work on disk and in the authorised tab. Never substitute another item for an explicit ID. */
export function placeIn(params: URLSearchParams, sheet: Sheet): Place {
  const get = (name: string) => params.get(name) ?? undefined;
  if (params.has('examination')) return {
    kind: 'examination', id: get('examination'), revision: get('revision'),
    question: get('question'), declaration: get('declaration'), transition: get('transition'),
  };
  if (params.has('compare')) return { kind: 'compare', id: get('compare'), left: get('left'), right: get('right') };
  for (const kind of ['subject', 'check', 'brief'] as const) if (params.has(kind)) return { kind, id: get(kind) };
  return sheet.documents.length && !sheet.formal.examinations.length ? { kind: 'brief' } : { kind: 'examination' };
}

export function address(standing: Standing, place: Place) {
  const search = new URLSearchParams({ [place.kind]: place.id ?? '' });
  for (const [key, value] of Object.entries(place)) {
    if (key !== 'kind' && key !== 'id' && value !== undefined) search.set(key, String(value));
  }
  if (standing === 'here') search.set('standing', standing);
  return { pathname: '/', search: search.toString() };
}

export const questionId = (id: string) => 'operation-' + id;
export const declarationId = (id: string) => 'declaration-' + id;
