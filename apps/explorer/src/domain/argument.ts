import { assumed, type Assumed } from '../../../../library/src/accounts/assumed.mjs';
import { statedBy, versions } from '../../../../library/src/checks/definitions.mjs';
import { found, instead, otherForm, unassumed } from '../../../../library/src/wording.mjs';
import type { Answer, Experiment, Outline, Run, Sheet } from './reading.ts';

export type { Assumed };

// The conditions that applied to this answer, never today's wording.
export const taken = (answer: Answer): Assumed[] => assumed(answer.input);

// What stands in place of an empty list.
export const unnamed = ({ rules }: Answer) => rules?.otherForm ? otherForm : unassumed;

// A name with an owner is a component's entry. A bare name belongs to a
// theory, and an import brings the names of its own theory with it.
export function assumptionAddress(a: Assumed) {
  return a.refersTo ?? (a.name.includes('/') ? a.name : undefined);
}

// A theory keeps its answers when it moves, and another one can take over
// its address. What an answer says about its own theory leads to where that
// theory is today. The address of any other theory stays as written.
export const ownerToday = (key: string, recorded: string | undefined, owner = key) => owner === recorded ? key : owner;

// An outcome as a page spells it. One that nobody expected names the
// property it is about, since the word alone can be the very one its author
// was waiting for.
const result = ({ outcome, expected, required, rules }: Answer) =>
  ({ outcome: outcome.replaceAll('-', ' '), expected, required, refutes: rules?.refutes, reaches: rules?.reaches });
export const outcomeOf = (a: Answer) => a.asExpected ? result(a).outcome : found(result(a));
export const insteadOf = (a: Answer) => instead(result(a));

const answerIn = (id: string, run?: Run) => run?.answers.find((a) => a.id === id);

// Two branches can each answer today's inputs, and both runs then count.
export const sameInputs = (q: Experiment, run: Run) => !!answerIn(q.id, run)?.rules?.sameInputs;

// The reading compares today's words with one answer. The pairs fit another
// one only if it was made under the same words.
export function wordsSince(q: Experiment, answer: Answer | undefined, runs: readonly Run[]) {
  const compared = answerIn(q.id, runs.find((r) => r.id === (q.run ?? q.previous)))?.basis?.interpretation;
  return compared !== undefined && answer?.basis?.interpretation === compared ? q.wordChanges : undefined;
}

// Each version of an entry that an engine checked, with the model that
// holds its line today. That model can belong to another theory.
export function exactly({ theories }: Pick<Sheet, 'theories'>, investigations: readonly { t: Outline; selected: readonly string[] }[], address: string) {
  const models = new Map(theories.flatMap((t) => t.models.map((m) => [t.key + '/' + m.file, m] as const)));
  return investigations.flatMap(({ t, selected }) => versions(t.experiments.filter((q) => selected.includes(q.id)).map((q) =>
    ({ ...q, checked: statedBy(q, address) }))).map((version) => ({ t, version, model: version.path === undefined ? undefined : models.get(version.path) })));
}
