// Name absences in the declared argument. They may be intentional.
// No graph can infer that two native targets denote the same behaviour.
import { roleOf } from './layout.mjs';

export function gaps({ models, experiments, links }) {
  const result = [];
  for (const { id, file, about } of models) {
    const local = experiments.filter((q) => q.model === id);
    const role = roleOf(file);
    if (role === 'design' && !local.some((q) => q.refinement)) {
      result.push({ kind: 'refinement', id, message: 'No refinement from this design to a simpler specification is declared here.' });
    }
    if (role === 'implementation' && !local.some((q) => q.refinement)) {
      // An implementation and a simpler account can describe the same
      // exchange while deliberately abstracting different things. Name
      // the missing step only where the author actually joined scopes.
      const scope = new Set(about);
      const related = models.filter((m) => ['design', 'specification'].includes(roleOf(m.file)) &&
        m.about?.some((term) => scope.has(term)));
      if (related.length) result.push({ kind: 'refinement', id, message:
        'This implementation model shares a participant or interaction with ' + related.map((m) => m.id).join(', ') +
        '. No refinement from ' + id + ' to a simpler model is declared here.' });
    }
    if (role === 'implementation' && !local.some((q) => q.observes)) {
      result.push({ kind: 'conformance', id, message: 'This implementation model has no recorded trace or drive experiment here.' });
    }
  }
  for (const q of experiments) {
    if (q.boundary) result.push({ kind: 'boundary', id: q.id, message: q.boundary.message });
  }
  for (const l of links) {
    const answered = l.pins.some((p) => experiments.some((q) => q.id === p.id && q.run));
    if (!answered) result.push({ kind: 'check', id: l.check, root: l.root, link: l.id,
      message: 'This Check has no linked experiment here with a matching run.' });
  }
  return result;
}
