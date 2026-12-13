// Read only the measurements the engine supplied (checks.md §reading). The recorded outcome stands on its own.
type Fields = Record<string, unknown>;

export const isRecord = (value: unknown): value is Fields =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
export const record = (value: unknown): Fields => isRecord(value) ? value : {};
export const nameOf = (value: unknown) => typeof value === 'string' && value.length ? value : undefined;
export const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
export const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];

// Quint and Spock tag integers outside the exact range of JavaScript numbers.
export function integerDigits(value: unknown) {
  if (!isRecord(value) || Object.keys(value).length !== 1) return;
  const digits = value['#bigint'];
  if (typeof digits === 'string' && /^-?\d+$/.test(digits)) return digits;
}

export function spockValue(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(spockValue).join(',') + ']';
  if (!isRecord(value)) return JSON.stringify(value);
  const digits = integerDigits(value);
  if (digits !== undefined) return digits;
  return '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + spockValue(value[key])).join(',') + '}';
}

export function nativeMeasures(engine: string, native: unknown) {
  const report = record(native);
  const measures: [string, string][] = [];
  function count(label: string, value: unknown) {
    if (isCount(value)) measures.push([label, String(value)]);
  }
  if (engine === 'spock' || engine === 'tlc') {
    count('Distinct states', report.distinct);
    count('Generated states', report.generated);
    count('Search depth', report.depth);
    if (typeof report.seconds === 'number' && Number.isFinite(report.seconds) && report.seconds >= 0) {
      measures.push(['Seconds', String(report.seconds)]);
    }
  } else if (engine === 'quint') {
    count('Sample limit', report.maxSamples);
    count('Step limit per run', report.maxSteps);
    count('Simulation seed', report.seed);
    count('Trace seed', record(report.report).seed);
  } else if (engine === 'alloy') {
    const { scope, stepsFrom, steps, bitwidth } = record(report.measures);
    // The receipt distinguishes an unspecified scope from an explicit zero.
    if (scope === null) measures.push(['Overall scope', 'default']);
    else count('Overall scope', scope);
    count('Bitwidth', bitwidth);
    count('Minimum steps', stepsFrom);
    count('Maximum steps', steps);
    if (typeof report.solver === 'string' && report.solver) measures.push(['Solver', report.solver]);
  }
  return measures;
}

export function uncheckedSubjects(native: unknown) {
  return list(record(native).unchecked).map((entry) => typeof entry === 'string' ? entry : JSON.stringify(entry));
}
