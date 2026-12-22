import { assumptionLines, checkOrigin, collection, conditions, connections, dependencies, indent, reportedOutcome, results, takenLines } from './summary.mjs';
import { accountLines, judgements, participation } from './accounts.mjs';
import { interpretation } from './meaning.mjs';
import { directoryLines } from './directory.mjs';
import { guideText } from './guides.mjs';
import { failedSteps, historyLines, reportContext, reported, requestLines, step } from './history.mjs';
import { modelText } from '../../../library/src/checks/json.mjs';
import { assumed, examinedBy } from '../../../library/src/accounts/assumed.mjs';
import { theoryLabel } from '../../../library/src/browse.mjs';
import { checked } from '../../../library/src/checks/definitions.mjs';
import { accountChanged, behind, candidates, contrary, cutBy, cuts, fair, found, instead, misses, narrowed, part, partial, prediction, readAt, reached, restriction, settling, shifted, surprise, tally, unsearched, wordless } from '../../../library/src/wording.mjs';
import { paths } from '../../../library/src/compare.mjs';
import { placeOf, reliedOnRecords, rootFlag } from '../../../library/src/intent.mjs';
import { commandAt, shellArgument, theoryArgument } from '../../../library/src/project.mjs';
import { foundBy } from '../../../library/src/reading.mjs';

const count = (n, word, plural = word + 's') => n + ' ' + (n === 1 ? word : plural);
// Under each reason come the sentences behind it, as they were then and as
// they stand. Nobody can judge a change from the name of what changed.
function reasonLines({ reasons, wordChanges = [], settled }, then = 'as run') {
  const both = (w) => w.before === undefined && w.after === undefined ? ['      ' + part(w.field) + ' changed'] :
    [[then, w.before], ['now', w.after]].map(([when, text]) => '      ' + part(w.field) + ' ' + when + ' · ' + indent(text ?? 'none', '        '));
  return [...reasons.flatMap((reason) => ['    ' + indent(reason, '        '), ...behind(reason, wordChanges).flatMap(both)]),
    ...(settled ? ['    ' + indent(settling(settled))] : [])];
}
const issues = (items = []) => items.flatMap((w) => [
  `${theoryLabel(w.theory)}  ${w.kind} ${w.root ? collection(w.root) : ''}${w.id}  [${w.state}]`,
  ...reasonLines(w, readAt[w.kind]), '    ' + w.action,
  ...(w.command ? ['    ' + w.command] : []),
]);
// An input nobody could follow may hold the connection a reader looks for.
const incomplete = (unresolved = []) => unresolved.map((u) => `  Incomplete · ${theoryLabel(u.theory)} · ${u.experiment} · ${u.reason}`);
// A settled reference survives even when the run is gone. A read command
// here could be broken or open another record in a different checkout.
const compared = (note) => (note.compared ?? []).map(({ id, run, digest, outcome }) =>
  '    Recorded comparison · ' + id + ' @ ' + run + ' · ' + outcome + ' · ' + digest.slice(0, 12));
const fieldReview = ({ fieldReview: r }) => r ?
  ['  Observed fields reviewed in ' + r.run + ' · ' + indent(r.because), ...compared(r)] : [];
function contrastLines(contrasts, read) {
  return contrasts.flatMap(({ run, because, experiments }) => [
    '', 'Contrast · ' + run + ' · ' + indent(because),
    '  ' + read + (experiments?.length ? ' ' + experiments[0] : '') + ' --run ' + run,
    ...(experiments?.length > 1 ? ['  Also in this run · ' + experiments.slice(1).join(', ')] : []),
  ]);
}
function removalCount(runs) {
  const files = runs.reduce((n, run) => n + 1 + Number(!!run.noteDigest) + (run.reviews?.length ?? 0), 0);
  return count(runs.length, 'run') + (files === runs.length ? '' : ' · ' + count(files, 'file') + ' in total');
}
function note({ confirmation, state }) {
  if (!confirmation) return [];
  const label = state && state !== 'current' ? 'Previously confirmed' : 'Confirmed';
  const { by, because } = confirmation;
  return [`  ${label}${by ? ' by ' + by : ''} · ${indent(because)}`, ...compared(confirmation)];
}
const sources = (f, selector) => (f.from ?? []).flatMap((v) => [
  `  From · ${selector(v.theory)}#${v.id} [${v.state}] · ${indent(v.conclusion)}`,
  ...(v.currentConclusion && v.currentConclusion !== v.conclusion ? ['  Now · ' + indent(v.currentConclusion)] : []),
]);
// Several results share one line here. Keep what cut a search short beside
// the outcome it belongs to.
const brief = ({ outcome, restrictions }) => outcome + (cutBy(restrictions) ? ' (' + cutBy(restrictions) + ')' : '');
const cited = (p) => p.id + ' @ ' + p.run + ' · ' + (p.available ? brief(p) : 'missing or changed');
const saved = (v) => v.id + ' · ' + v.at + ' · ' + v.results.map((a) => a.id + ' ' + brief(a)).join(' · ');
const peak = (n) => n === undefined ? [] : [candidates(n)];
const surprised = (q) => [...(q?.expectedBefore ?? []).map(surprise), ...(q?.disagreements ?? []).map(contrary), ...(q?.moved ? [shifted(q.moved)] : [])];
// An outcome that was not expected names the property behind it and the one
// that was meant. The two words can be the same.
const verdict = (q, word) => q.asExpected === false ? (q.violation ? reportedOutcome(q) : found(q)) + ' · ' + instead(q) : reportedOutcome(q, word);
const examines = (entries = [], way = (e) => e.ref) => entries.map((e) => 'Examines · ' + (e.title ? e.title + ' · ' + way(e) : e.ref + ' · ' + wordless));
const boundary = (q) => q.boundary ? '\n    Check the boundary · ' + q.boundary.message + ' ' + q.boundary.path : '';
const coverageLines = (q) => [
  ...(q.represents ? ['Model · ' + q.represents] : []),
  ...(q.program ? [(q.operation === 'trace' ? 'Recording from ' : 'Program · ') + q.program] : []),
  ...peak(q.peakCandidates),
  ...(q.recordedAt ? ['Recorded at · ' + q.recordedAt] : []),
  ...(q.recorder ? ['Recorder · ' + q.recorder.entry + (q.recorder.args ?? []).map((s) => ' ' + shellArgument(s)).join('')] : []),
  ...(q.fairness ?? []).map(fair),
  ...(q.observes ? ['Observes · ' + q.observes.join(', ')] : []),
].map((s) => '    ' + s);
const coverage = (q) => coverageLines(q).map((s) => '\n' + s).join('');
const role = (q) => q.control ? '  ' + q.control.kind + ' for ' + q.control.for + ' · ' + q.control.name : '';
const fact = (q) => `${q.id}  ${q.operation} ${q.target}  [${q.state}]` + role(q) +
  (q.run ? `  ${verdict(q, found(q))} · run ${q.run}` : q.previous ? `  last run ${q.previous}` : '') + coverage(q) + boundary(q);
const handover = (exact) => (q) => [fact(q), ...exact(q), ...(q.confirmation?.compared ? note(q) : []), ...fieldReview(q),
  ...(q.mapping ? ['  ' + q.mapping, '  Preserves · ' + indent(q.refinement.preserves), '  Hides · ' + indent(q.refinement.hides)] : []),
  '  ' + prediction(q) + ' · ' + indent(q.statement), ...examines(q.examined).map((s) => '  ' + s), ...surprised(q).map((s) => '  ' + s)];
// What the calls never reached. A match says nothing about it. Spock covers
// an action once a reply to it has agreed. One that was called and answered
// otherwise says the most of all, so it is not among them.
function unreached({ config, native, episodes }) {
  if (!config) return [];
  const called = new Set(episodes.flat().map(({ request }) => request.action));
  return [['Actions', native.missing_actions.filter((name) => !called.has(name))], ['Fields', native.missing_fields]].flatMap(([what, names]) =>
    names.length ? [what + ' outside coverage · ' + names.join(', ')] : []);
}
function launch({ runtime, entry, args }) {
  return 'Driver settings · ' + runtime + ' · ' + entry + ' · arguments ' + JSON.stringify(args);
}

