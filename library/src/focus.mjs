// A focused reading keeps the current interpretation separate from
// the exact record selected. A citation never follows a moving default.
import { assumed } from './accounts/assumed.mjs';
import { checked } from './checks/definitions.mjs';
import { checkInterpretation } from './checks/evidence.mjs';
import { judges } from './gaps.mjs';
import { requireThat as check } from './project.mjs';
import { comparison, prepare } from './inputs.mjs';
import { changesSince, foundBy, history, pinnedAnswer, reading, runChoices, sourceChanges, wordChanges } from './reading.mjs';
import { selectHistory } from './compare.mjs';
import { selectRun } from './record/runs.mjs';
import { runStatus } from './wording.mjs';

// An answer can be read by name long after the reading stopped using it.
// Say with it what today's rules can no longer vouch for.
function doubt(answer) {
  const problem = checkInterpretation(answer);
  return problem && { problem };
}

// A conclusion is what people read and pass on. Give each result what a
// reader needs to doubt it: the exact property, how far the search went,
// what was taken for granted and what nobody has tried to break.
export function focusFinding(t, name) {
  const f = t.findings.find((item) => item.id === name);
  check(f, 'No finding ' + name + ' in ' + t.key + '.');
  const evidence = f.pins.map((pin) => {
    const answer = pinnedAnswer(t.runs, pin);
    if (!answer) return { ...pin, available: false };
    const { statement, operation, program, model, target, scope, limits, control } = answer.input.experiment;
    const { represents } = answer.input.models[0];
    const assumptions = assumed(answer.input);
    // A gap describes the answer in use today. Another answer to the same
    // experiment may have checked something else.
    const inUse = t.experiments.some((q) => q.id === pin.id && q.run === pin.run);
    const gaps = inUse ? t.gaps.filter((g) => ['fault', 'control'].includes(g.kind) && g.id === pin.id) : [];
    return { ...pin, statement, operation, model, target, scope, limits,
      expected: answer.expected, asExpected: answer.asExpected, ...(answer.required && { required: answer.required }), ...foundBy(answer),
      ...doubt(answer), ...(answer.properties && { checked: checked(answer) }), ...(gaps.length && { gaps }),
      ...(assumptions.length && { assumptions }), ...(answer.fairness?.length && { fairness: answer.fairness }),
      ...(answer.restrictions?.length && { restrictions: answer.restrictions }),
      ...(control && { control }), ...(program && { program }), ...(represents && { represents }) };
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
  const words = wordChanges(answer.input, input);
  return { changes: changesSince(answer, at(answer.basis), input.experiment), sourceChanges: sourceChanges(answer.input, input),
    ...(words.length && { wordChanges: words }) };
}

// A fault shows that a property can fail, but only if this experiment
// checks that same property. Report the pair, whatever the author hoped.
// The reading knows about the answer in use. An earlier one can have
// checked something else.
function controlsOf(t, current, id, answer, latest, sources) {
  const inUse = !answer || answer === t.runs.find((r) => r.id === current?.run)?.answers.find((a) => a.id === id);
  function unrelated(fault) {
    if (fault.control.kind !== 'fault') return false;
    if (inUse || (latest && fault.id === id)) return t.gaps.some((g) => g.kind === 'control' && g.id === fault.id);
    if (fault.id === id) return false;
    const models = sources(fault.id);
    return !!answer.properties && !!models && !judges(answer, models, fault.control.name);
  }
  return t.experiments.filter((e) => e.control?.for === id || e.id === current?.control?.for).map((e) => {
    const { id, state, outcome, control, refutes, reaches, steps, run } = e;
    return { id, state, ...(outcome && { outcome }), ...(control && { control }), ...(refutes && { refutes }), ...(reaches && { reaches }),
      ...(run && { run }), ...(steps && { steps }), ...(unrelated(control ? e : current) && { unrelated: true }) };
  });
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
  // Until somebody chooses between two runs no answer has a status, and what
  // is open today concerns both.
  const status = answer && runStatus(selected, current, choices);
  if (!answer && (path || step)) check(false, choices.length > 1 ?
    'Choose a run with --run before selecting a path or step.' : 'No saved answer for ' + id + '.');
  const historyView = answer && selectHistory(answer, path, step);
  if (path) check(historyView.path, 'No path ' + path + ' in the saved answer for ' + id + '.');
  const keep = t.contrasts.find((c) => c.run === selected)?.because;
  const assumptions = answer && assumed(answer.input);
  const result = answer && { run: run.id, digest: run.digest, at: run.at, status, ...(keep && { keep }), answer,
    ...foundBy(answer), ...doubt(answer), ...(answer.properties && { checked: checked(answer) }), ...(assumptions.length && { assumptions }),
    ...changesToday(project, theory, current, answer), ...historyView };
  const citations = t.findings.filter((f) => f.pins.some((p) =>
    p.available && p.id === id && p.run === selected && p.digest === result?.digest))
    .map(({ id, conclusion, state }) => ({ id, conclusion, state }));
  const links = t.links.filter((l) => l.pins.some((p) => p.id === id))
    .map(({ check, root, state, because, limits, pins }) => ({
      check, root, state, because, limits, experiments: pins.map((pin) => pin.id),
    }));
  const latest = status !== 'historical';
  const controls = controlsOf(t, current, id, answer, latest, (name) => {
    // A damaged source has its own place in the review.
    try { return prepare(project, theory, name).models; } catch { return undefined; }
  });
  return { theory: t.key, title: t.title, experiment: id, current: current ?? null, choices, result: result ?? null, citations, links, controls,
    // A model can have the same name. Its gaps belong to its own reading.
    gaps: latest ? t.gaps.filter((g) => g.id === id && ['fault', 'control', 'boundary'].includes(g.kind)) : [],
    review: t.review.filter((w) => ['experiment', 'review'].includes(w.kind) && w.id === id) };
}

// This projection is shared by any reader with a project map. Model IDs,
// target names and theories can all repeat. Only a qualified model
// reference (and, for a refinement, the named specification) connects them.
export function readModel(map, key, id) {
  const owner = map.theories.find((t) => t.key === key);
  const issue = map.issues.find((v) => v.theory === key && v.kind === 'theory');
  check(owner, issue?.reasons.join(' ') || 'No theory ' + key + ' in this reading.');
  const found = owner.models.find((m) => m.id === id);
  check(found, 'No model ' + id + ' in ' + key + '.');
  // What is built into a model holds for everyone who relies on it, so it is
  // read with the model and not only with an experiment.
  const { assumptions = [], incomplete, ...model } = found;
  const experiments = owner.experiments.filter((q) => q.from === model.ref);
  const names = new Set(experiments.map((q) => q.id));
  // Include local terms and the meanings an imported model brings with
  // it. Identical IDs can mean different things in two theories.
  const subjects = map.subjects.flatMap(({ id, meanings }) => meanings.flatMap((s) => {
    const used = s.theory === key ? s.experiments : s.consumers.find((c) => c.theory === key)?.experiments ?? [];
    const relevant = used.filter((name) => names.has(name));
    const declared = [...(model.uses ?? []), ...(model.assumes ?? []).map((name) => 'assumption:' + name)];
    if (!relevant.length && !(s.theory === key && declared.includes(id))) return [];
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
  // A model needs every source behind it, whichever theory owns that one.
  const models = new Map(map.theories.flatMap((t) => t.models.map((m) => [m.ref, m]))), sources = new Set([model.ref]);
  for (const ref of sources) for (const next of models.get(ref)?.imports ?? []) sources.add(next);
  const review = map.theories.flatMap((t) => t.review.filter((item) => item.kind === 'model' ? sources.has(t.key + '#' + item.id) :
    t === owner && ['experiment', 'review'].includes(item.kind) && names.has(item.id)));
  const findings = owner.findings.filter((f) => f.evidence.some((p) => names.has(p.id)));
  const links = owner.links.filter((l) => l.experiments.some((name) => names.has(name)));
  const gaps = owner.gaps.filter((g) => {
    if (['fault', 'control', 'boundary'].includes(g.kind)) return names.has(g.id);
    // Two theories can give one name to different assumptions.
    if (g.kind === 'assumption') return assumptions.some((a) => 'assumption:' + a.name === g.id && a.theory === g.owner) ||
      subjects.some((s) => s.id === g.id && s.theory === (g.owner ?? key));
    if (g.kind === 'check') return links.some((l) => l.id === g.link);
    return g.id === id && ['conformance', 'refinement'].includes(g.kind);
  });
  return {
    ...(map.selection && { selection: map.selection }), issues: map.issues,
    theory: key, title: owner.title, model, participants, interactions, assumptions, ...(incomplete && { incomplete }), subjects,
    importedBy, incoming, experiments, findings, links, gaps, review,
  };
}
