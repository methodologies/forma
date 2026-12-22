// From one pinned finding to a draft an owner can consider. Explorer and the
// CLI use the same words, including warnings when the evidence has changed.
import { LAYERS } from '@methodologies/intent';
export { LAYERS };
import { assumed } from './accounts/assumed.mjs';
import { plain } from './checks/definitions.mjs';
import { modelText } from './checks/json.mjs';
import { selectHistory } from './compare.mjs';
import { focusFinding } from './focus.mjs';
import { pinnedAnswer } from './reading.mjs';
import { prose } from './definition.mjs';
import { commandAt, requireThat as check, shellPath, theoryArgument } from './project.mjs';
import { cuts, fair, found, instead, prediction, restriction } from './wording.mjs';

const heading = (layer) => `# Proposed ${layer} change\n\n`;

// An owner decides about something that happened. Name its steps in order.
// The full states stay in the run, one command away.
function happened(steps) {
  if (!steps.length) return [];
  const left = steps.length - 12;
  return ['', 'What happened', '', ...steps.slice(0, 12).map((s, i) => (i + 1) + '. ' + s),
    ...(left > 0 ? ['', 'The run holds ' + left + (left === 1 ? ' more step.' : ' more steps.')] : [])];
}

// The page of a finding says what its results leave open. An owner who
// reads only the draft needs the same warnings.
function content(t, f, text) {
  const { evidence } = focusFinding(t, f.id);
  const histories = f.pins.map((pin, i) => {
    const answer = pinnedAnswer(t.runs, pin);
    const q = answer && answer.input.experiment;
    const path = answer && selectHistory(answer).path;
    const { expected, required, asExpected, refutes, reaches, checked = [], problem, gaps = [] } = evidence[i];
    return { id: pin.id, run: pin.run, outcome: answer?.outcome, available: !!answer, ...(q && { label: prediction(q) }), statement: q?.statement ?? 'Restore the cited evidence before using this result.',
      expected, required, asExpected, refutes, reaches,
      steps: path?.steps.map((s) => s.label + (s.args === undefined ? '' : ' ' + modelText(s.args))) ?? [],
      review: answer && pin.review, fieldReview: answer && pin.fieldReview,
      properties: answer?.properties ?? [], undecided: checked.filter((d) => d.undecided).map((d) => d.name),
      fairness: answer?.fairness ?? [], restrictions: answer?.restrictions ?? [],
      scope: q?.scope, assumptions: answer ? assumed(answer.input) : [], limits: q?.limits ?? [],
      open: [...(problem ? [problem] : []), ...gaps.map((g) => g.message)] };
  });
  const result = (h) => !h.outcome ? 'cited answer unavailable' : found(h) + (h.asExpected ? '' : ' · unexpected, ' + instead(h));
  const lines = [
    'Draft for an owner to decide. No Intent record or Check has changed.', '',
    ...(f.reasons.length ? ['**Reconsider the evidence first.** ' + f.reasons.join(' · '), ''] : []),
    // Words of its own replace no conclusion. The reasoning argues for that one.
    ...(text ? [prose(text, '--text'), '', '## Conclusion'] : [f.conclusion]), '', ...(text ? [f.conclusion, ''] : []), '## Reasoning', '', f.because, '', `From ${t.key} · ${f.id}.`,
    ...(f.confirmation ? ['', 'Review of this finding — ' + f.confirmation.because] : []),
    ...(f.from ?? []).flatMap((v) => ['', `Cited finding · ${v.theory}#${v.id} [${v.state}]`, '', v.conclusion]),
    ...histories.flatMap((h) => ['', `### ${h.id} · run ${h.run} · ${result(h)}`, '', (h.label ? h.label + ' — ' : '') + h.statement,
      ...(h.scope ? ['', h.scope] : []), ...happened(h.steps), '',
      ...h.properties.map((p) => '- ' + (h.undecided.includes(plain(p.name)) ? 'Not decided · ' : '') + p.kind + ' · ' + p.name),
      ...h.fairness.map((f) => '- ' + fair(f)),
      ...cuts(h.restrictions).map((r) => '- ' + restriction(r)),
      ...h.assumptions.flatMap((a) => ['- Assumes — ' + a.statement, ...(a.failsWhen ? ['  Fails when — ' + a.failsWhen] : [])]),
      ...h.limits.map((l) => '- Limit — ' + l), ...h.open.map((s) => '- Left open — ' + s),
      ...(h.fieldReview ? ['', 'Observed fields reviewed in ' + h.fieldReview.run + ' — ' + h.fieldReview.because] : []),
      ...(h.review ? ['', 'Reviewed interpretation — ' + h.review.because, '', h.review.statement, h.review.scope,
        ...(h.review.assumptions ?? []).filter((a) => a.statement).map((a) => '- Assumes — ' + a.statement), ...h.review.limits.map((s) => '- Limit — ' + s)] : [])]),
    '', '## Conditions for reconsideration', '', f.reopen, '',
  ];
  return { histories, body: lines.join('\n') };
}

export function proposalOptions(t, f, namesInAreas) {
  return {
    body: content(t, f).body,
    layers: LAYERS.map((layer) => ({
      name: layer, heading: heading(layer),
      command: `${commandAt()} propose --layer ${layer} ${theoryArgument(t.key, namesInAreas)} ${shellPath(f.id)}`,
    })),
  };
}

export function propose(t, name, { layer, text }) {
  const f = t.findings.find((f) => f.id === name);
  check(f, `No finding ${name} in ${t.key}.`);
  check(LAYERS.includes(layer), `Select --layer ${LAYERS.join(', ')}.`);
  const { histories, body } = content(t, f, text);
  return { draft: true, theory: t.key, finding: name, layer, state: f.state, histories, markdown: heading(layer) + body };
}