// The exact properties of several results, one after another. Half a
// property misleads more than its name does, so quote a short list whole,
// once, and leave a longer one to the reading of the experiment.
function quoting() {
  const lists = new Map(), quoted = new Set();
  return ({ id, checked: rows = [], restrictions = [] }) => {
    const limits = rows.filter((d) => d.restricts), stated = rows.filter((d) => !d.restricts);
    const short = rows.reduce((n, d) => n + (d.text?.split('\n').length ?? 0), 0) <= 12;
    const quote = (d) => {
      if (!short || !d?.text || quoted.has(d.text)) return [];
      quoted.add(d.text);
      return d.text.split('\n').map((line) => '      ' + line);
    };
    const key = JSON.stringify(stated.map((d) => [d.name, d.kinds, d.undecided, d.text]));
    const kind = (d) => '    ' + (d.undecided ? 'Not decided' : 'Checked') + ' · ' + d.kinds.join(' and ') + ' · ';
    const named = !stated.length ? [] : lists.has(key) && !stated.some((d) => d.undecided) ? ['    Checked · the same properties as ' + lists.get(key)] :
      short ? stated.flatMap((d) => [kind(d) + d.name, ...quote(d)]) :
      [...Map.groupBy(stated, kind)].map(([label, group]) => label + group.map((d) => d.name).join(', '));
    if (!lists.has(key)) lists.set(key, id);
    return [...named, ...cuts(restrictions).flatMap((r) => ['    ' + restriction(r), ...quote(limits.find((d) => d.name === r.name))])];
  };
}

function run(r, repeats = r.answers) {
  const exact = quoting();
  return [r.trial ? 'Trial · no run saved' : `Run ${r.id} · ${theoryLabel(r.theory)} · ${r.at}`,
    ...(r.keep ? ['Contrast · ' + indent(r.keep)] : []),
    ...r.answers.flatMap((a, i) => {
      const q = a.input.experiment, { saved = [], moved, changedSince } = repeats[i];
      const histories = paths(a);
      if (a.failureEpisode) histories.unshift(...histories.splice(a.failureEpisode - 1, 1));
      return ['', a.id + '  ' + verdict({ ...a, ...foundBy(a) }),
        prediction(q) + ' · ' + indent(q.statement), ...examines(examinedBy(a.input)).map((s) => '    ' + s), ...(q.control ? ['    ' + (q.control.kind === 'fault' ? 'Fault' : 'Witness') + ' for · ' + q.control.for] : []),
        ...coverageLines({ fairness: a.fairness, represents: a.input.models[0].represents, program: q.program, operation: q.operation, observes: q.observes, recorder: q.recorder, peakCandidates: q.trace ? a.native.most : undefined }),
        ...exact({ id: a.id, checked: a.properties && checked(a), restrictions: a.restrictions }),
        ...(a.config ? [launch(a.config), 'Driver SHA-256 · ' + a.input.driver.hash] : []), a.detail, ...failedSteps(a.native), ...unreached(a), ...histories.slice(0, 4).flatMap((path) => [
          '  ' + path.label, ...path.steps.slice(0, 12).map((s, i) => `    ${i + 1}  ${step(s)}`),
          ...(path.steps.length > 12 ? [`    … ${path.steps.length - 12} more steps in --json`] : []),
        ]), ...(histories.length > 4 ? [`    … ${histories.length - 4} more histories in --json`] : []),
        ...(a.native.detail ? [...reportContext(a), ...reported(a.native.detail)] : []),
        ...saved.map((s) => (s.same ? '  Same result as run ' : '  Differs from run ') + s.run), ...(moved ? ['  ' + shifted(moved)] : []),
        ...(changedSince ? ['  Changed since run ' + changedSince.run + ' · ' + changedSince.files.join(', '),
          '  This check reads the saved recording, so it cannot see that change. ' + (q.recorder ? 'Compare a fresh one with forma observe.' : 'Collect a new one.')] : [])];
    }),
    // The conditions belong to every answer above. Print each one once.
    ...conditions(r.answers.map((a) => ({ id: a.id, scope: a.input.experiment.scope, limits: a.input.experiment.limits, assumptions: assumed(a.input) })),
      r.theory, r.answers.length > 1 ? 'All answers here' : 'Under these conditions'),
    ...(r.unread ? ['', 'No saved run was compared. ' + r.unread] : []), ...first(r.answers, repeats)];
}

// A long output ends far from the one line that matters. Name it once more.
function first(answers, repeats) {
  const rows = answers.flatMap(({ id, asExpected }, i) => {
    const { saved = [], moved } = repeats[i];
    const why = [!asExpected && 'unexpected', saved.some((s) => !s.same) && 'differs from a saved run', moved && 'the failure moved'].filter(Boolean);
    return why.length ? ['  ' + id + ' · ' + why.join(' · ')] : [];
  });
  return rows.length ? ['', 'Look first at', ...rows] : [];
}

function findingLines({ theory, title, finding: f, evidence }, cli, selector) {
  const open = (p) => cli + ' read ' + selector(theory) + ' ' + p.id + ' --run ' + p.run;
  const reviewOf = (p) => p.review ?? p.fieldReview;
  const current = new Set(evidence.map((p) => reviewOf(p)?.digest));
  const previous = (f.confirmation?.pins ?? []).filter((p) => reviewOf(p) && !current.has(reviewOf(p).digest));
  // Print a shared explanation once. Leave comparisons with their
  // own citations. Matching words alone cannot join two reviews.
  const groups = Map.groupBy(evidence.filter((p) => p.review && p.available), ({ review: r }) =>
    JSON.stringify([r.by, r.at?.slice(0, 10), r.changes, r.because]));
  const shared = [...groups.values()].filter((group) => group.length > 1);
  const grouped = new Set(shared.flat());
  const reviewText = (r) => ['    Reviewed interpretation · ' + indent(r.because),
    '    Reviewed' + (r.by ? ' by ' + r.by : '') + (r.at ? ' · ' + r.at.slice(0, 10) + ' UTC' : '') +
      (r.changes?.length ? ' · ' + r.changes.join(' · ') : '')];
  const judgement = (p) => p.review ?
    [...(grouped.has(p) ? [] : reviewText(p.review)), ...compared(p.review)] : fieldReview(p);
  const exact = quoting();
  return [title, f.id + ' [' + f.state + '] · ' + indent(f.conclusion),
    indent(f.because), ...judgements(f, cli), ...sources(f, selector), ...note(f), 'Reopen · ' + indent(f.reopen),
    ...f.reasons.map((s) => '  ' + s),
    ...(f.disagreements ?? []).map((p) => '  Inspect the disagreement · ' + open(p)),
    ...previous.flatMap((p) => ['', 'Earlier judgement · ' + p.id + ' @ ' + p.run, ...judgement(p)]),
    '', 'Cited results',
    ...evidence.flatMap((p) => !p.available ? ['  ' + cited(p), ...judgement(p)] : [
      '  ' + p.id + ' @ ' + p.run + ' · ' + verdict(p, found(p)) + ' · ' + p.operation + (p.program ? ' of ' + p.program : ''),
      '    ' + prediction(p) + ' · ' + indent(p.statement), ...exact(p), ...(p.fairness ?? []).map((v) => '    ' + fair(v)),
      ...[...(p.problem ? [p.problem] : []), ...(p.gaps ?? []).map((g) => g.message)].map((s) => '    Left open · ' + s), ...judgement(p), '    ' + open(p),
    ]),
    ...shared.flatMap((group) => ['', 'Same review note · ' + group.map((p) => p.id).join(', '),
      ...reviewText(group[0].review)]),
    // The conclusion holds only as far as the results beneath it.
    ...conditions(evidence.filter((p) => p.available), theory, 'All cited results', ' as run'),
  ];
}

function changedLine(edit, run, suffix = '') {
  return ['', `First source change · ${edit.path} · line ${edit.line}${suffix}`,
    `  Run ${run}${edit.path === edit.previousPath ? '' : ' · ' + edit.previousPath}  ${JSON.stringify(edit.before)}`,
    '  Current  ' + JSON.stringify(edit.after)];
}

const modelTarget = (q) => 'model ' + q.model + ' · target ' + q.target;

