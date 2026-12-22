// Everything an experiment takes for granted, in the words that applied
// to these inputs. Works on a saved answer as well as today's files. A
// local assumption that stands for a component's entry appears once. An
// entry that leads nowhere has a name and no words.
export function assumed({ subjects = [], account = [], models }) {
  const owner = models?.[0].theory;
  const entries = new Map(account.map((r) => [r.ref, r]));
  const local = subjects.filter((s) => s.id.startsWith('assumption:')).map((s) => {
    // An observation can examine the entry its model takes for granted. The
    // event that would end it stays the same.
    const entry = entries.get(s.refersTo), failsWhen = s.failsWhen ?? entry?.failsWhen;
    return { name: s.id.slice('assumption:'.length), ...(s.theory !== owner && { theory: s.theory }), statement: s.meaning,
      ...(failsWhen && { failsWhen }), ...(entry && { refersTo: s.refersTo, ...titled(entry) }) };
  });
  const covered = new Set(local.map((a) => a.refersTo));
  return [...local, ...account.filter((r) => r.role === 'assumes' && !covered.has(r.ref)).map((r) =>
    ({ name: r.ref, ...titled(r), ...(r.kind && { statement: r.statement }), ...(r.failsWhen && { failsWhen: r.failsWhen }) }))];
}

// The entries an answer can speak for. A behaviour is neither true nor
// false, so no answer gives it a part. It counts where the author named it,
// and not where a property brought it along.
export function examinedBy({ account = [], experiment }) {
  const named = (r) => r.kind === 'behaviour' && experiment.examines?.includes(r.ref);
  return account.filter((r) => r.role === 'examines' || named(r)).map((r) => ({ ref: r.ref, ...titled(r) }));
}

/** The kind and the title of an entry, if anybody can read them. */
export const titled = ({ kind, title }) => kind ? { kind, title } : {};
