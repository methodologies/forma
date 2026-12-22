// A saved answer stays as it was recorded. What today's rules make of it is
// worked out by modules of the Library that also read files. No page can
// load those, so ask them here, once for each reading.
import { plain } from '../../../../library/src/checks/definitions.mjs';
import { checkInterpretation } from '../../../../library/src/checks/evidence.mjs';
import { inForm } from '../../../../library/src/definition.mjs';
import { breakers, judges } from '../../../../library/src/gaps.mjs';
import { sameExecution } from '../../../../library/src/inputs.mjs';
import { foundBy } from '../../../../library/src/reading.mjs';
import type { Answer, Rules, Theory } from '../domain/reading.ts';

export function withRules(theories: readonly Theory[]): Theory[] {
  const models = new Map(theories.flatMap((t) => t.models.map((m) => [m.path, m] as const)));
  return theories.map((t) => {
    const broken = breakers(t), faults = t.experiments.filter((q) => q.control?.kind === 'fault');
    function rules(a: Answer): Rules {
      // Of two branches that disagree neither is in use, although both ran on
      // today's inputs. Only a run on others comes with a list of source changes.
      const q = t.experiments.find((v) => v.id === a.id), same = q?.basis && !q.sourceChanges && (q.run ?? q.previous);
      const used = t.runs.find((r) => r.id === same)?.answers.find((v) => v.id === a.id);
      const brokenBy = [...new Set(a.properties?.map((p) => plain(p.name)))].map((name) =>
        [name, broken(a.input.models, name).map((v) => v.id).filter((id) => id !== a.id)] as const);
      // A fault can import a model that nobody can read today. Its aim then
      // stays open.
      const unrelated = faults.filter(({ control, files }) => {
        const sources = files?.flatMap((path) => models.get(path) ?? []) ?? [];
        return control!.for === a.id && a.properties && sources.length && sources.length === files?.length &&
          !judges({ ...a, properties: a.properties }, sources, control!.name);
      }).map((v) => v.id);
      const { refutes, reaches } = foundBy(a);
      return {
        problem: checkInterpretation(a), refutes, reaches, unrelated,
        brokenBy: Object.fromEntries(brokenBy.filter(([, by]) => by.length)),
        sameInputs: !!used && sameExecution(a, used), otherForm: !inForm(a.input),
      };
    }
    return { ...t, runs: t.runs.map((run) => ({ ...run, answers: run.answers.map((a) => ({ ...a, rules: rules(a) })) })) };
  });
}