const excerpt = (text) => {
  const rows = text.split('\n'), left = rows.length - 12;
  return left > 0 ? [...rows.slice(0, 12), '… ' + count(left, 'more line')] : rows;
};

const stated = (t) => t.id.startsWith('property:');

// What the engine tested, in its own words, under the author's. A reader
// who sees only the statement has no way to notice that they differ.
function checkedLines({ checked, answer }) {
  if (!checked) return [];
  const rows = checked.filter((d) => !d.restricts), limits = new Map(checked.filter((d) => d.restricts).map((d) => [d.name, d]));
  const place = (d) => d.path ? ' · ' + d.path + ':' + d.line : '';
  const body = (d) => d?.text ? excerpt(d.text).map((s) => '      ' + s) : [];
  const titles = new Map((answer.input.account ?? []).map((r) => [r.ref, r.title]));
  // Put the author's sentence over the lines a binding ties it to.
  const listed = (heading, some) => some.length ? [heading, ...some.flatMap((d) => ['  ' + d.kinds.join(' and ') + ' · ' + d.name + place(d),
    ...(d.terms ?? []).flatMap((t) => ['    ' + t.id + (stated(t) ? ' · ' + indent(t.meaning, '        ') : ''),
      ...(stated(t) && t.refersTo ? ['      Stands for · ' + (titles.get(t.refersTo) ?? 'no longer in use') + ' · ' + t.refersTo] : [])]), ...body(d)])] : [];
  return [...listed('Checked', rows.filter((d) => !d.undecided)), ...listed('Not decided', rows.filter((d) => d.undecided)),
  ...(answer.fairness ?? []).map((f) => '  ' + fair(f)),
  ...cuts(answer.restrictions).flatMap((r) => ['  ' + restriction(r) + place(limits.get(r.name) ?? {}), ...body(limits.get(r.name))]),
  ...(answer.constants?.length ? ['  With · ' + answer.constants.map((c) => c.name + ' = ' + (c.value ?? 'unset')).join(' · ')] : [])];
}

function controlLines(controls) {
  return controls.map((c) => {
    const { id, state, control, unrelated } = c, suffix = state === 'current' ? '' : ' [' + state + ']';
    if (!control) return 'Control for · ' + id + suffix + (unrelated ? ' · It does not check the property this fault is meant to break.' : '');
    return (control.kind === 'fault' ? 'Fault' : 'Witness') + ' · ' + id + ' · ' + reached(c) + suffix +
      (unrelated ? ' · ' + misses(control.name) : '');
  });
}

function experimentLines({ theory, title, experiment, current, result, choices, citations, links, controls, review, gaps = [] }, cli, selector) {
  const read = cli + ' read ' + selector(theory);
  const answer = result?.answer;
  const saved = answer && answer.input.experiment;
  const q = saved ?? current;
  const first = [title, experiment + (current ? ' [' + current.state + ']' : ' · removed from the current definition')];
  if (answer && current?.run && current.run !== result.run && choices.length === 1) {
    first.push('Selected today · ' + current.run + ' · ' + current.outcome, '  ' + read + ' ' + experiment);
  }
  if (!answer && choices.length > 1) first.push('Parallel runs. Choose a result.',
    ...choices.map((name) => '  ' + read + ' ' + experiment + ' --run ' + name));
  if (q) {
    const represents = answer?.input.models[0].represents ?? (!answer && current?.represents);
    const label = prediction(q) + (answer && result.status !== 'selected' ? ' in ' + result.run : '');
    if (current?.state === 'current' && result?.status === 'selected' && answer.asExpected) {
      if (answer.outcome === 'diverges') first.push('The evidence is current. The experiment expected a disagreement. Ask whether this one still refutes the statement.');
      if (answer.outcome === 'counterexample') first.push('The evidence is current. The experiment expected a counterexample.');
    }
    first.push(label + ' · ' + indent(q.statement), ...examines(answer ? examinedBy(answer.input) : current.examined, (e) => cli + ' ' + e.kind + ' ' + e.ref),
      q.operation + ' · ' + modelTarget(q) + (represents ? ' (' + represents + ')' : '') +
        (q.program ? ' · ' + (q.operation === 'trace' ? 'recording of ' : 'driver for ') + q.program : ''));
    if (q.refinement) first.push('  Preserves · ' + indent(q.refinement.preserves), '  Hides · ' + indent(q.refinement.hides));
    if (q.control) first.push('  ' + q.control.kind + ' for ' + q.control.for + ' · ' + q.control.name);
  }
  if (answer) {
    const role = result.status === 'selected' ? '' : ' · ' + result.status;
    first.push('', 'Run ' + result.run + role + ' · ' + (answer.asExpected ? answer.outcome + ' · as expected' : verdict({ ...answer, ...foundBy(answer) })), answer.detail, ...failedSteps(answer.native),
    ...(result.problem ? ['Left open · ' + result.problem] : []),
    ...(answer.input.models[0].theory === theory ? [] : ['Recorded at · ' + answer.input.models[0].theory]),
    ...surprised(current), ...checkedLines(result), ...controlLines(controls));
    if (result.keep) first.push('Contrast · ' + indent(result.keep));
    if (answer.outcome === 'diverges' && answer.asExpected && (current?.state !== 'current' || result.status !== 'selected')) {
      first.push('The observation contradicts this prediction. The experiment expected a disagreement.');
    }
    first.push(...historyLines(result, read + ' ' + experiment + ' --run ' + result.run));
    if (answer.config) first.push(...unreached(answer), launch(answer.config), 'Driver SHA-256 · ' + answer.input.driver.hash);
    if (saved.trace) {
      first.push('Recorded file · ' + answer.input.trace.path, ...peak(answer.native.most));
      if (answer.missing?.length) first.push('Missing required fields · ' + answer.missing.join(', '));
      const unobserved = answer.native.coverage?.missing_fields;
      if (unobserved?.length) first.push('Unobserved model fields · ' + unobserved.join(', '),
        '  Values for these fields in result.answer.native.behavior (--json) come from the model.');
      if (saved.recorder) first.push('Declared recorder · ' + saved.recorder.entry + ' · arguments ' + JSON.stringify(saved.recorder.args ?? []));
      first.push('This experiment read the saved file. It did not run the program or establish how the recording was made.');
    }
    if ((saved.trace || answer.config) && answer.input.watched.length) {
      first.push('Watched at run · ' + count(answer.input.watched.length, 'file') + ' · paths and SHA-256 in result.answer.input.watched (--json)');
    }
  }
  if (result?.changes?.length) first.push('', 'Changed since this run', ...reasonLines({ reasons: result.changes, wordChanges: result.wordChanges }));
  for (const edit of result?.sourceChanges ?? []) first.push(...changedLine(edit, result.run));
  const shown = (result?.checked ?? []).flatMap((d) => d.terms ?? []).filter(stated);
  first.push(...interpretation(theory, current, saved, answer?.input, shown));
  if (current) first.push('Current declaration · ' + current.definition,
    ...(current.program && current.structure?.some((s) => s.id === current.program) ?
      ['Program today · ' + cli + ' system ' + current.program] : []), ...note(current), ...fieldReview(current),
    ...(current.boundary ? [boundary(current).trimStart()] : []));
  // The sentences stand above, beside the run they belong to.
  return [...first, ...issues(review.map(({ wordChanges, ...w }) => w)), ...(answer ? [] : controlLines(controls)),
    ...gaps.filter((g) => g.kind !== 'boundary').map((g) => 'Left open · ' + g.message),
    ...citations.flatMap((f) => ['', 'Cited by · ' + f.id + ' [' + f.state + '] · ' + indent(f.conclusion),
      '  ' + read + ' --finding ' + f.id]),
    ...links.flatMap((l) => ['', 'Intent Check · ' + collection(l.root) + l.check + ' [' + l.state + ']',
      '  Linked experiments · ' + l.experiments.join(', '),
      '  ' + (l.experiments.length > 1 ? 'Reason for the group' : 'Reason') + ' · ' + indent(l.because),
      '  Limit · ' + indent(l.limits)]),
  ];
}

