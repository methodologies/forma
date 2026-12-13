// Two neighbouring states in a kept trace (checks.md §reading). A missing name differs from a name whose value
// is null. The order of an object's keys does not change its value.
import type { TraceStep } from '../intent.ts';
import { spockValue } from './native.ts';

function valueOf(values: TraceStep['values'], name: string, engine?: string): string | undefined {
  if (!Object.hasOwn(values, name)) return undefined;
  if (engine === 'spock') return spockValue(values[name]);
  // TLC's values are already printed in the model's notation (engines.md §trace).
  if (engine === 'tlc' && typeof values[name] === 'string') return values[name];
  return JSON.stringify(values[name], (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, value[key]]))
      : value,
  );
}

export function traceRows(step: TraceStep, previous?: TraceStep, engine?: string) {
  const names = new Set([...Object.keys(step.values), ...Object.keys(previous?.values ?? {})]);
  return Array.from(names, (name) => {
    const before = previous && valueOf(previous.values, name, engine);
    const value = valueOf(step.values, name, engine);
    const change = !previous || value === before ? null : before === undefined ? 'added' : value === undefined ? 'removed' : 'changed';
    return { name, before, value, change };
  });
}
