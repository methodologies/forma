import * as Option from 'effect/Option';
import * as Schema from 'effect/Schema';
import * as Struct from 'effect/Struct';

// One vocabulary for parsed addresses, links, and the route seen by a page.
// Keep a missing or malformed destination distinct from the project home.
const view = Schema.Literals([
  'system', 'project', 'files', 'subjects', 'checks', 'review',
  'findings', 'experiments', 'models', 'intent', 'compare', 'map',
]);
const field = Schema.optional(Schema.String);
const location = Schema.Struct({
  theory: field, view: Schema.optional(view),
  part: field, behaviour: field, property: field, assumption: field, state: field, file: field,
  filter: field, subject: field, model: field, line: field, finding: field, link: field,
  experiment: field, run: field, path: field, step: field,
  other: field, right: field, rightRun: field, rightPath: field, rightStep: field,
  align: field, inset: field, group: field, scope: field, under: field,
  page: field, layout: field,
});
const fields = Struct.keys(location.fields);
const parse = Schema.decodeUnknownOption(location);

export type View = typeof view.Type | 'unavailable';
export type Route = Omit<typeof location.Type, 'view'> & { readonly view?: View };

export function address(route: Route) {
  const params = new URLSearchParams();
  for (const key of fields) if (route[key] !== undefined) params.set(key, route[key]);
  return '#' + (params.toString() || 'view=project');
}

export function readAddress(url: string): Route {
  const params = new URLSearchParams(url.slice(url.indexOf('#') + 1));
  const selected = Object.fromEntries(fields.flatMap((key) => params.has(key) ? [[key, params.get(key)]] : []));
  return Option.getOrElse(parse(selected), () => ({ view: 'unavailable' } as const));
}