function reading(t, cli, selector) {
  const read = cli + ' read ' + selector(t.key);
  const edits = new Map();
  for (const q of t.experiments) {
    for (const change of q.sourceChanges ?? []) {
      const key = q.previous + '#' + change.ref;
      if (!edits.has(key)) edits.set(key, { ...change, run: q.previous, experiments: [] });
      edits.get(key).experiments.push(q.id);
    }
  }
  return [theoryLabel(t.key), t.title, ...(t.about ? ['About · ' + t.about.join(', ')] : []), ...(t.context ? [indent(t.context)] : []),
    ...t.findings.flatMap((f) => ['', `${f.id}  [${f.state}]  ${indent(f.conclusion)}`, ...judgements(f, cli), ...sources(f, selector),
      '  Reopen · ' + indent(f.reopen), '  ' + f.pins.map(cited).join(' · '), '  ' + read + ' --finding ' + f.id]),
    ...results(t.experiments, read),
    ...conditions(t.experiments, t.key),
    ...contrastLines(t.contrasts, read),
    ...[...edits.values()].flatMap((e) => changedLine(e, e.run, ' · ' + e.experiments.join(', '))),
    ...connections(t.links.map((l) => ({ ...l, records: reliedOnRecords(l), experiments: l.pins.map((p) => p.id) }))),
    ...sections([['Left open', gapLines(t.gaps)]]),
    ...(t.experiments.length ? ['', 'An experiment is current when its answer is the one its author expected, and nothing it uses has changed since the run or somebody has confirmed it after a change. That answer can be a counterexample.',
      'For what each one checked, its controls and the exact result use ' + read + ' EXPERIMENT.'] : []),
    '', count(t.runs.length, 'retained run') + ' · ' + (t.review.length || 'nothing') + ' to review', ...issues(t.review)];
}

function delta(change, equal, left, right) {
  return change ? [`First difference at step ${change.step}` + (change.fields.length ? ' · ' + change.fields.join(', ') : ''),
    '  ' + left + ' · ' + step(change.left), '  ' + right + ' · ' + step(change.right)] : [equal];
}

const scope = (r) => r.selection ? [r.selection.notice] : [];

// The conditions of the experiments name each assumption with its event. What
// nobody relies on yet would be missing there.
function idle({ theory, assumptions, experiments }) {
  const used = new Set(experiments.flatMap((q) => q.assumptions ?? []).filter((a) => (a.theory ?? theory) === theory).map((a) => 'assumption:' + a.name));
  const rest = assumptions.filter((p) => !used.has(p.id));
  return rest.length ? ['', 'Assumptions that no experiment relies on', ...rest.flatMap((p) => ['  ' + p.id + ' · ' + indent(p.meaning),
    ...(p.failsWhen ? ['    Fails when · ' + indent(p.failsWhen)] : []), ...(p.refersTo ? ['    Stands for · ' + p.refersTo] : [])]), ''] : [];
}

// The same sentence about several models is one point, made once.
const gapLines = (gaps = []) => [...Map.groupBy(gaps, (g) => JSON.stringify([g.theory, g.root, g.kind, g.message])).values()].map((group) => {
  const [{ theory, root, kind, message }] = group;
  return [theory && theoryLabel(theory), root !== '.' && root, kind, group.map((g) => g.id).join(', ')].filter(Boolean).join(' · ') + '\n    ' + message;
});
const otherGaps = (t) => gapLines((t.gaps ?? []).filter((g) => g.kind !== 'boundary'));

function changes(r, cli) {
  const context = r.change && (r.change.commit ? 'Git changes since ' + r.change.base + ' (' + r.change.commit.slice(0, 9) + ')' : 'Git before the first commit');
  const label = r.path ?? [context, count(r.files.length, 'file')].filter(Boolean).join(' · ');
  const roles = (values) => values.map((role) => role === 'source' ? 'Spock source' : role).join(', ');
  const linked = new Set(r.affected.flatMap((v) => v.checks.map((c) => [v.theory, c.root, c.id].join('\0'))));
  // A part that cannot be followed or read may name one of these files.
  const open = r.unresolved.length > 0 || r.issues.some((v) => v.state === 'blocked');
  const asks = (effect) => effect === 'rerun' ? 'asks for a new run' : 'asks for a review';
  const uses = (row) => r.path ? [] : row.files.map((f) =>
    '    ' + f.path + (f.roles ? ' · ' + roles(f.roles) : '') + (f.effect ? ' · ' + asks(f.effect) : ''));
  return [...scope(r), `${label} · ${count(r.affected.length, 'affected experiment')} · ${count(r.findings.length, 'finding')}`,
    ...(r.assumptions ? ['Taken for granted about these files', ...assumptionLines(r.assumptions).map((line) => '  ' + line.replaceAll('\n', '\n  '))] : []),
    ...(linked.size || r.links.length ? [
      'Check links · ' + linked.size + ' through affected experiments · ' + r.links.length + ' through Intent records or tied tests',
    ] : []),
    ...(r.accounts?.length ? ['Component accounts to reconsider',
      ...r.accounts.map((a) => '  ' + a.title + ' · ' + cli + ' ' + a.kind + ' ' +
        (a.kind === 'component' ? a.id : a.component + '/' + a.id))] : []),
    ...(r.affected.length ? ['An edit to these files reaches the experiments below. Brackets show how each one stands now. ' + cli + ' review lists the open work.',
      ...(r.affected.some((v) => v.operation === 'trace') ?
        ['For a changed program, collect fresh observations. A trace rerun checks only the saved file.',
          'Use observe to compare fresh recordings if a recorder is declared. Update the file separately.'] : []),
      ...(r.affected.some((v) => v.operation === 'test' && v.effect === 'rerun') ?
        ['Replay compares replies to earlier requests. Use ' + cli + ' run with --name and --allow-exec to save a fresh drive test.'] : [])] : []),
    ...(!r.files.length ? ['No changed files in this project.'] : []),
    ...(r.missing?.length ? [
      'No regular file at ' + r.missing.map((path) => JSON.stringify(path)).join(', ') + '.',
      'Old paths can still have dependencies. With --project DIR, give paths relative to DIR.',
    ] : []),
    ...(r.files.length && r.unused.length === r.files.length ? [open ?
      'No dependency was found. A part below could not be read, and it may lead here.' :
      `No declared dependency in the selected areas. Check the boundary with ${cli} areas.`] : []),
    ...r.affected.flatMap((v) => [`  ${theoryLabel(v.theory)} · ${v.experiment} [${v.state}] · ${v.operation} · ${roles(v.roles)} · ${asks(v.effect)}`,
      ...uses(v), ...v.findings.map((id) => '    finding ' + id), ...v.checks.map((c) => '    Linked Check · ' + collection(c.root) + c.id)]),
    ...r.findings.filter((v) => v.via.length).flatMap((v) => [`  ${theoryLabel(v.theory)} · finding ${v.id} [${v.state}] · reconsider via ${v.via.join(', ')}\n    ${indent(v.conclusion)}`, ...uses(v)]),
    ...r.links.flatMap((l) => [`  ${theoryLabel(l.theory)} · ${collection(l.root)}${l.check} [${l.state}] · ${l.roles.join(', ')} · ` +
          (l.roles.length === 1 && l.roles[0] === 'tied test' ? 'inspect the test and its results' : 'review the link'), ...uses(l)]),
    ...(r.declarations.length ? ['Declared inputs',
      ...(r.declarations.some((d) => d.file.endsWith('/system.json')) ?
        ['  System files and Intent references provide context. A watch or link makes a content edit affect evidence.'] : []), ...r.declarations.map((d) =>
      '  ' + (r.path ? '' : d.path + ' → ') + d.file + ' · ' + d.id + ' · ' + d.field)] : []),
    ...(!r.path && r.unused.length ? [(open ? 'No dependency was found for ' : 'No declared dependency for ') + count(r.unused.length, 'file'),
      ...r.unused.slice(0, 8).map((path) => '  ' + JSON.stringify(path)), ...(r.unused.length > 8 ? ['  See unused in --json for all paths.'] : [])] : []),
    ...incomplete(r.unresolved), ...issues(r.issues)];
}

