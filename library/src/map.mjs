// A small project reading. Nothing here decides that two models are
// equivalent. Every connection has an owner and an address in its source.
import { navigation } from './view.mjs';
import { applicationPath } from './project.mjs';
import { evidenceOf, pinnedAnswer } from './reading.mjs';
import { dependencies } from './dependencies.mjs';
import { roleOf, section } from './layout.mjs';
import { sortedBy } from './record/json.mjs';

const qualified = (key, ref) => ref.includes('#') ? ref : key + '#' + ref;

function experiment(t, q) {
  const { id, statement, operation, model, target, definition, state, scope, limits, run, outcome, control } = q;
  const row = {
    id, statement, operation, model, target, definition, state, scope, limits,
    ...(q.account && { account: q.account, ...(q.assumptions && { assumptions: q.assumptions }) }), ...(q.represents && { represents: q.represents }), ...(q.about && { about: q.about }),
    group: section(operation), from: qualified(t.key, model),
    ...(run && { run, outcome }), ...(q.recordedAt && { recordedAt: q.recordedAt }), ...(control && { control }),
  };
  const bindings = (q.subjects ?? []).filter((s) => s.refersTo && s.theory === t.key)
    .flatMap((s) => s.bindings.map((b) => ({ ...b, subject: s.id, refersTo: s.refersTo })));
  if (bindings.length) row.bindings = bindings;
  if (q.refinement) {
    const { against, ...mapping } = q.refinement;
    row.refinement = { ...mapping, against: qualified(t.key, against) };
    if (q.boundary) row.boundary = q.boundary;
  }
  if (q.observes) {
    row.observation = {
      ...(q.program && { program: q.program }),
      ...(q.recorder && { recorder: q.recorder }),
      ...(q.peakCandidates !== undefined && { peakCandidates: q.peakCandidates }),
      fields: q.observes, files: q.basis?.meaning.watched.map((w) => w.path) ?? [],
      path: q.observationFile ?? q.driverFile ?? (q.trace ? t.key + '/' + q.trace :
        applicationPath(t.area, q.driver)),
    };
  }
  return row;
}

// Use the operation and program at the time of the finding. An edit
// can replace a recording check with a drive under the same ID.
function cited(t, pin) {
  const row = evidenceOf(pin);
  const input = pin.available && pinnedAnswer(t.runs, pin)?.input;
  if (!input) return row;
  const { operation, program } = input.experiment;
  const part = program && input.structure?.find((p) => p.id === program);
  return { ...row, operation, ...(program && { program: part?.name ?? program }) };
}

export function outline(t) {
  const concernsComponent = t.account || t.experiments.some((q) => q.account);
  const { key, area, name, title, context, review } = t;
  return {
    key, area, name, title, ...(t.topic && { topic: t.topic }), ...(context && { context }), review, gaps: t.gaps,
    ...(t.account && { account: t.account }), ...(t.about && { about: t.about }), transitions: t.transitions,
    models: t.models.map(({ id, file, meaning, imports, about, represents, variants, uses }) => ({
      ...(about && { about }), ...(represents && { represents }), ...(variants && { variants }), ...(uses && { uses }),
      id, ref: qualified(key, id), file, meaning, role: roleOf(file),
      imports: (imports ?? []).map((ref) => qualified(key, ref)),
    })),
    experiments: t.experiments.map((q) => experiment(t, q)),
    findings: t.findings.map(({ id, conclusion, reopen, state, pins, from, supports, challenges }) => ({
      id, conclusion, reopen, state, ...(supports && { supports }), ...(challenges && { challenges }), ...(from && { from }),
      evidence: pins.map((pin) => concernsComponent || supports || challenges ? cited(t, pin) : evidenceOf(pin)),
    })),
    subjects: t.subjects.map(({ id, meaning }) => ({ id, meaning })),
    links: t.links.map(({ id, root, check, claim, current, because, limits, state, pins }) => ({
      id, root, check, claim: current?.check.claim ?? claim,
      ...(!current ? { unavailable: true } : current.check.claim !== claim ? { savedClaim: claim } : {}),
      because, limits, state, experiments: pins.map((p) => p.id),
    })),
    answers: t.runs.reduce((sum, run) => sum + run.answers.length, 0),
  };
}

export function scopeOf(project, theory) {
  if (!project.area && !theory) return {};
  return { selection: { ...(project.area && { area: project.area }), ...(theory && { theory }),
    notice: 'This selection omits other consumers and issues. Use forma map without a theory or --area for the whole project.' } };
}

export function projectMap(project, { theories, issues }, theory, index) {
  const { files, unresolved, subjects, system } = index ?? dependencies(project, theories, !!theory);
  // Keep the list navigable without shipping source bindings a second time.
  const terms = subjects.map(({ id, meanings }) => ({ id, meanings: meanings.map(
    ({ theory, meaning, refersTo, experiments, consumers }) =>
      ({ theory, meaning, ...(refersTo && { refersTo }), experiments, consumers })) }));
  const checks = new Map();
  for (const t of theories) {
    for (const { id, root, check } of t.links) {
      if (!checks.has(id)) checks.set(id, { id, root, check, theories: [] });
      checks.get(id).theories.push(t.key);
    }
  }
  const map = { ...scopeOf(project, theory), theories: theories.map(outline), system, issues, files, unresolved, subjects: terms,
    checks: sortedBy(checks.values(), (c) => c.root + '\0' + c.check) };
  return { ...map, view: index?.view ?? navigation(project.view, map) };
}
