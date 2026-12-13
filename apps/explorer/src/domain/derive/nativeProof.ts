// A failed induction step can have a pre-state and a post-state without a path from an initial state.
import { isCount, isRecord, list, nameOf, record, uncheckedSubjects } from './native.ts';
import { spockState, spockSteps } from './nativeTrace.ts';

function proofCounts({ obligations, proved, failed, unknown }: Record<string, unknown>) {
  if (!isCount(obligations) || !isCount(proved) || !isCount(failed) || !isCount(unknown)) return;
  return { Obligations: obligations, Proved: proved, Failed: failed, Unknown: unknown };
}

function reachability(value: unknown) {
  const { kind, depth, steps, witness } = record(value);
  if (kind === 'unreachable' && isCount(depth)) return { kind, depth } as const;
  if (kind === 'reachable' && isCount(steps)) return { kind, steps, witness: spockSteps(witness) } as const;
}

function obligations(value: unknown) {
  return list(value).filter(isRecord).flatMap((entry) => {
    const label = nameOf(entry.label);
    if (!label) return [];
    return [{
      label, kind: nameOf(entry.kind), reason: nameOf(entry.reason),
      target: nameOf(entry.target), action: nameOf(entry.action),
      pre: spockState(entry.pre, 'Pre-state'), post: spockState(entry.post, 'Post-state'),
      reachability: reachability(entry.reachability),
    }];
  });
}

export function proofDetails(native: unknown) {
  const report = record(native);
  return {
    counts: proofCounts(report),
    unchecked: uncheckedSubjects(report),
    failures: obligations(report.failures),
    unknowns: obligations(report.unknowns),
  };
}