function toAccounts(record, cli) {
  return (record.accounts ?? []).flatMap((a) => [
    '  ' + a.relationship + ' [' + a.state + '] · ' + a.title + ' · ' + cli + ' ' + a.kind + ' ' + a.ref,
    ...(a.state === 'unavailable' && a.savedClaim ? ['  Saved claim · ' + a.savedClaim] : []),
  ]);
}

function otherCollections(r) {
  return r.otherLinks.length ? ['Links at other collections with the same IDs · separate connections',
    ...r.otherLinks.map((l) => '  ' + rootFlag(l.root) + ' · ' + theoryLabel(l.theory) + (r.check ? '' : ' · ' + l.check))] : [];
}

function checkOverview(r, cli, area) {
  const list = cli + (area ? ' --area=' + shellArgument(area) : '') + ' checks ' + rootFlag(r.root);
  const connected = (c) => c.links.length > 0;
  const layers = Map.groupBy(r.checks, (c) => c.check.id.split(':')[0]);
  const linked = r.checks.filter(connected).length;
  return [`${count(r.checks.length, 'Intent Check')} · ${linked} linked in this selection · ${r.root === '.' ? 'Project root' : r.root}`,
    ...[...layers].flatMap(([name, entries]) => {
      const n = entries.filter(connected).length;
      return ['', name + ' · ' + entries.length + ' · ' + n + ' linked',
        '  ' + list + ' ' + name + ':' + (n ? ' --linked' : '')];
    }),
    '', 'Linked Checks · ' + list + ' --linked', 'Entire collection · ' + list + ' --all'];
}

function reviewLines({ work, shared }, cli, selector) {
  if (!shared) return issues(work);
  const covered = new Set();
  const groups = shared.flatMap(({ theory, experiments, recorders = [] }) => {
    const entries = work.filter((item) => item.theory === theory && item.kind === 'experiment' && experiments.includes(item.id));
    entries.forEach((entry) => covered.add(entry));
    // One command compares two fresh recordings with their files and with
    // each other. The second comparison is usually the one that decides.
    const observe = recorders.length === 2 ? [cli + ' observe ' + selector(theory) + ' ' + recorders.join(' ') + ' --allow-exec'] :
      entries.filter((entry) => recorders.includes(entry.id)).map((entry) => entry.command);
    return [theoryLabel(theory) + '  Shared change [review] · ' + experiments.join(', '),
      ...reasonLines({ ...entries[0], settled: undefined }),
      ...Array.from(Map.groupBy(entries.filter((entry) => entry.settled), (entry) => settling(entry.settled)), ([line, some]) =>
        '    ' + (some.length < entries.length ? some.map((entry) => entry.id).join(', ') + ' · ' : '') + line),
      // The advice about recordings holds for some of them, the rest for all.
      '    ' + [...new Set(entries.map((entry) => entry.action).sort((a, b) => b.length - a.length).flatMap((s) => s.split(/(?<=\.) /)))].join(' '),
      '    Start with · ' + cli + ' read ' + selector(theory) + ' ' + experiments[0],
      ...observe.map((line) => '    ' + line),
      '    If one reason covers the experiments you reviewed, name them together.',
      '    ' + cli + ' confirm ' + selector(theory) + ' experiment ' + experiments.join(' ') + ' --because TEXT'];
  });
  return [...groups, ...issues(work.filter((entry) => !covered.has(entry)))];
}

function comparisonLines({ left, right, changes, requests, loopChanged, comparable, firstDifference: first }) {
  const sides = [left, right].flatMap((v) => [`${theoryLabel(v.theory)} · ${v.id} @ ${v.run}  ${v.outcome}`,
    ...(v.problem ? ['  Left open · ' + v.problem] : []),
    ...(v.path ? ['  Path ' + v.path.index + ' of ' + v.histories.length + ' · ' + v.path.label] : []),
    ...(v.path?.loop ? ['  Loop to step ' + v.path.loop.to + ' via ' + v.path.loop.action] : []),
    '  ' + v.detail, ...[...peak(v.peakCandidates), ...(v.fairness ?? []).map(fair), ...cuts(v.restrictions).map(restriction)].map((label) => '  ' + label),
    '  ' + indent(v.scope), ...v.limits.map((l) => '  Limit · ' + indent(l))]);
  // The answer in use stands on both sides until somebody names a run.
  if (['theory', 'id', 'run'].every((key) => left[key] === right[key]) && left.path?.index === right.path?.index) {
    return [...sides, 'Both sides are the same answer. Name two runs with --left-run and --right-run, or two histories with --left-path and --right-path.'];
  }
  return [...sides, 'Changes · ' + (changes.join(', ') || 'none'), ...requestLines(requests),
    ...(requests && first?.step === requests.shared + 1 && requests.shared === Math.min(requests.left, requests.right) ?
      ['The recorded replies agree through step ' + requests.shared + '.'] : []),
    ...(requests && left.outcome !== right.outcome ?
      ['This comparison follows the recorded replies. The two models can judge those replies differently.'] : []),
    ...(loopChanged ? ['The paths differ in how they loop.'] : []),
    ...(!comparable ? ['At least one answer has no recorded history.'] : first ?
      ['First difference at step ' + first.step, '  ' + step(first.left), '  ' + step(first.right)] :
      [loopChanged || requests?.leftPaths ? 'The displayed actions and states agree.' : 'These recorded steps agree.'])];
}

