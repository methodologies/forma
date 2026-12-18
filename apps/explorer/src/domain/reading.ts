// One checked boundary for live and offline readings. Keep unknown native
// fields for the complete report view, including exact integer tags.
import * as S from 'effect/Schema';
import * as Struct from 'effect/Struct';
import { accounts, addresses, judgements, related, targets } from './accounts.ts';

const text = S.String;
const texts = S.Array(text);
const count = S.Int.check(S.isGreaterThanOrEqualTo(0));
const positive = S.Int.check(S.isGreaterThan(0));
const record = S.Record(text, S.Unknown);
// Native reports and saved records carry fields beyond the ones rendered
// here. Keep those bytes represented when a reader opens the full report.
const openRecord = <const Fields extends S.Struct.Fields>(fields: Fields) =>
  S.StructWithRest(S.Struct(fields), [record]);
const confirmation = S.Struct({
  because: text, by: S.optional(text), at: S.optional(text), changes: texts,
});
const checkState = { state: text, reasons: texts, confirmation: S.optional(confirmation), at: S.optional(text) };
const work = S.Struct({ ...checkState, theory: text, kind: text, id: text, action: text, command: S.optional(text), root: S.optional(text) });
const binding = S.Struct({ file: text, term: text, experiments: S.optional(texts), lines: S.optional(S.Array(S.Finite)) });
const subject = S.Struct({
  id: text, meaning: text, theory: S.optional(text), failsWhen: S.optional(text), dependsOn: S.optional(texts),
  refersTo: S.optional(text), watch: S.optional(texts), bindings: S.optional(S.Array(binding)),
});
const participant = S.Struct({
  id: text, name: text, kind: S.Literals(['component', 'actor', 'external']), within: S.optional(text),
});
const interaction = S.Struct({ id: text, from: text, to: text, title: text });
const location = {
  source: text, theories: texts,
  participatesIn: S.optional(S.Array(S.Struct({ component: text, id: text, title: text }))),
  files: S.Array(S.Struct({ path: text, available: S.Boolean })),
  intent: S.Array(S.Struct({ root: text, record: text, title: text, path: text })),
};
const system = S.Struct({
  accounts,
  participants: S.Array(S.Struct({ ...participant.fields, ...location })),
  interactions: S.Array(S.Struct({ ...interaction.fields, ...location })),
});
const about = S.optional(texts);
const representation = S.Literals(['existing', 'proposal', 'prototype', 'alternative', 'fault']);
const represents = S.optional(representation);
const variants = S.optional(S.Record(text, representation));
const model = openRecord({
  about, represents, variants,
  id: text, meaning: text, file: text, imports: S.optional(texts), source: S.optional(text),
  ref: S.optional(text), path: S.optional(text), theory: S.optional(text), sources: S.optional(texts), uses: S.optional(texts),
});
const recorder = S.Struct({ runtime: S.Literals(['node', 'exec']), entry: text, args: S.optional(texts) });
const declaration = {
  program: S.optional(text),
  recorder: S.optional(recorder),
  id: text, operation: S.Literals(['prove', 'check', 'refine', 'test', 'trace']), target: text,
  statement: text, scope: text, limits: texts, assumptions: S.optional(texts), uses: S.optional(texts),
  watch: S.optional(texts), driver: S.optional(text), observes: S.optional(texts), trace: S.optional(text),
  model: text, expect: S.optional(text), test: S.optional(text),
  control: S.optional(S.Struct({ for: text, kind: text, name: text })),
  refinement: S.optional(S.Struct({ against: text, spec: text, via: text, preserves: text, hides: text })),
};
const boundary = S.optional(S.Struct({
  theory: text, path: text, message: text, next: S.Array(S.Struct({ id: text, target: text })),
}));
const experiment = openRecord({
  boundary, account: addresses, about, represents, recordedAt: S.optional(text),
  ...declaration, ...checkState, definition: text, run: S.optional(text), previous: S.optional(S.NullOr(text)), outcome: S.optional(text),
  subjects: S.optional(S.Array(subject)), files: S.optional(texts), detail: S.optional(text),
  peakCandidates: S.optional(count),
  sourceChanges: S.optional(S.Array(S.Struct({
    ref: text, path: text, previousPath: text, line: positive, before: text, after: text,
  }))),
  descriptionChanges: S.optional(S.Array(S.Struct({ ref: text, before: text, after: text }))),
});
const pathStep = openRecord({ action: S.NullOr(text), args: S.Array(S.Unknown), state: record, line: S.optional(S.Finite) });
const native = openRecord({
  model: text, spec: text, most: S.optional(count),
  trace: S.optional(S.Union([text, S.Array(pathStep)])),
  witnesses: S.optional(S.Array(S.Struct({ name: text, kind: text, trace: S.Array(pathStep) }))),
  outcome: S.optional(openRecord({ kind: text, line: S.optional(S.Finite), name: S.optional(text) })),
  behavior: S.optional(S.Array(pathStep)),
  fields_covered: S.optional(S.Finite), actions_covered: S.optional(S.Finite),
  fields_total: S.optional(S.Finite), actions_total: S.optional(S.Finite),
  missing_fields: S.optional(texts), missing_actions: S.optional(texts),
  coverage: S.optional(openRecord({ observed_fields: texts, missing_fields: texts, missing_actions: texts })),
  detail: S.optional(text), back_to: S.optional(S.Finite), back_step: S.optional(record), unchecked: S.optional(texts),
  failures: S.optional(S.Array(openRecord({ label: text, kind: text }))),
  unknowns: S.optional(S.Array(openRecord({ label: text, reason: text }))),
});
const pair = S.Struct({ request: record, response: record });
const input = openRecord({
  structure: S.optional(S.Array(S.Union([participant, interaction]))),
  models: S.Array(model), subjects: S.Array(subject), experiment: S.Struct(declaration), mapping: S.optional(text),
  trace: S.optional(S.Struct({ source: text, path: text })), driver: S.optional(S.Struct({ path: text, hash: text })),
  watched: S.Array(S.Struct({ path: text, hash: text })),
});
const answer = openRecord({
  input,
  config: S.optional(openRecord({ runtime: text, entry: text, args: texts })),
  id: text, outcome: text, detail: text, native, version: text, expected: text, asExpected: S.Boolean,
  properties: S.optional(S.Array(S.Struct({ kind: text, name: text }))),
  fairness: S.optional(S.Array(S.Struct({ kind: text, action: text }))),
  failureEpisode: S.optional(positive), episodes: S.optional(S.Array(S.Array(pair))), missing: S.optional(texts),
});
const run = openRecord({
  id: text, at: text, digest: text, build: text, after: texts, keep: S.optional(text), answers: S.Array(answer),
});
const pinFields = { operation: S.optional(declaration.operation), program: S.optional(text), id: text, run: text, outcome: text, available: S.Boolean };
const pin = openRecord(pinFields);
const proposal = S.Struct({
  body: text, layers: S.NonEmptyArray(S.Struct({ name: text, heading: text, command: text })),
});
const from = S.optional(S.Array(S.Struct({
  theory: text, id: text, state: text, digest: text, conclusion: text, currentConclusion: S.optional(text), visible: S.optional(S.Boolean),
})));
const review = S.Struct({ ...confirmation.fields, statement: text, scope: text, limits: texts });
const finding = openRecord({
  ...checkState, ...judgements, from, id: text, conclusion: text, because: text, reopen: text,
  pins: S.Array(openRecord({ ...pinFields, digest: text, review: S.optional(review) })), proposal,
});
const context = openRecord({
  check: openRecord({ claim: text, holdsWhen: text, failsWhen: text, limits: text, evidence: text, appliedBy: S.optional(S.NullOr(text)) }),
  owner: openRecord({ id: text, file: text, title: text, summary: S.optional(S.NullOr(text)) }),
  section: openRecord({ name: S.NullOr(text), prose: text }),
  records: S.optional(S.Array(S.Struct({ id: text, file: text, meaningHash: text }))),
  method: text, tests: S.Array(openRecord({ path: text, test: text })),
});
const link = openRecord({
  ...checkState, id: text, check: text, claim: text, root: text, because: text, limits: text, pins: S.Array(openRecord({ id: text })),
  context: S.optional(context), current: S.NullOr(context), relies: texts,
});
const gap = S.Struct({ kind: text, id: text, message: text, root: S.optional(text), link: S.optional(text) });
export const Theory = S.Struct({
  about, account: addresses, gaps: S.Array(gap),
  name: text, key: text, area: text, title: text, topic: S.optional(text), context: S.optional(text),
  models: S.Array(model), subjects: S.Array(subject),
  experiments: S.Array(experiment), findings: S.Array(finding), links: S.Array(link), runs: S.Array(run), review: S.Array(work),
  runChoices: S.Array(S.Struct({ id: text, names: texts })),
  transitions: S.Array(S.Struct({ from: text, to: text, action: text, when: S.optional(text) })),
});
// The Library owns the grouping and the direction of each relationship.
// The sheet contains enough to navigate without loading a single run.
const outlineExperiment = S.Struct({
  account: addresses, bindings: targets, assumptions: S.optional(texts),
  about, represents, recordedAt: S.optional(text),
  id: text, statement: text, operation: declaration.operation, model: text, target: text, definition: text,
  state: text, scope: text, limits: texts, group: S.Literals(['analysis', 'refinements', 'conformance']),
  boundary, from: text, run: S.optional(text), outcome: S.optional(text), control: declaration.control, refinement: declaration.refinement,
  observation: S.optional(S.Struct({ program: declaration.program, path: text, fields: texts, files: texts, recorder: S.optional(recorder),
    peakCandidates: S.optional(count) })),
});
const header = Struct.pick(Theory.fields, ['account', 'about', 'transitions', 'key', 'area', 'name', 'title', 'topic', 'context', 'review', 'gaps']);
const outline = S.Struct({
  ...header,
  models: S.Array(S.Struct({
    id: text, ref: text, file: text, meaning: text, role: text, imports: texts,
    about, represents, variants, uses: S.optional(texts),
  })),
  experiments: S.Array(outlineExperiment), subjects: S.Array(S.Struct(Struct.pick(subject.fields, ['id', 'meaning']))),
  findings: S.Array(S.Struct({ ...judgements, from, id: text, conclusion: text, reopen: text, state: text, evidence: S.Array(pin) })),
  links: S.Array(S.Struct({
    id: text, root: text, check: text, claim: text, savedClaim: S.optional(text), unavailable: S.optional(S.Boolean),
    because: text, limits: text, state: text, experiments: texts,
  })),
  answers: count,
});
const dependency = S.Struct({ theory: text, id: text, roles: texts });
const groups = S.Array(S.Struct({
  name: text, items: S.Array(S.Struct({ id: text, label: text, theories: texts, detail: text, search: text })),
}));
export type Group = typeof groups.Type[number];
const project = S.Struct({
  system,
  view: S.Struct({
    format: S.Literal(1), title: S.optional(text), warnings: S.optional(texts),
    views: S.Record(text, S.Union([S.Struct({ by: texts }), S.Struct({ groups: record })])),
    branches: S.Array(S.Struct({ path: text, parent: text, name: text, theories: texts })),
    groupBy: S.Struct({ checks: text, subjects: text, files: text, review: text }),
    pages: S.Struct({ theories: groups, checks: groups, subjects: groups, files: groups, review: groups }),
  }),
  selection: S.optional(S.Struct({ theory: S.optional(text), area: S.optional(text), notice: text })),
  files: S.Array(S.Struct({
    accounts: related,
    findings: S.Array(S.Struct({ theory: text, id: text, via: texts, experiments: texts })),
    declarations: S.Array(S.Struct({ file: text, id: text, field: text })),
    path: text, experiments: S.Array(S.Struct({ ...dependency.fields, effect: S.Literals(['rerun', 'review']) })), links: S.Array(dependency),
  })),
  unresolved: S.Array(S.Struct({ theory: text, experiment: text, reason: text })),
  theories: S.Array(outline), issues: S.Array(work),
  subjects: S.Array(S.Struct({
    id: text, meanings: S.Array(S.Struct({ theory: text, meaning: text, refersTo: S.optional(text), experiments: texts,
      consumers: S.Array(S.Struct({ theory: text, experiments: texts })) })),
  })),
  checks: S.Array(S.Struct({ id: text, root: text, check: text, theories: texts })),
});
export const Graph = S.Struct({
  generation: text, format: S.Literal(1), build: text, theories: S.Array(Theory), issues: S.Array(work), map: project,
});
export const Sheet = S.Struct({ ...project.fields, generation: text, build: text, computedAt: text });
export type Outline = typeof outline.Type;
export type Entry = typeof outlineExperiment.Type;
export const Status = S.Struct({
  generation: S.NullOr(text), computedAt: S.NullOr(text), refreshing: S.Boolean, error: S.NullOr(text),
});
const snapshot = S.Struct({ generation: text, computedAt: text, sheet: Sheet, theories: S.Record(text, Theory) });

// A sheet and its details travel separately over HTTP, together in an
// export. Validate both identity and membership before exposing either.
export function complete({ sheet, generation, computedAt, theories }: typeof snapshot.Type) {
  return sheet.generation === generation && sheet.computedAt === computedAt &&
    sheet.theories.length === Object.keys(theories).length &&
    new Set(sheet.theories.map((t) => t.key)).size === sheet.theories.length &&
    sheet.theories.every(({ key }) => Object.hasOwn(theories, key) && theories[key]?.key === key);
}

export const Snapshot = snapshot.check(S.makeFilter(complete));

export type Snapshot = typeof Snapshot.Type;
export type Sheet = typeof Sheet.Type;
export type Theory = typeof Theory.Type;
export type Status = typeof Status.Type;
export type Experiment = typeof experiment.Type;
export type Answer = typeof answer.Type;
export type Subject = typeof subject.Type;
export type Run = typeof run.Type;
export type Work = typeof work.Type;
export type Link = typeof link.Type;
