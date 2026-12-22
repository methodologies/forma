import { isDeepStrictEqual } from 'node:util';
import { pairedPaths, requestComparison } from './requests.mjs';
import { historyStep, spockPaths } from './checks/report.mjs';
import { events } from './checks/observations.mjs';
import { checkInterpretation } from './checks/evidence.mjs';
import { answered, differences } from './inputs.mjs';
import { requireThat as check } from './project.mjs';

export function observations(source) {
  return events(source).map(({ event }, i) =>
    historyStep(event.action ?? 'Observation ' + (i + 1), event.args, event.state));
}

// Compare recorded observations to recorded observations. Inferred states
// remain in the native trace report, separate from the observation itself.
export function paths(answer) {
  const { operation } = answer.input.experiment;
  if (operation === 'trace') return [{ label: 'Recorded events', steps: observations(answer.input.trace.source) }];
  if (operation === 'test') return answer.episodes.map((episode, i) => ({
    label: 'Driver episode ' + (i + 1) + ' · seed ' + episode[0].request.seed + (answer.failureEpisode === i + 1 ? ' · original failure' :
      answer.failureEpisode && i + 1 > answer.failureEpisode ? ' · reduction attempt' : ''),
    steps: episode.map(({ request, response }) => historyStep(request.action ?? request.op, request.args, response.state ?? response)),
  }));
  return spockPaths(answer.native);
}

// Give experiment, comparison and replay readers the same episode numbers.
// A recorded trace contributes its observations, never a possible model path.
export function selectHistory(answer, index = answer.failureEpisode ?? 1, step) {
  const list = paths(answer);
  const path = list[index - 1];
  if (step !== undefined) check(path && path.steps[step - 1],
    'No step ' + step + ' in path ' + index + '. Read the experiment without --step for the available steps.');
  const { back_to, back_step } = answer.native;
  const loop = index === 1 && back_to !== undefined && answer.native.trace?.length ?
    { to: back_to + 1, action: back_step?.action ?? 'stuttering', ...(back_step?.args && { args: back_step.args }) } : null;
  return {
    histories: list.map((p, i) => ({ index: i + 1, label: p.label, steps: p.steps.length })),
    path: path ? { index, ...path, ...(loop && { loop }), ...(step !== undefined && { selectedStep: step }) } : null,
  };
}

function side(key, { run, at, answer }, index) {
  const q = answer.input.experiment;
  const { histories, path } = selectHistory(answer, index);
  check(index === undefined || path, `No history ${index} for ${q.id} in ${key}.`);
  const problem = checkInterpretation(answer);
  return { theory: key, id: q.id, run, at, operation: q.operation, target: q.target, scope: q.scope,
    limits: q.limits, outcome: answer.outcome, detail: answer.detail, ...(problem && { problem }),
    ...(q.operation === 'trace' && { peakCandidates: answer.native.most }), ...(answer.fairness?.length && { fairness: answer.fairness }),
    ...(answer.restrictions?.length && { restrictions: answer.restrictions }), histories: histories.map((v) => v.label), path };
}

export function firstDifference(left, right) {
  for (let at = 0; at < Math.max(left.length, right.length); at++) {
    const x = left[at] ?? null, y = right[at] ?? null;
    if (isDeepStrictEqual(x, y)) continue;
    const keys = new Set([...Object.keys(x?.values ?? {}), ...Object.keys(y?.values ?? {})]);
    const fields = [...keys].filter((k) => !isDeepStrictEqual(x?.values[k], y?.values[k]));
    return { step: at + 1, left: x, right: y, fields };
  }
  return null;
}

export function compare(leftKey, left, rightKey, right, options) {
  const { leftPath, rightPath, aligned } = pairedPaths(left.answer, right.answer, options);
  const a = side(leftKey, left, leftPath);
  const b = side(rightKey, right, rightPath);
  const changes = differences(answered(left.answer), answered(right.answer));
  // A schedule that never starves an action can decide a result by itself.
  if (!isDeepStrictEqual(a.fairness, b.fairness)) changes.push('assumed fairness');
  if (a.peakCandidates !== undefined && b.peakCandidates !== undefined && a.peakCandidates !== b.peakCandidates) {
    changes.push(`model states that fit one step ${a.peakCandidates} → ${b.peakCandidates}`);
  }
  const requests = a.operation === 'test' && b.operation === 'test' && a.path && b.path
    ? requestComparison(left.answer.episodes, a.path.index, right.answer.episodes, b.path.index) : undefined;
  if (requests && aligned) requests.aligned = aligned;
  const loopChanged = !!(a.path && b.path) && !isDeepStrictEqual(a.path.loop, b.path.loop);
  return { left: a, right: b, changes, ...(requests && { requests }), ...(loopChanged && { loopChanged }), comparable: !!(a.path && b.path),
    firstDifference: a.path && b.path ? firstDifference(a.path.steps, b.path.steps) : null };
}
