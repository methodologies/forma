// A team can use another finding in its reasoning without importing
// a model or claiming that the other theory's experiments ran here.
import { terms } from './definition.mjs';
import { id, requireThat as check, safeName } from './project.mjs';

export const address = (source) => source.theory + '#' + source.id;

function reference(ref, project) {
  const parts = ref.split('#');
  check(parts.length === 2, 'Use a full finding reference such as api/forma/delivery#retention.');
  const [name, finding] = parts;
  safeName(project && name.startsWith('./') ? name.slice(2) : name);
  // Resolve only an explicit new citation. A sealed address must never
  // move to a namesake after a rename, a deletion or an area selection.
  const theory = project ? project.select(name, { projectWide: true }).key : name;
  return { theory, id: id(finding, 'finding ID') };
}

// Cache local readings for one command only. Resolve per finding so that
// unrelated findings in two theories can cite each other independently.
export function references(project, load) {
  const active = new Set(), resolved = new Set();
  function follow(ref) {
    const theory = project.theories.get(ref.theory);
    check(theory, 'Missing theory ' + ref.theory + '. Check the project boundary.');
    const item = load(theory).findings.find((f) => f.id === ref.id);
    check(item, 'Missing finding ' + address(ref) + '.');
    resolve(item);
    return item;
  }

  function resolve(item) {
    if (resolved.has(item) || !item.from) return;
    check(!active.has(item), 'Circular reference through finding ' + item.id + '.');
    active.add(item);
    try {
      item.from = item.from.map((ref) => {
        const name = address(ref);
        let value;
        try { value = follow(ref); }
        catch (error) {
          item.reasons.push(name + ' is unavailable — ' + error.message);
          return { ...ref, state: 'unavailable' };
        }
        const reworded = ref.conclusion !== value.conclusion, changed = reworded || ref.digest !== value.digest;
        if (changed) item.reasons.push('Cited finding ' + name + (reworded ? ' changed.' : ' was judged again, with the same conclusion.'));
        if (value.state !== 'current') item.reasons.push('Cited finding ' + name + ' needs review.');
        const visible = !project.area || project.theories.get(ref.theory)?.area === project.area;
        return { ...ref, visible, state: changed ? 'changed' : value.state,
          ...(changed && { currentConclusion: value.conclusion }) };
      });
      if (item.reasons.length) item.state = 'reopen';
      resolved.add(item);
    } finally { active.delete(item); }
  }
  return { resolve, follow };
}

// A replacement keeps its dependencies unless the author names new ones
// or explicitly clears them. A confirmation cannot silently change a conclusion.
export function pinSources(project, follow, self, previous, options = {}) {
  check(!(options.from && options.clearFrom), 'Choose --from or --clear-from.');
  const names = options.clearFrom ? [] : options.from ?? (previous?.from ?? []).map(address);
  const seen = new Set();
  function visit(ref) {
    const name = address(ref);
    check(name !== self, 'Circular finding reference through ' + name + '.');
    const item = follow(ref);
    check(item.state === 'current', 'Review ' + name + ' before citing it.');
    if (!seen.has(name)) {
      seen.add(name);
      for (const source of item.from ?? []) visit(source);
    }
    return item;
  }
  const refs = terms(names, '--from').map((name) => reference(name, options.from && project));
  terms(refs.map(address), '--from');
  const from = refs.map((ref) => {
    const { digest, conclusion } = visit(ref);
    if (options.confirm) {
      const prior = previous.from.find((source) => address(source) === address(ref));
      check(prior.conclusion === conclusion, 'The cited conclusion changed. Revisit the argument with forma find --replace.');
    }
    return { ...ref, digest, conclusion };
  });
  return from.length ? { from } : {};
}
