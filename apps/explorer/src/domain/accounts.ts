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
const uses = S.Array(S.Struct({ theory: text, experiments: texts }));
const entry = {
  id: text, title: text, source: text, uses: S.optional(texts), intent,
  files: S.Array(S.Struct({ path: text, available: S.Boolean })),
  treatments: uses,
};
// Who rests on this entry, and which findings take a position on it.
const relied = {
  assumedIn: uses, assumedBy: texts,
  positions: S.Array(S.Struct({ theory: text, finding: text, relationship: S.Literals(['supports', 'challenges']), state: text })),
};
const transition = S.Struct({ from: text, action: text, to: text, when: optional, effect: optional });
const behaviour = S.Struct({
  ...entry, description: text, participants: S.optional(texts), interactions: S.optional(texts),
  transitions: S.optional(S.Array(transition)),
});
const property = S.Struct({
  ...entry, ...relied, statement: text, behaviours: texts, rationale: optional, assumes: S.optional(texts),
  origin: S.Literals(['requirement', 'observation', 'constraint', 'hypothesis']),
});
const assumption = S.Struct({
  ...entry, ...relied, statement: text, failsWhen: text, participants: S.optional(texts), interactions: S.optional(texts),
  properties: S.optional(texts), rationale: optional,
});
const account = S.Struct({
  component: text, folder: text, responsibility: optional, source: optional, vocabulary: optional, context: optional, intent,
  subjects: S.Array(S.Struct({ id: text, title: optional, meaning: text, dependsOn: S.optional(texts) })),
  behaviours: S.Array(behaviour), properties: S.Array(property), assumptions: S.Array(assumption),
});
export const accounts = S.optional(S.Array(account));
export const addresses = S.optional(S.Struct({
  examines: S.optional(texts), assumes: S.optional(texts), behaviours: S.optional(texts), subjects: S.optional(texts),
}));
export const targets = S.optional(S.Array(S.Struct({
  subject: text, refersTo: text, file: text, term: text, lines: S.Array(S.Int.check(S.isGreaterThan(0))),
})));
export const related = S.optional(S.Array(S.Struct({
  component: text, kind: S.Literals(['component', 'behaviour', 'property', 'assumption']), id: text, title: text,
})));
// A finding keeps an address. Its kind and title go when the entry does.
export const judgements = { supports: S.optional(texts), challenges: S.optional(texts), positions: S.optional(S.Array(S.Struct({
  relationship: S.Literals(['supports', 'challenges']), ref: text, title: optional,
  kind: S.optional(S.Literals(['behaviour', 'property', 'assumption'])),
}))) };
// What an experiment takes for granted, and the event that would break it.
// An entry that has gone leaves its address and no words.
export const assumptions = S.optional(S.Array(S.Struct({
  name: text, statement: optional, theory: optional, failsWhen: optional, refersTo: optional, kind: optional, title: optional,
})));
export type Addresses = typeof addresses.Type;
export type Account = typeof account.Type;
export type Behaviour = typeof behaviour.Type;
export type Property = typeof property.Type;
export type Assumption = typeof assumption.Type;
export type Entry = Behaviour | Property | Assumption;
export type Reference = Account['intent'][number];

// One order for every reading of a component. What it does comes first,
// then what must be true of it, then what it takes for granted.
export const kinds = ['behaviour', 'property', 'assumption'] as const;
export type Kind = typeof kinds[number];
export const lists = { behaviour: 'behaviours', property: 'properties', assumption: 'assumptions' } as const;
export const kindTitle = { behaviour: 'Behaviours', property: 'Properties', assumption: 'Assumptions' };

export function kindOf(entry: Entry): Kind {
  return 'description' in entry ? 'behaviour' : 'failsWhen' in entry ? 'assumption' : 'property';
}

// A bare name in a component belongs to that component.
export const addressOf = (component: string, name: string) => name.includes('/') ? name : component + '/' + name;

// The words that an entry uses, with those they build on in turn.
export function termsOf(entry: Entry, { subjects }: Account) {
  const ids = new Set(entry.uses), terms = new Map(subjects.map((v) => [v.id, v]));
  if ('description' in entry) for (const { from, action, to } of entry.transitions ?? []) for (const id of [from, action, to]) ids.add(id);
  for (const id of ids) for (const parent of terms.get(id)?.dependsOn ?? []) ids.add(parent);
  return [...ids].flatMap((id) => terms.get(id) ?? []);
}

export function entryAt(accounts: readonly Account[] | undefined, ref: string): Entry | undefined {
  const [component, id] = ref.split('/');
  const account = accounts?.find((a) => a.component === component);
  return account && kinds.flatMap((kind): readonly Entry[] => account[lists[kind]]).find((v) => v.id === id);
}
