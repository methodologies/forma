// From one pinned finding to a draft an owner can consider. Explorer and the
// CLI use the same words, including warnings when the evidence has changed.
import { LAYERS } from '@methodologies/intent';
export { LAYERS };
import { pinnedAnswer } from './reading.mjs';
import { prose } from './definition.mjs';
import { commandAt, requireThat as check, shellPath, theoryArgument } from './project.mjs';

const heading = (layer) => `# Proposed ${layer} change\n\n`;

function content(t, f, text) {
  const histories = f.pins.map((pin) => {
    const answer = pinnedAnswer(t.runs, pin);
    const q = answer && answer.input.experiment;
    return { id: pin.id, run: pin.run, outcome: answer?.outcome, available: !!answer, statement: q?.statement ?? 'Restore the cited evidence before using this result.',
      review: answer && pin.review, fieldReview: answer && pin.fieldReview,
      properties: answer?.properties ?? [], fairness: answer?.fairness ?? [],
      scope: q?.scope, assumptions: [...(q?.assumptions ?? []), ...(answer?.input.subjects ?? [])
        .filter((s) => s.id.startsWith('premise:')).map((s) => s.meaning)], limits: q?.limits ?? [] };
  });
  const lines = [
    'Draft for an owner to decide. No Intent record or Check has changed.', '',
    ...(f.reasons.length ? ['**Reconsider the evidence first.** ' + f.reasons.join(' · '), ''] : []),
    text ? prose(text, '--text') : f.conclusion, '', '## Reasoning', '', f.because, '', `From ${t.key} · ${f.id}.`,
    ...(f.confirmation ? ['', 'Review of this finding — ' + f.confirmation.because] : []),
    ...(f.from ?? []).flatMap((v) => ['', `Cited finding · ${v.theory}#${v.id} [${v.state}]`, '', v.conclusion]),
    ...histories.flatMap((h) => ['', `### ${h.id} · run ${h.run} · ${h.outcome ?? 'cited answer unavailable'}`, '', h.available ? 'Statement under test — ' + h.statement : h.statement,
      ...(h.scope ? ['', h.scope] : []),
      ...h.properties.map((p) => '- ' + p.kind + ' · ' + p.name),
      ...h.fairness.map((f) => '- ' + f.kind + ' fairness · ' + f.action),
      ...h.assumptions.map((a) => '- Assumes ' + a), ...h.limits.map((l) => '- Limit — ' + l),
      ...(h.fieldReview ? ['', 'Observed fields reviewed in ' + h.fieldReview.run + ' — ' + h.fieldReview.because] : []),
      ...(h.review ? ['', 'Reviewed interpretation — ' + h.review.because, '', h.review.statement, h.review.scope,
        ...(h.review.assumptions ?? []).map((s) => '- Assumes ' + s), ...h.review.limits.map((s) => '- Limit — ' + s)] : [])]),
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
