// The trace projection holds a single path. A Spock report may also contain several named witnesses.
import type { FormalQuestion, TraceStep } from '../intent.ts';
import { isCount, isRecord, list, nameOf, record, spockValue } from './native.ts';

type Step = TraceStep & { state?: number; source?: string };
type Loop = { at: number; action?: string; stuttering?: boolean };
export type NativePath = {
  title: string;
  steps: Step[];
  kind?: string;
  subject?: string;
  qualification?: string;
  loop?: Loop;
};

function actionOf(value: unknown) {
  const { action, args } = record(value);
  const name = nameOf(action);
  if (!name || !Array.isArray(args) || !args.length) return name;
  return `${name}(${args.map(spockValue).join(', ')})`;
}

export function spockState(value: unknown, label: string): TraceStep | undefined {
  const { state } = record(value);
  if (isRecord(state)) return { label: actionOf(value) ?? label, values: state };
}

export function spockSteps(trace: unknown): TraceStep[] {
  const steps: TraceStep[] = [];
  for (const entry of list(trace)) {
    // Never manufacture an action or join the two sides of a gap.
    const { action } = record(entry);
    if (steps.length === 0 ? action !== null : !nameOf(action)) return [];
    const step = spockState(entry, 'Initial state');
    if (!step) return [];
    steps.push(step);
  }
  return steps;
}

function spockPath(title: string, steps: TraceStep[], report: Record<string, unknown>): NativePath {
  const path: NativePath = { title, steps };
  const { trace_kind, back_to, back_step } = report;
  if (nameOf(trace_kind)) path.qualification = `The ${trace_kind} alone cannot show a violating run.`;
  if (isCount(back_to) && back_to < steps.length) {
    const action = actionOf(back_step);
    if (action) path.loop = { at: back_to, action };
    else if (back_step === undefined && back_to === steps.length - 1) path.loop = { at: back_to, stuttering: true };
  }
  return path;
}

function spockPaths(report: Record<string, unknown>, projection: TraceStep[]) {
  const paths: NativePath[] = [];
  const trace = spockSteps(report.trace);
  if (trace.length) paths.push(spockPath('Trace', trace, report));
  for (const item of list(report.witnesses)) {
    const witness = record(item);
    const steps = spockSteps(witness.trace);
    if (!steps.length) continue;
    paths.push({
      ...spockPath('Witness', steps, witness),
      kind: nameOf(witness.kind), subject: nameOf(witness.name),
    });
  }
  // The adapter projects the search trace or the first witness into result.steps.
  if (!paths.length && projection.length) paths.push(spockPath('Trace', projection, report));
  return paths;
}

function tlcPaths(native: Record<string, unknown>, projection: TraceStep[]): NativePath[] {
  const trace = record(native.trace);
  const states = list(trace.states);
  const steps = projection.map((step, i): Step => {
    if (states.length !== projection.length) return step;
    const entry = record(states[i]);
    const { module, line, operator } = record(entry.step);
    const source = [operator !== step.label && nameOf(operator), nameOf(module), isCount(line) ? `line ${line}` : undefined]
      .filter(Boolean).join(' · ');
    return { ...step, state: isCount(entry.state) ? entry.state : undefined, source };
  });
  const path: NativePath = { title: 'Trace', steps };
  const back = record(trace.back);
  const at = steps.findIndex((step) => step.state !== undefined && step.state === back.state);
  if (at >= 0) path.loop = { at, action: nameOf(record(back.step).operator) };
  else if (trace.stuttering === true) path.loop = { at: steps.length - 1, stuttering: true };
  return [path];
}

function alloyPaths(report: Record<string, unknown>, steps: TraceStep[]): NativePath[] {
  // A static Alloy solution also has loopBack: 0. Only successive states or a step bound identify a temporal instance.
  const measures = record(report.measures);
  const temporal = list(report.states).length > 1 || isCount(measures.steps) || isCount(measures.stepsFrom);
  if (!temporal) return steps.map((step) => ({ title: 'Instance', steps: [step] }));
  const path: NativePath = { title: 'Temporal instance', steps };
  if (isCount(report.loopBack) && report.loopBack < steps.length) path.loop = { at: report.loopBack };
  return [path];
}

type Result = Pick<NonNullable<FormalQuestion['result']>, 'steps' | 'native'>;

export function nativePaths(engine: string, { steps, native }: Result): NativePath[] {
  const report = record(native);
  if (engine === 'spock') return spockPaths(report, steps);
  if (!steps.length) return [];
  if (engine === 'tlc') return tlcPaths(report, steps);
  if (engine === 'alloy') return alloyPaths(report, steps);
  return [{ title: engine === 'quint' ? 'Sampled trace' : 'Trace', steps }];
}
