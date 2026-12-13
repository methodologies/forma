// Keep the declaration, the owner atom and each ordered tuple separate. Alloy's receipt can omit fields.
import type { TraceStep } from '../intent.ts';
import { isRecord, list, nameOf, record } from './native.ts';

type Field = { signature: string; name: string; type?: string };
type Relation = { owner: string; field: string; tuples: string[][] };

export function alloyDeclarations(native: unknown) {
  const { command, measures, sigs } = record(native);
  const scopes = list(record(measures).scopes).filter((scope): scope is string => typeof scope === 'string');
  const signatures: string[] = [];
  const fields: Field[] = [];
  for (const [signature, sig] of Object.entries(record(sigs))) {
    if (!isRecord(sig) || sig.builtin) continue;
    const cardinality = nameOf(sig.cardinality);
    signatures.push(cardinality && cardinality !== 'none' ? `${cardinality} ${signature}` : signature);
    for (const [name, field] of Object.entries(record(sig.fields))) {
      fields.push({ signature, name, type: nameOf(record(field).type) });
    }
  }
  return { command: nameOf(command), scopes, signatures, fields };
}

const tuple = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((atom) => typeof atom === 'string');

/** If a projection lacks the atom/field/tuple structure, the reader can still show its values as given. */
export function alloyInstance(values: TraceStep['values'], fields: Field[]) {
  const relations: Relation[] = [];
  const reported = new Set<string>();
  for (const [owner, entries] of Object.entries(values)) {
    if (!isRecord(entries)) return;
    for (const [field, tuples] of Object.entries(entries)) {
      if (!Array.isArray(tuples) || !tuples.every(tuple)) return;
      relations.push({ owner, field, tuples });
      reported.add(field);
    }
  }
  // The receipt does not associate every atom with a declaring signature. Never guess from the atom's name.
  const unreported = fields.filter(({ name }) => !reported.has(name));
  return { atoms: Object.keys(values), relations, unreported };
}

/** In a temporal instance, an absent report still differs from an explicit empty tuple set. */
export function alloyRows(current: Relation[], previous: Relation[] = []) {
  const rows = new Map<string, { owner: string; field: string; before?: string[][]; after?: string[][] }>();
  for (const [side, relations] of [['after', current], ['before', previous]] as const) {
    for (const { owner, field, tuples } of relations) {
      const key = JSON.stringify([owner, field]);
      const row = rows.get(key) ?? { owner, field };
      row[side] = tuples;
      rows.set(key, row);
    }
  }
  return Array.from(rows.values());
}
