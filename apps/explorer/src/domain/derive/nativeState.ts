import type { TraceStep } from '../intent.ts';
import { integerDigits, isRecord } from './native.ts';
import { traceRows } from './trace.ts';

// Give a nested Spock record a row per field. Arrays remain arrays, including arrays of pairs.
function spockFields(step: TraceStep): TraceStep {
  const fields: [string, unknown][] = [];
  function add(parent: string, values: TraceStep['values']) {
    for (const [key, value] of Object.entries(values)) {
      const name = /^[a-zA-Z_]\w*$/.test(key)
        ? (parent ? `${parent}.${key}` : key)
        : `${parent}[${JSON.stringify(key)}]`;
      if (isRecord(value) && Object.keys(value).length && integerDigits(value) === undefined) add(name, value);
      else fields.push([name, value]);
    }
  }
  add('', step.values);
  return { label: step.label, values: Object.fromEntries(fields) };
}

// Quint's adapter stores arbitrary integers as digits. Do not pass them through a JavaScript number.
function quintValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(quintValue).join(', ')}]`;
  if (!isRecord(value)) return JSON.stringify(value);
  const keys = Object.keys(value).sort();
  if (keys.length === 1) {
    const digits = integerDigits(value);
    if (digits !== undefined) return digits;
    for (const [key, label] of [['#set', 'Set'], ['#tup', 'Tup']] as const) {
      const items = value[key];
      if (Array.isArray(items)) return `${label}(${items.map(quintValue).join(', ')})`;
    }
    const entries = value['#map'];
    if (Array.isArray(entries) && entries.every((p) => Array.isArray(p) && p.length === 2)) {
      return `Map(${entries.map(([k, v]) => `${quintValue(k)} → ${quintValue(v)}`).join(', ')})`;
    }
  }
  return `{${keys.map((key) => `${JSON.stringify(key)}: ${quintValue(value[key])}`).join(', ')}}`;
}

export function nativeRows(step: TraceStep, previous: TraceStep | undefined, engine: string) {
  if (engine === 'spock') return traceRows(spockFields(step), previous && spockFields(previous), engine);
  const rows = traceRows(step, previous, engine);
  if (engine !== 'quint') return rows;
  return rows.map((row) => ({
    ...row,
    before: previous && row.before !== undefined ? quintValue(previous.values[row.name]) : undefined,
    value: row.value !== undefined ? quintValue(step.values[row.name]) : undefined,
  }));
}
