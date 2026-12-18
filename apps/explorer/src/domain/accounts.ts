import * as S from 'effect/Schema';

// Only addresses and the words needed to follow them belong on the
// project sheet. A visit to a named answer still loads its own basis.
const text = S.String;
const texts = S.Array(text);
const optional = S.optional(text);
const words = S.Struct({
  path: text, title: text, summary: S.optional(S.NullOr(text)), local: text, meaning: text, hash: optional,
  claim: optional, holdsWhen: optional, failsWhen: optional, limits: optional,
});
const intent = S.Array(S.Struct({
  record: text, root: text, check: optional,
  relationship: S.Literals(['described-by', 'realises', 'formalises']),
  state: S.Literals(['current', 'changed', 'unsaved', 'unavailable']),
  current: S.optional(words), saved: S.optional(words), error: optional,
}));
const entry = {
  id: text, title: text, source: text, uses: S.optional(texts), intent,
  files: S.Array(S.Struct({ path: text, available: S.Boolean })),
  treatments: S.Array(S.Struct({ theory: text, experiments: texts })),
};
const transition = S.Struct({ from: text, action: text, to: text, when: optional, effect: optional });
const behaviour = S.Struct({
  ...entry, description: text, participants: S.optional(texts), interactions: S.optional(texts),
  transitions: S.optional(S.Array(transition)),
});
const claim = S.Struct({
  ...entry, statement: text, behaviours: texts, rationale: optional, assumptions: S.optional(texts),
  origin: S.Literals(['requirement', 'observation', 'constraint', 'hypothesis']),
});
const account = S.Struct({
  component: text, folder: text, responsibility: optional, source: optional, vocabulary: optional, context: optional, intent,
  subjects: S.Array(S.Struct({ id: text, title: optional, meaning: text, dependsOn: S.optional(texts), failsWhen: optional })),
  behaviours: S.Array(behaviour), claims: S.Array(claim),
});
export const accounts = S.optional(S.Array(account));
export const addresses = S.optional(S.Struct({
  behaviours: S.optional(texts), claims: S.optional(texts), subjects: S.optional(texts),
}));
export const targets = S.optional(S.Array(S.Struct({
  subject: text, refersTo: text, file: text, term: text, lines: S.Array(S.Int.check(S.isGreaterThan(0))),
})));
export const related = S.optional(S.Array(S.Struct({
  component: text, kind: S.Literals(['component', 'behaviour', 'claim']), id: text, title: text,
})));
export const judgements = { supports: S.optional(texts), challenges: S.optional(texts) };
export type Addresses = typeof addresses.Type;
export type Account = typeof account.Type;
export type Behaviour = typeof behaviour.Type;
export type Claim = typeof claim.Type;
export type Reference = Account['intent'][number];
export const origin = {
  requirement: 'Owner requirement', observation: 'Observation', constraint: 'Design constraint', hypothesis: 'Hypothesis',
};
