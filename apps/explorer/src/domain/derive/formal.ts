// Reverse only the links the authors supplied. A missing Check still has an ID and one claim per link.
import type { Edition, Examination, Formal, IntentCheck, Subject } from '../intent.ts';

type Connection = { exam: Examination; link: Examination['links'][number] };
export type CheckEntry = { id: string; check?: IntentCheck; connections: Connection[] };

export function checksIn(formal: Formal): CheckEntry[] {
  const entries = new Map<string, CheckEntry>();
  for (const check of formal.intent.checks) entries.set(check.id, { id: check.id, check, connections: [] });
  for (const exam of formal.examinations) {
    for (const link of exam.links) {
      const entry: CheckEntry = entries.get(link.check) ?? { id: link.check, connections: [] };
      entry.connections.push({ exam, link });
      entries.set(link.check, entry);
    }
  }
  return [...entries.values()];
}

/** Index only the questions explicitly bound in each current declaration.
 * Different outcomes invite comparison. They say nothing about model equivalence. */
export function claimFindings(formal: Formal) {
  const questions = new Map(formal.examinations.flatMap((exam) =>
    exam.questions.map((q) => [exam.name + '/' + q.id, q] as const)));
  const findings = new Map<string, string>();
  for (const subject of formal.subjects) {
    if (!subject.id.startsWith('claim:')) continue;
    const outcomes = new Set<string>();
    const bound = new Set<string>();
    for (const { name, id } of subject.questions) {
      const q = questions.get(name + '/' + id);
      if (!q) continue;
      bound.add(name);
      outcomes.add(!q.result ? 'not run' : q.current ? q.result.outcome : 'run due again');
    }
    const compare = (outcomes.has('counterexample') && (outcomes.has('proved') || outcomes.has('no-counterexample')))
      || (outcomes.has('witness') && outcomes.has('no-witness'));
    const labels = [...outcomes];
    if (!bound.size) labels.push('No bound questions');
    else if (bound.size < subject.meanings.length) labels.push('Some definitions have no bound question');
    if (compare) labels.unshift('Compare findings');
    findings.set(subject.id, labels.join(' · '));
  }
  return findings;
}

/** A saved comparison names both revisions. A later save must not silently change either side. */
export const questionKey = (name: string, edition: Edition, id: string) => name + '/' + edition.revision + '/' + id;

export function canCompare(examinations: Examination[]) {
  let count = 0;
  for (const exam of examinations) {
    count += exam.questions.length;
    for (const earlier of exam.history) count += earlier.questions.length;
    if (count > 1) return true;
  }
  return false;
}

// From an earlier version, prefer the latest occurrence. From the current version,
// prefer the most recent predecessor. Either question can have changed its meaning.
export function compareQuestion(exam: Examination, edition: Edition, id: string) {
  const partner = [exam, ...exam.history.toReversed()].find((other) =>
    other.revision !== edition.revision && other.questions.some((q) => q.id === id));
  const left = questionKey(exam.name, edition, id);
  return partner ? { left, right: questionKey(exam.name, partner, id) } : { left };
}

/** A file shared by two questions does not bind a subject to both. */
export function boundSubjects(edition: Edition, id: string) {
  return edition.subjects.flatMap((subject) => {
    const bindings = subject.bindings.filter((b) => b.questions.includes(id));
    return bindings.length ? [{ subject, bindings }] : [];
  });
}

// A generated model may occupy one long line. Bound the number of highlights drawn at once,
// with a way to reach every later match on that line. The full source remains unchanged.
function excerpt(text: string, term: string | undefined, part: number) {
  const margin = 100;
  if (text.length <= 2 * margin + (term?.length ?? 0)) return { parts: term ? text.split(term) : [text] };
  const starts: number[] = [];
  if (term) {
    for (let at = text.indexOf(term); at !== -1; ) {
      starts.push(at);
      at = text.indexOf(term, Math.max(2 * margin, at + margin) + 1);
    }
  }
  const match = starts[part] ?? starts[0] ?? 0;
  let left = Math.max(0, match - margin);
  let right = Math.max(2 * margin, match + margin) + (term?.length ?? 0);
  // Keep UTF-16 surrogate pairs together at either edge.
  if (left && /[\uDC00-\uDFFF]/.test(text.charAt(left))) left--;
  if (/[\uDC00-\uDFFF]/.test(text.charAt(right))) right++;
  const shown = text.slice(left, right);
  return {
    parts: term ? shown.split(term) : [shown],
    clip: { before: left > 0, after: right < text.length, count: starts.length },
  };
}

/** Read only the supplied occurrence lines. A line in the surrounding context may contain the same text. */
export function sourceWindow(source: string, binding: Subject['bindings'][number], at: number, part = 0) {
  const selected = binding.lines[at];
  if (selected === undefined) return [];
  const lines = source.split(/\r\n?|\n/);
  const start = Math.max(0, selected - 3);
  return lines.slice(start, selected + 2).map((text, i) => {
    const line = start + i + 1;
    const term = binding.lines.includes(line) ? binding.term : undefined;
    return { line, selected: line === selected, ...excerpt(text, term, line === selected ? part : 0) };
  });
}
