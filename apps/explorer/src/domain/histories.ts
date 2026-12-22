import { equal } from '@forma/library/requests';
import type { Answer } from './reading.ts';

export type Values = Record<string, unknown>;
export type Frame = { action: string; args?: unknown; values: Values; inferred?: Values; line?: number };
export interface History { name: string; frames: Frame[] }

const nativeFrame = ({ action, args, state }: { action: string | null; args: readonly unknown[]; state: Values }): Frame =>
  ({ action: action ?? 'Initial state', args: args.length ? args : undefined, values: state });

const argsOf = (value: unknown) => Array.isArray(value) && !value.length ? undefined : value;

export function observed(source: string, behavior: Answer['native']['behavior']): Frame[] {
  let number = 0;
  const inferred = new Map(behavior?.map((f) => [f.line, f.state]));
  return source.split(/\r?\n/).flatMap((line, i) => {
    if (!line.trim()) return [];
    // Trace source is the original NDJSON. Match the CLI's lossless integer
    // representation instead of silently displaying a rounded measurement.
    const parse = JSON.parse as (s: string, reviver: (k: string, v: unknown, context: { source?: string }) => unknown) =>
      { action?: string; args?: unknown; state: Values };
    const event = parse(line, (_, v, ctx) => {
      if (typeof v !== 'number' || !Number.isInteger(v) || Number.isSafeInteger(v)) return v;
      if (!ctx?.source) throw new Error('This browser cannot display the exact observation. Use the saved NDJSON.');
      return { '#bigint': ctx.source };
    });
    number++;
    return [{ action: event.action ?? 'Observation ' + number, line: i + 1, args: argsOf(event.args),
      values: event.state, inferred: inferred.get(i + 1) }];
  });
}

export function histories(a: Answer): History[] {
  const result: History[] = [];
  const { native } = a;
  if (a.input.trace) return [{ name: 'Recorded observations', frames: observed(a.input.trace.source, native.behavior) }];
  if (a.episodes) return a.episodes.map((episode, i) => ({
    name: 'Driver episode ' + (i + 1) + ' · seed ' + String(episode[0]?.request.seed ?? '?') +
      (a.failureEpisode === i + 1 ? ' · original failure' :
        a.failureEpisode && i + 1 > a.failureEpisode ? ' · reduction attempt' : ''),
    frames: episode.map(({ request, response }) => ({
      action: String(request.action ?? request.op), args: argsOf(request.args),
      values: response.state && typeof response.state === 'object' ? response.state as Values : response,
    })),
  }));
  if (Array.isArray(native.trace) && native.trace.length) {
    result.push({ name: native.trace_kind ? 'Partial trace' : 'Counterexample', frames: native.trace.map(nativeFrame) });
  }
  for (const w of native.witnesses ?? []) result.push({ name: 'Witness · ' + w.name, frames: w.trace.map(nativeFrame) });
  return result;
}

export function different(a?: Pick<Frame, 'values'>, b?: Pick<Frame, 'values'>) {
  const keys = new Set([...Object.keys(a?.values ?? {}), ...Object.keys(b?.values ?? {})]);
  return [...keys].filter((key) => !equal(a?.values[key], b?.values[key]));
}
export function firstDifference(a: Frame[], b: Frame[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]?.action !== b[i]?.action || !equal(a[i]?.args, b[i]?.args) || different(a[i], b[i]).length) return i;
  }
  return null;
}