function lines(cmd, r, cli = commandAt(), selection, selector) {
  switch (cmd) {
    case 'component': case 'behaviours': case 'behaviour': case 'properties': case 'property': case 'assumptions': case 'assumption':
      return [...scope(r), ...accountLines(cmd, r, cli, selector, selection.details),
        ...(r.issues?.length && !selection.details ?
          ['', 'Some records need review. Connections may be missing. See ' + cli + ' review.'] : issues(r.issues))];
    case 'context': {
      if (r.saved) return ['Saved Intent context for ' + r.name + ' in ' + r.source];
      const words = (label, value) => ['  ' + label + ' · ' + (value.claim ?? value.title) + ' · ' + value.path,
        ...[value.summary, value.holdsWhen && 'Holds when · ' + value.holdsWhen, value.failsWhen && 'Fails when · ' + value.failsWhen,
          value.limits && 'Limits · ' + value.limits].filter(Boolean).map((v) => '    ' + indent(v))];
      return [r.name, ...r.references.flatMap((v) => ['', v.owner + ' · ' + v.relationship + ' · ' + collection(v.root) + v.record +
        (v.check ? ':' + v.check : '') + ' [' + v.state + ']',
        ...(v.saved && v.current && v.saved.local !== v.current.local ? ['  ' + accountChanged] : []),
        ...(v.saved && v.state !== 'current' ? words('Saved', v.saved) : []),
        ...(v.current ? words('Current', v.current) : [v.error])]),
        ...(!r.references.length ? ['No Intent references.'] : [])];
    }
    case 'system': return [...scope(r), ...systemLines(r, cli, selector), ...issues(r.issues)];
    case 'index': return [(r.file ?? 'In memory') + ' · schema ' + r.format + ' · ' + r.state,
      ...(r.reason ? [r.reason] : []),
      [...(r.counts.participants ? [count(r.counts.participants, 'participant'), count(r.counts.interactions, 'interaction')] : []),
        ...(r.counts.accounts ? [count(r.counts.behaviours, 'behaviour'), count(r.counts.properties, 'property', 'properties'),
          count(r.counts.assumptions, 'assumption')] : []),
        count(r.counts.theories, 'theory', 'theories'), count(r.counts.models, 'model'),
        count(r.counts.experiments, 'experiment'), count(r.counts.findings, 'finding'),
        count(r.counts.check_links, 'Check link'), count(r.counts.meanings, 'meaning'), count(r.counts.files, 'file')].join(' · '),
      ...issues(r.issues), ...incomplete(r.unresolved)];
    case 'view': return [...scope(r), ...directoryLines(r, cli, selection.browse, selector),
      ...(r.page === 'review' && !r.tree ? [] : issues(r.issues))];
    case 'map': return [...scope(r),
      ...(!r.theories.length && !r.issues.length ? [`No theories here. Use ${cli} areas to check the boundary.`] : []),
      ...r.theories.flatMap((t) => mapLines(t, cli, selector)), ...incomplete(r.unresolved), ...issues(r.issues),
    ];
    case 'gaps': return [...scope(r), ...gapLines(r.gaps), ...issues(r.issues),
      ...(r.gaps.length || r.issues.length || r.unexamined || r.circular || r.outside ? [] :
        [r.theories ? 'No gaps in the selected theories.' : 'No theories selected.']),
      ...(r.incomplete ? ['', r.selection ? narrowed : partial] : []),
      ...[['property', 'Stated, and examined nowhere here'], ['assumption', 'Taken for granted, and examined nowhere here']].flatMap(([kind, heading]) => {
        const rows = (r.unexamined ?? []).filter((v) => v.kind === kind);
        return rows.length ? ['', heading, ...rows.flatMap((v) => ['  ' + v.title + ' · ' + cli + ' ' + kind + ' ' + v.ref,
          ...(v.failsWhen ? ['    Fails when · ' + indent(v.failsWhen)] : [])])] : [];
      }),
      ...(r.circular ? ['', 'Each of these rests on the next', ...r.circular.map((path) => '  ' + path.join(' → '))] : []),
      ...(r.outside ? ['', 'Outside the declared theories', ...r.outside.map((p) => '  ' + p.kind + ' · ' + p.id + ' · ' + p.title),
        'A theory or a model takes one in by naming it in about. See ' + cli + ' system ' + r.outside[0].id + '.'] : []),
      '', 'A gap can be intentional. An empty list says nothing about how strong a property is.',
      ...(r.incomplete ? [] : ['What a theory assumes for itself alone is not in the list, because nothing could examine it. See ' + cli + ' assumptions.'])];
    case 'version': return [r.version];
    case 'help': return [r.text.trimEnd()];
    case 'guide': return [guideText(r)];
    case 'root': return ['Created forma/view.json in ' + r.root + (r.view.title ? ' · ' + r.view.title : '')];
    case 'areas': return ['Project · ' + r.root, ...(r.areas.length
      ? r.areas.flatMap((a) => [a.area, ...a.theories.map((k) => '  ' + theoryLabel(k))])
      : [`No theories here. Try ${cli} init delivery --example.`])];
    case 'init': return [
      'Project · ' + r.root,
      ...(r.sharedArea ? ['Shared area · ' + r.sharedArea + ' · For an independent project, use forma root in its directory.'] : []),
      'Created ' + r.theory, ...r.files.map((path) => '  ' + path), ...(r.view ? ['Created ' + r.view + ', which marks the root of this project'] : []),
      ...(r.sameName ? ['This name is also used by ' + r.sameName.join(', ') + '. Use the full path across areas.'] : []),
      ...(r.files.length > 1 ? [`Try it · ${cli} trial ${selector(r.theory)}`] :
        ['Write a first model · forma guide first-model', `Read what is there · ${cli} read ${selector(r.theory)}`]),
    ];
    case 'review': return r.work.length ? reviewLines(r, cli, selector) : [r.theories
      ? `No outstanding review across ${count(r.theories, 'theory', 'theories')}.`
      : `No theories selected. Check the project boundary with ${cli} areas.`];
    case 'keep': return ['Kept ' + r.id + ' as a contrast · ' + indent(r.because)];
    case 'runs': case 'prune': return [
      theoryLabel(r.theory) + ' · ' + count(r.retained.length, 'retained run'), ...issues(r.unmatched),
      ...r.retained.flatMap((v) => [saved(v), ...v.reasons.map((why) => '    ' + indent(why))]),
      ...(r.removable ? ['', (r.applied ? 'Removed' : 'Eligible for removal') + ' · ' + removalCount(r.removable),
        ...r.removable.flatMap((v) => ['  runs/' + v.id + '.json' + (v.keep ? ' · ' + indent(v.keep) : ''),
          '    ' + saved(v), ...(v.released ?? []).map((why) => '    ' + (r.applied ? 'Went with it' : 'Goes with it') + ' · ' + why),
          ...(v.noteDigest ? ['  contrasts/' + v.id + '.json'] : []),
          ...(v.reviews ?? []).flatMap((note) => ['  reviews/' + note.id + '.json · ' +
            (note.experimentRemoved ? 'experiment removed · ' : '') + indent(note.because),
            ...(note.previousStatement ? ['    Earlier statement · ' + indent(note.previousStatement)] : [])])]),
        ...(!r.applied && r.removable.length ? ['Preview only. Check that Git holds any history you may need before removing these files.',
          cli + ' prune ' + selector(r.theory) + (r.release ? ' --release ' + r.release : '') + ' --apply ' + r.plan] : [])] : []),
    ];
    case 'read':
      if (r.finding) return findingLines(r, cli, selector);
      if (r.model) return modelLines(r, cli, selector);
      if (r.experiment) return experimentLines(r, cli, selector);
      if (r.answers) return run(r);
      if (r.key) return reading(r, cli, selector);
      return [...(r.theories.length ? r.theories.map((t) =>
        `${theoryLabel(t.key)}  ${t.title}\n  ${count(t.experiments, 'experiment')} · ${count(t.runs, 'run')} · ${count(t.findings, 'finding')} · ${count(t.links, 'link')} · ${t.review} to review`)
        : [`No readable theories. See ${cli} areas or ${cli} init delivery --example.`]), ...issues(r.issues)];
    case 'run': case 'trial': return run(r, selection.repeats);
    case 'observe': return r.ndjson ? [r.ndjson.trimEnd()] : [
      ...r.recordings.flatMap((v) => [
        `${v.id} · ${count(v.steps, 'fresh observation')} · ${v.path}`,
        ...(v.missing.length ? ['Missing required fields · ' + v.missing.join(', ')] : []),
        ...(!v.saved ? ['No recording on disk.'] : v.problem ? [v.problem] :
          delta(v.difference, 'Fresh observations agree with the file.', 'Saved', 'Fresh')),
      ]),
      ...(r.recordings.length === 2 ? ['', 'Fresh recordings · ' + r.recordings.map((v) => v.id).join(' and '),
        ...delta(r.firstDifference, 'These fresh observations agree.', r.recordings[0].id, r.recordings[1].id),
        ...(r.firstDifference ? ['Ask whether the software can see this difference, or only the recorder. Then look for a third case that looks like either.'] : [])] : []),
      'Forma saved nothing and checked no model.',
    ];
    case 'generate': return [r.ndjson.trimEnd()];
    case 'replay': return [
      `${theoryLabel(r.theory)} · ${r.experiment} · ${r.selectedBy === 'reading' ? 'answer in this reading' : 'selected answer'} · run ${r.run}`,
      `${count(r.episodes, 'episode')} · ${count(r.requests, 'recorded request')} · ${count(r.changes.length, 'changed reply', 'changed replies')}`,
      `Recorded · ${r.recordedOutcome} · required fields · ${r.observes.join(', ')}`,
      launch(r.launch) + ' · directory ' + r.launch.directory,
      'Driver SHA-256 · ' + r.driver.hash + (r.driver.recordedHash === r.driver.hash
        ? ' · unchanged since recording' : ' · recorded ' + r.driver.recordedHash),
      ...(r.launch.runtime === 'exec' ? ['For compiled code, check that the executable includes the source changes.'] : []),
      'Replay uses the recorded runtime and arguments. A new drive test uses the current Spock block.',
      ...(r.identical && r.disagreed ? ['The driver repeated the saved replies from a disagreement.'] : []),
      ...r.inputChanges.map((name) => '  Changed since recording · ' + name),
      'Replay compares driver replies only. It leaves the run and its review unchanged.',
      ...r.changes.map((c) => `  ${c.episode}.${c.step}  ${modelText(c.recorded)} → ${modelText(c.actual)}`)];
    case 'compare': return comparisonLines(r);
    case 'impact': return changes(r, cli);
    case 'subject': return [...scope(r), r.subject, ...(!r.meanings.length && !r.components ?
      ['No declared meaning here. Use ' + cli + ' view subjects for vocabulary or ' + cli + ' checks for Intent Checks.'] : []),
      ...(r.components ?? []).map((v) => '  Component ' + v.component + ' · ' + indent(v.meaning) + ' · ' + cli + ' component ' + v.component),
      ...r.meanings.flatMap((s) => [`  ${theoryLabel(s.theory)} · ${indent(s.meaning)}`,
      ...(s.refersTo ? ['    Component entry · ' + s.refersTo + ' · ' + cli + ' component ' + s.refersTo.split('/')[0]] : []),
      ...(s.failsWhen ? ['    Fails when · ' + indent(s.failsWhen)] : []), ...(s.experiments.length ? ['    ' + s.experiments.join(', ')] : []),
      ...s.consumers.map((c) => '    Used in ' + theoryLabel(c.theory) + ' · ' + c.experiments.join(', '))]),
      ...incomplete(r.unresolved), ...issues(r.issues)];
    case 'confirm': return r.reviews ?
      [...r.reviews.map((v) => `Confirmed ${r.theory}/${v.kind}/${v.id}.json`), indent(r.reviews[0].because)] :
      [`Confirmed ${r.theory}/${r.kind}/${r.id}.json`, indent((r.confirmation ?? r).because), ...compared(r.confirmation ?? r)];
    case 'find': {
      const { removedPositions = [], removedExperiments = [] } = selection.findingChange ?? {};
      return [`Saved ${r.theory}/findings/${r.id}.json`, indent(r.conclusion), 'Reopen · ' + indent(r.reopen),
        ...(removedExperiments.length ? ['Experiments no longer cited · ' + removedExperiments.join(', ')] : []),
        ...(removedPositions.length ? ['Positions removed · ' + removedPositions.join(', ')] : [])];
    }
    case 'propose': return [r.markdown.trimEnd()];
    case 'link': {
      const { removedExperiments = [], removedDependencies = [], previousLimit } = selection.linkChange ?? {};
      return [`Linked ${collection(r.root)}${r.check} to ${r.pins.map((p) => p.id).join(', ')} in ${theoryLabel(r.theory)}.`,
        indent(r.because), 'Limit · ' + indent(r.limits),
        ...(previousLimit ? ['Previous limit · ' + indent(previousLimit)] : []),
        ...(removedExperiments.length ? ['Experiments no longer linked · ' + removedExperiments.join(', ')] : []),
        ...(removedDependencies.length ? ['Dependencies removed · ' + removedDependencies.join(', ')] : [])];
    }
    case 'unlink': return ['Removed the link to ' + collection(r.root) + r.removed + ' from ' + theoryLabel(r.theory) + '.'];
    case 'checks': return selection.browse === 'checks' ?
      [...checkOverview(r, cli, selection.area), ...otherCollections(r), ...issues(r.issues)] :
      [`${count(r.checks.length, 'Check')} in ${placeOf(r.root)}`, ...r.checks.flatMap((c) => [
      `${c.check.id}  ${c.check.claim}`, ...toAccounts(c, cli), ...c.links.map((l) => `  ${theoryLabel(l.theory)} [${l.state}] · ${l.experiments.map((q) => q.id).join(', ')}`)]), ...otherCollections(r), ...issues(r.issues)];
    case 'handoff':
      if (r.check) return [...checkOrigin(r), ...toAccounts(r, cli), ...r.links.flatMap((l) => [
        `${theoryLabel(l.theory)} · ${l.state}`, ...(r.context ? [] : ['Claim at linking · ' + indent(l.claim)]), ...reasonLines(l, readAt.link), indent(l.because), 'Limit · ' + indent(l.limits), ...dependencies(l), ...l.experiments.flatMap(handover(quoting())), ...conditions(l.experiments, l.theory), ...otherGaps(l),
        ...l.findings.flatMap((f) => [`${f.id} [${f.state}] ${indent(f.conclusion)}`, ...sources(f, selector)]),
        ...contrastLines(l.contrasts, cli + ' read ' + selector(l.theory))]), ...otherCollections(r), ...issues(r.issues), r.next];
      return [theoryLabel(r.theory), r.title, ...r.findings.flatMap((f) => ['', f.id + ' [' + f.state + '] ' + indent(f.conclusion),
        indent(f.because), ...judgements(f, cli), ...note(f), ...sources(f, selector), 'Reopen · ' + indent(f.reopen), 'Evidence · ' + f.evidence.map(cited).join(' · ')]),
        ...idle(r), ...r.experiments.flatMap(handover(quoting())), ...conditions(r.experiments, r.theory), ...otherGaps(r),
        ...contrastLines(r.contrasts, cli + ' read ' + selector(r.theory)),
        ...connections(r.checks), ...issues(r.review), r.next];
    default: throw new Error('No text view for ' + cmd);
  }
}

