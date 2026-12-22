import { modelText } from '../../../library/src/checks/json.mjs';
import { asked, triage } from '../../../library/src/wording.mjs';

export function step(value) {
  if (!value) return 'End of history';
  const args = value.args === undefined ? '' : ' ' + modelText(value.args);
  return value.label + args + '  ' + modelText(value.values);
}

// The steps of an induction that do not hold. None of them is a history of
// the system, so they keep a heading of their own.
export function failedSteps({ failures = [] }) {
  const values = (state) => '  ' + modelText(state.state);
  const lines = failures.slice(0, 4).flatMap(({ label, pre, post, reachability }) => ['  Failed · ' + label,
    ...(pre ? ['    ' + (post ? 'Before the step' : 'In this state') + values(pre)] : []),
    ...(reachability ? ['      ' + triage(reachability)] : []),
    ...(post ? ['    ' + (pre ? 'After the step' : 'At the start') + values(post)] : [])]);
  return failures.length > 4 ? [...lines, '  … ' + (failures.length - 4) + ' more in native.failures (--json)'] : lines;
}

// The report belongs to the failing seed, even when the reader has
// selected a passing attempt. The native counts exclude the reset.
export function reportContext({ native, failureEpisode, asExpected }, selected) {
  if (!failureEpisode) return [];
  const { failed_seed, model, original_steps: original, shrunk_steps: reduced } = native;
  const lines = ['Spock report · seed ' + failed_seed + ' · model ' + model + (asExpected ? ' · a disagreement was expected' : '')];
  if (Number.isInteger(original) && Number.isInteger(reduced) && reduced >= 0 && reduced < original) {
    lines.push('  Spock reduced the failure from ' + original + ' ' + (original === 1 ? 'action' : 'actions') +
      ' to ' + reduced + '. Report lines follow the shorter history, starting with reset at line 1.');
  }
  if (selected && selected !== failureEpisode) {
    lines.push('  The original failure is in episode ' + failureEpisode + '. This report concerns that failure, even when another path is selected.');
  }
  return lines;
}

// The tool signs its reports with a saying. It is no part of the result.
export const reported = (detail) => detail.trimEnd().split('\n').filter((line) => !line.startsWith('🖖'));

// This excerpt is for the reader only. Forma establishes the outcome
// from Spock's structured report, never from the wording of an error.
function diagnostic({ answer, path }) {
  const { native } = answer;
  if (answer.outcome !== 'diverges' || !native.detail) return [];
  const lines = reported(native.detail);
  const excerpt = lines.slice(0, 10).map((s) => '  ' + (s.length > 300 ? s.slice(0, 299) + '…' : s));
  if (lines.length > excerpt.length || lines.some((s) => s.length > 300)) excerpt.push('  … full report in result.answer.native.detail (--json)');
  const context = reportContext(answer, path?.index);
  return ['', ...(context.length ? context : ['Spock report']), ...excerpt];
}

export function requestLines(r) {
  if (!r) return [];
  const n = r.shared;
  const selection = r.aligned ? ['The ' + r.aligned + ' path is the only one that starts with the entire failing request sequence.'] : [];
  if (n === Math.min(r.left, r.right)) return [...selection, asked(r)];
  const hint = (paths, side, other) => paths?.length ?
    ['  --' + side + '-path ' + paths[0] + ' starts with every request in the selected ' + other + ' path.'] : [];
  return [asked(r),
    ...hint(r.leftPaths, 'left', 'right'), ...hint(r.rightPaths, 'right', 'left')];
}

export function historyLines(result, command) {
  const { histories, path } = result;
  if (!path) return diagnostic(result);
  const { steps, index, label, selectedStep } = path;
  const show = (n) => '  ' + n + '  ' + step(steps[n - 1]);
  const lines = ['Path ' + index + ' of ' + histories.length + ' · ' + label + ' · ' +
    steps.length + (steps.length === 1 ? ' step' : ' steps')];
  if (selectedStep) {
    lines.push('  Step ' + selectedStep + (selectedStep > 1 ? ' and its predecessor' : ''));
    if (selectedStep > 1) lines.push(show(selectedStep - 1));
    lines.push(show(selectedStep));
  } else if (steps.length <= 12) {
    lines.push(...steps.map((_, i) => show(i + 1)));
  } else {
    lines.push(...steps.slice(0, 6).map((_, i) => show(i + 1)),
      '  … steps 7–' + (steps.length - 4) + ' omitted · ' + command + ' --path ' + index + ' --step 7',
      ...steps.slice(-4).map((_, i) => show(steps.length - 3 + i)));
  }
  if (path.loop) lines.push('  Loop to step ' + path.loop.to + ' via ' + path.loop.action +
    (path.loop.args?.length ? ' ' + modelText(path.loop.args) : ''));
  const others = histories.filter((h) => h.index !== index);
  if (others.length) {
    lines.push('Other paths · ' + command + ' --path ' + others[0].index);
    for (const h of others.slice(0, 5)) lines.push('  ' + h.index + '  ' + h.label + ' · ' + h.steps +
      (h.steps === 1 ? ' step' : ' steps'));
    if (others.length > 5) lines.push('  … ' + (others.length - 5) + ' more in result.histories (--json)');
  }
  lines.push(...diagnostic(result));
  lines.push('Selected history · ' + command + ' --path ' + index + ' --json');
  return lines;
}
