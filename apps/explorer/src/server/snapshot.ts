import * as Clock from 'effect/Clock';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import * as SchemaIssue from 'effect/SchemaIssue';
import { allGaps } from '../../../../library/src/gaps.mjs';
import { Graph, type Sheet, type Snapshot } from '../domain/reading.ts';
import { ReadError } from './message.ts';
import { withRules } from './rules.ts';

const explain = SchemaIssue.makeFormatterStandardSchemaV1();

// A position in a list leads to no file. Name each theory and record on the
// way as the project does.
function place(reading: unknown, path: readonly PropertyKey[]) {
  let at = Object(reading);
  return path.map((step) => {
    at = Object(at[step]);
    return typeof step === 'number' ? at.key ?? at.id ?? step : step;
  }).join(' · ');
}

export const snapshotOf = Effect.fn('Explorer.snapshot')(function* (value: unknown) {
  const { generation, build, theories, map } = yield* Schema.decodeUnknownEffect(Graph)(value).pipe(
    Effect.mapError(({ issue }) => new ReadError({ message: 'The Library returned an invalid project reading. ' +
      explain(issue).issues.map(({ message, path = [] }) => message + ' at ' + place(value, path as PropertyKey[]) + '.').join(' ') })),
  );
  const computedAt = new Date(yield* Clock.currentTimeMillis).toISOString();
  const keys = new Set(theories.map((t) => t.key));
  if (keys.size !== theories.length) return yield* new ReadError({ message: 'Two theories have the same address.' });
  if (map.theories.length !== keys.size || map.theories.some((t, i) => t.key !== theories[i]?.key)) {
    return yield* new ReadError({ message: 'The project map and its theories have different addresses.' });
  }
  const sheet: Sheet = { ...map, gaps: allGaps(map.theories), generation, build, computedAt };
  const judged = yield* Effect.try({ try: () => withRules(theories), catch: ReadError.from });
  return { generation, computedAt, sheet, theories: Object.fromEntries(judged.map((t) => [t.key, t])) } satisfies Snapshot;
});