// A terminal obeys these characters, so a line in somebody else's model
// could erase the one above it or turn its words around. Show them.
export const visible = (text) => text.replaceAll('\r\n', '\n')
  .replace(/[\0-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

export function print(cmd, result, selection = {}) {
  const shown = result.kind && selection.theory ? { ...result, theory: selection.theory } : result;
  const selector = (key) => theoryArgument(key, selection.namesInAreas);
  const output = lines(cmd, shown, selection.invocation, selection, selector);
  const warnings = result.warnings ?? result.view?.warnings;
  if (warnings) output.unshift(...warnings, '');
  const open = selection.open ? tally(selection.open) : [];
  if (['review', 'run'].includes(cmd) && open.length) {
    const area = selection.area ? ' --area=' + shellArgument(selection.area) : '';
    const theory = selection.theory ? ' ' + selector(selection.theory) : '';
    output.push('Left open · ' + open.join(' · ') + ' · ' + selection.invocation + area + ' gaps' + theory);
  }
  if (result.closed) output.push(unsearched(result.closed));
  const text = output.join('\n') + '\n';
  // A generated or fresh recording goes into a file as it is.
  return result.ndjson ? text : visible(text);
}

function systemLines({ participants, interactions, title, focus, theories, account, issues: problems = [] }, cli, selector) {
  const unreadable = problems.some((v) => v.kind === 'system');
  const branches = Map.groupBy(participants, (p) => p.within);
  const size = (p) => p.theories.length ? count(p.theories.length, 'theory', 'theories') : 'no theory here';
  const label = (p) => p.id + ' · ' + p.name + ' · ' + size(p);
  if (!focus) {
    if (!participants.length) return [unreadable ? 'The file that declares the participants cannot be read.' :
      'No participants declared here. See ' + cli + ' guide system.'];
    const roots = branches.get(undefined);
    const lines = [title ?? 'System'];
    for (const [kind, heading] of [['component', 'Components'], ['actor', 'Actors'], ['external', 'External systems']]) {
      const group = roots.filter((p) => p.kind === kind);
      if (!group.length) continue;
      lines.push('', heading);
      for (const part of group) {
        const n = branches.get(part.id)?.length;
        lines.push('  ' + label(part) + (n ? ' · ' + count(n, 'component') : ''));
      }
    }
    const example = roots.find((p) => p.kind === 'component' && p.theories.length) ?? roots[0];
    return [...lines, '', 'Follow a participant or interaction · ' + cli + ' system ' + example.id];
  }
  const heading = focus.kind ? [focus.name, focus.kind, focus.id, focus.within && 'within ' + focus.within] : [focus.title, focus.id];
  const routes = theories.map((t) => {
    const through = (kind) => t.via.filter((v) => v.kind === kind);
    const direct = through('program');
    const models = new Map(through('model').map((v) => [v.id, v.role]));
    const experiments = direct.map((v) => {
      const result = [reportedOutcome(v), v.state !== 'current' && v.state, v.run && 'run ' + v.run].filter(Boolean).join(' · ');
      const source = v.about === focus.id ? '' : ' of ' + v.about;
      return (v.operation === 'trace' ? 'Recording' : 'Drive test') + source +
        ' · ' + v.id + ' → ' + modelTarget(v) +
        (v.represents ? ' (' + v.represents + ')' : '') + ' [' + result + ']';
    });
    const read = cli + ' read ' + selector(t.key);
    const example = direct.find((v) => v.outcome === 'diverges') ?? direct[0];
    const related = t.via.filter((v) => v.kind !== 'program');
    const details = focus.kind ? ['Through · ' + [...new Set(related.map((v) => v.about))].join(', ')] : [];
    const section = (body) => [t.title, ...body].join('\n    ');
    return {
      program: example && section([...experiments, read + ' ' + example.id]),
      // A directly observed program can sit beside an untested design.
      // Keep the model routes outside the conformance results.
      behaviour: related.length && section([...details,
        ...[...models].map(([id, role]) => role + ' · ' + read + ' --model ' + id),
        cli + ' map ' + selector(t.key)]),
    };
  });
  const groups = [
    ['Components', (branches.get(focus.id) ?? []).map(label)],
    ['Interactions', interactions.map((e) => e.from + ' → ' + e.to + ' · ' + e.id + (focus.kind ? ' · ' + e.title : ''))],
    ['Conformance', routes.map((r) => r.program).filter(Boolean)],
    ['Related theories', routes.map((r) => r.behaviour).filter(Boolean)],
    ['Related behaviours', participation(focus.participatesIn, cli)],
    ['Expected by others', participation(focus.expectedBy, cli, 'assumption')],
    ['Software', focus.files.map((v) => v.path + (v.available ? '' : ' (missing)'))],
    ['Intent', focus.intent.map((v) => v.title + ' · ' + v.path)],
  ];
  return [heading.filter(Boolean).join(' · '), 'Declared in ' + focus.source,
    ...(account ? ['Component account · ' + cli + ' component ' + focus.id] : []),
    ...sections(groups),
    ...(!theories.length ? ['', 'No theory refers to this part of the system.'] : [])];
}

const sections = (groups) => groups.flatMap(([name, rows]) =>
  rows.length ? ['', name, ...rows.map((row) => '  ' + row)] : []);

function modelLines(t, cli, selector) {
  const { model, theory, experiments } = t;
  const read = (key) => cli + ' read ' + selector(key);
  const modelRoute = (ref) => {
    const [key, name] = ref.split('#');
    return read(key) + ' --model ' + name;
  };
  const state = (q) => [q.represents, reportedOutcome(q), cutBy(q.restrictions), q.state !== 'current' && q.state,
    q.run && 'run ' + q.run].filter(Boolean).join(' · ');
  const name = (q) => q.id + (q.id !== q.target ? ' · ' + q.target : '') + ' [' + state(q) + ']';
  const route = (q) => read(q.theory ?? theory) + ' ' + q.id;
  const refine = (q) => {
    const r = q.refinement;
    const ref = (id) => {
      const [owner, model] = id.split('#');
      return owner === theory ? model : theoryLabel(owner) + '#' + model;
    };
    return ref(q.from) + ' (' + q.target + ') → ' + ref(r.against) + ' (spec ' + r.spec + ') via ' + r.via +
      ' [' + state(q) + ']\n    ' + route(q);
  };
  const example = experiments.find((q) => q.outcome === 'diverges') ??
    experiments.find((q) => q.outcome === 'counterexample') ?? experiments[0];
  const observations = experiments.filter((q) => q.observation);
  const built = new Set(t.assumptions.map((a) => (a.theory ?? theory) + '#assumption:' + a.name));
  return [
    ...scope(t), t.title, [model.id, model.role, model.represents].filter(Boolean).join(' · '),
    indent(model.meaning), theory + '/' + model.file,
    ...sections([
      ['About', [...t.participants.map((p) => p.name + ' · ' + p.id),
        ...t.interactions.map((i) => i.from + ' → ' + i.to + ' · ' + i.title + ' · ' + i.id)]],
      ['Built into the model', takenLines(t, theory)],
      ['Vocabulary', t.subjects.filter((s) => !built.has(s.theory + '#' + s.id)).map((s) => (s.theory === theory ? '' : theoryLabel(s.theory) + ' · ') +
        s.id + ' · ' + indent(s.meaning))],
      ['Imports', model.imports.map(modelRoute)],
      ['Imported by', t.importedBy.map(modelRoute)],
      ['Analysis', experiments.filter((q) => q.group === 'analysis').map((q) => name(q) + ' · ' + prediction(q) + ' · ' + indent(q.statement))],
      ['Refinements from this model', experiments.filter((q) => q.refinement).map(refine)],
      ['Refinements to this model', t.incoming.map(refine)],
      ['Conformance', observations.map((q) => name(q) + ' · ' + (q.operation === 'trace' ? 'recording' : 'driver') +
        (q.observation.program ? ' of ' + q.observation.program : ''))],
      ['Findings citing these experiments', t.findings.map((f) => '[' + f.state + '] ' + indent(f.conclusion) +
        '\n    ' + read(theory) + ' --finding ' + f.id)],
      ['Intent Checks', t.links.map((l) => collection(l.root) + l.check + ' [' + l.state + ']')],
      ['Left open', [
        ...otherGaps(t),
        ...new Set([...experiments, ...t.incoming].filter((q) => q.boundary)
          .map((q) => q.boundary.message + ' ' + q.boundary.path)),
      ]],
    ]),
    ...(observations.length && t.interactions.length ?
      ['', 'Check the steps and observed fields before attributing an interaction to a program.'] : []),
    example ? 'Follow one experiment · ' + route(example) : 'No experiment starts from this model.',
    ...issues(t.review), ...issues(t.issues),
  ];
}

function mapLines(t, cli, selector) {
  const local = (ref) => {
    const [key, name] = ref.split('#');
    return key === t.key ? name : theoryLabel(key) + '#' + name;
  };
  const result = (q) => [q.represents, q.outcome, cutBy(q.restrictions), q.state !== 'current' && q.state,
    q.run && 'run ' + q.run, q.recordedAt && 'recorded at ' + q.recordedAt].filter(Boolean).join(' · ');
  const read = cli + ' read ' + selector(t.key);
  const groups = [
    ['Intent Checks', t.links.map((l) => collection(l.root) + l.check + ' → ' + l.experiments.join(', ') + ' [' + l.state + ']')],
    ['Models', t.models.map((m) => [m.id, m.role, m.represents, m.file].filter(Boolean).join(' · ') +
      (m.imports.length ? ' · imports ' + m.imports.map(local).join(', ') : '') + '\n    ' + indent(m.meaning))],
    ['Transitions', t.transitions.map((v) => v.from + ' → ' + v.to + ' · ' + v.action + (v.when ? ' · ' + indent(v.when) : ''))],
    ['Analysis', t.experiments.filter((q) => q.group === 'analysis').map((q) =>
      q.id + ' · ' + modelTarget(q) + ' [' + result(q) + ']' +
      (q.control ? ' · ' + q.control.kind + ' for ' + q.control.for : '') + ' · ' + prediction(q) + ' · ' + indent(q.statement))],
    ['Refinements', t.experiments.filter((q) => q.refinement).map((q) =>
      q.id + ' · ' + modelTarget(q) + ' → ' + local(q.refinement.against) + ' · spec ' +
      q.refinement.spec + ' via ' + q.refinement.via + ' [' + result(q) + ']\n    Preserves · ' +
      indent(q.refinement.preserves) + '\n    Hides · ' + indent(q.refinement.hides) + boundary(q))],
    ['Conformance', t.experiments.filter((q) => q.observation).map((q) =>
      q.id + ' · ' + modelTarget(q) + ' ↔ ' + (q.operation === 'trace' ? 'recording' : 'driver') +
      (q.observation.program ? ' of ' + q.observation.program : '') + ' [' + result(q) + '] · ' + prediction(q) + ' · ' + indent(q.statement) +
      coverage({ peakCandidates: q.observation.peakCandidates }))],
    ['Findings', t.findings.map((f) => f.id + ' [' + f.state + '] · ' + indent(f.conclusion) +
      '\n    ' + f.evidence.map(cited).join(' · ') + sources(f, selector).map((s) => '\n  ' + s).join('') +
      '\n    ' + read + ' --finding ' + f.id)],
    ['Left open', otherGaps(t)],
  ];
  const example = t.experiments.find((q) => q.outcome === 'diverges') ?? t.experiments[0];
  return [theoryLabel(t.key), t.title, ...(t.about ? ['About · ' + t.about.join(', ')] : []), ...(t.context ? [indent(t.context)] : []),
    ...sections(groups),
    ...(t.review.length ? ['', t.review.length + ' to review · ' + cli + ' review ' + selector(t.key)] : []),
    '', ...(example ? ['Follow one experiment · ' + read + ' ' + example.id] : []),
    'Read the scope and limits · ' + read, ''];
}
