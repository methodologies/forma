// A focused reading keeps the current interpretation separate from
// the exact record selected. A citation never follows a moving default.
import { requireThat as check } from './project.mjs';
import { comparison, differences, prepare } from './inputs.mjs';
import { descriptionChanges, history, pinnedAnswer, reading, runChoices, sourceChanges } from './reading.mjs';
import { selectHistory } from './compare.mjs';
import { selectRun } from './record/runs.mjs';

export function focusFinding(t, name) {
  const f = t.findings.find((item) => item.id === name);
  check(f, 'No finding ' + name + ' in ' + t.key + '.');
  const evidence = f.pins.map((pin) => {
    const answer = pinnedAnswer(t.runs, pin);
    if (!answer) return { ...pin, available: false };
    const { statement, operation, program, model, target, scope, limits, assumptions } = answer.input.experiment;
    const { represents } = answer.input.models[0];
    return { ...pin, statement, operation, model, target, scope, limits,
      expected: answer.expected, asExpected: answer.asExpected,
      ...(assumptions && { assumptions }), ...(program && { program }), ...(represents && { represents }) };
  });
  return { theory: t.key, title: t.title, finding: f, evidence };
}

// Compare the requested answer, which can be outside the default
// reading. Use the current declaration to resolve paths, even after
// a move. A missing declaration leaves the original answer readable.
function changesToday(project, theory, current, answer) {
  if (!current?.basis) return {};
  if (current.basis.interpretation === answer.basis.interpretation) return { changes: [], sourceChanges: [] };
  const input = prepare(project, theory, current.id);
  const { current: checked, at } = comparison(input);
  check(current.basis.interpretation === checked.interpretation, 'Inputs changed while reading. Read the experiment again.');
  const descriptions = descriptionChanges(answer.input, input);
  return { changes: differences(answer.basis, at(answer.basis)), sourceChanges: sourceChanges(answer.input, input),
    ...(descriptions.length && { descriptionChanges: descriptions }) };
}

export function focusExperiment(project, theory, id, name, { path, step } = {}) {
  const t = reading(project, theory);
  const current = t.experiments.find((item) => item.id === id);
  const choices = runChoices(t, id);
  check(current || choices.length || name, 'No experiment ' + id + ' in ' + theory.key + '.');
  const selected = name ?? (choices.length === 1 ? choices[0] : null);
  const run = selected && (selectRun(t.runs, selected) ?? (name && selectRun(history(theory), name)));
  const answer = run?.answers?.find((a) => a.id === id);
  check(!selected || answer, 'No answer for ' + id + ' in run ' + selected + '.');
  const status = !current ? 'historical' : choices.length > 1 && choices.includes(selected) ? 'parallel' :
    selected === current.run ? 'selected' : selected === current.previous ? 'previous' : 'historical';
  if (!answer && (path || step)) check(false, choices.length > 1 ?
    'Choose a run with --run before selecting a path or step.' : 'No saved answer for ' + id + '.');
  const historyView = answer && selectHistory(answer, path, step);
  if (path) check(historyView.path, 'No path ' + path + ' in the saved answer for ' + id + '.');
  const keep = t.contrasts.find((c) => c.run === selected)?.because;
  const result = answer && { run: run.id, digest: run.digest, at: run.at, status, ...(keep && { keep }), answer,
    ...changesToday(project, theory, current, answer), ...historyView };
  const citations = t.findings.filter((f) => f.pins.some((p) =>
    p.available && p.id === id && p.run === selected && p.digest === result?.digest))
    .map(({ id, conclusion, state }) => ({ id, conclusion, state }));
  const links = t.links.filter((l) => l.pins.some((p) => p.id === id))
    .map(({ check, root, state, because, limits, pins }) => ({
      check, root, state, because, limits, experiments: pins.map((pin) => pin.id),
    }));
  const controls = t.experiments.filter((e) => e.control?.for === id || e.id === current?.control?.for)
    .map(({ id, state, outcome, control }) => ({ id, state, ...(outcome && { outcome }), ...(control && { control }) }));
  return { theory: t.key, title: t.title, experiment: id, current: current ?? null, choices, result: result ?? null,
    citations, links, controls, review: t.review.filter((w) => ['experiment', 'review'].includes(w.kind) && w.id === id) };
}

// This projection is shared by any reader with a project map. Model IDs,
// target names and theories can all repeat. Only a qualified model
// reference (and, for a refinement, the named specification) connects them.
export function readModel(map, key, id) {
  const owner = map.theories.find((t) => t.key === key);
  const issue = map.issues.find((v) => v.theory === key && v.kind === 'theory');
  check(owner, issue?.reasons.join(' ') || 'No theory ' + key + ' in this reading.');
  const model = owner.models.find((m) => m.id === id);
  check(model, 'No model ' + id + ' in ' + key + '.');
  const experiments = owner.experiments.filter((q) => q.from === model.ref);
  const names = new Set(experiments.map((q) => q.id));
  // Include local terms and the meanings an imported model brings with
  // it. Identical IDs can refer to different claims across two theories.
  const subjects = map.subjects.flatMap(({ id, meanings }) => meanings.flatMap((s) => {
    const used = s.theory === key ? s.experiments : s.consumers.find((c) => c.theory === key)?.experiments ?? [];
    const relevant = used.filter((name) => names.has(name));
    if (!relevant.length && !(s.theory === key && model.uses?.includes(id))) return [];
    return [{ id, theory: s.theory, meaning: s.meaning, experiments: relevant }];
  }));
  const importedBy = [], incoming = [];
  for (const t of map.theories) {
    for (const m of t.models) if (m.imports.includes(model.ref)) importedBy.push(m.ref);
    for (const q of t.experiments) {
      if (q.refinement?.against === model.ref) incoming.push({ theory: t.key, ...q });
    }
  }
  // Report the declared scope and the observed program separately.
  // A test of a model need not have reached every interaction it describes.
  const ids = new Set(model.about ?? owner.about);
  const participants = map.system.participants.filter((p) => ids.has(p.id));
  const interactions = map.system.interactions.filter((e) => ids.has(e.id));
  const review = owner.review.filter((item) => item.kind === 'model' ||
    (['experiment', 'review'].includes(item.kind) && names.has(item.id)));
  const findings = owner.findings.filter((f) => f.evidence.some((p) => names.has(p.id)));
  const links = owner.links.filter((l) => l.experiments.some((name) => names.has(name)));
  const gaps = owner.gaps.filter((g) => {
    if (g.kind === 'boundary') return names.has(g.id);
    if (g.kind === 'check') return links.some((l) => l.id === g.link);
    return g.id === id;
  });
  return {
    ...(map.selection && { selection: map.selection }), issues: map.issues,
    theory: key, title: owner.title, model, participants, interactions, subjects,
    importedBy, incoming, experiments, findings, links, gaps, review,
  };
}
