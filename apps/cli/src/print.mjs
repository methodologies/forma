import { checkOrigin, conditions, connections, dependencies, reportedOutcome, results } from './summary.mjs';
import { accountLines, judgements, participation } from './accounts.mjs';
import { interpretation } from './meaning.mjs';
import { directoryLines } from './directory.mjs';
import { historyLines, reportContext, requestLines, step } from './history.mjs';
import { modelText } from '../../../library/src/checks/json.mjs';
import { theoryLabel } from '../../../library/src/browse.mjs';
import { paths } from '../../../library/src/compare.mjs';
import { reliedOnRecords, rootFlag } from '../../../library/src/intent.mjs';
import { commandAt, shellArgument, theoryArgument } from '../../../library/src/project.mjs';

const indent = (s) => s.replaceAll('\n', '\n    ');
const count = (n, word, plural = word + 's') => n + ' ' + (n === 1 ? word : plural);
const issues = (items = []) => items.flatMap((w) => [
  `${theoryLabel(w.theory)}  ${w.kind} ${w.root ? w.root + ' · ' : ''}${w.id}  [${w.state}]`,
  ...w.reasons.map((r) => '    ' + indent(r)), '    ' + w.action,
  ...(w.command ? ['    ' + w.command] : []),
]);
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
  `  From · ${selector(v.theory)}#${v.id} [${v.state}] · ${v.conclusion}`,
  ...(v.currentConclusion && v.currentConclusion !== v.conclusion ? ['  Now · ' + v.currentConclusion] : []),
]);
const cited = (p) => p.id + ' @ ' + p.run + (p.available ? '' : ' (missing or changed)');
const peak = (n) => n === undefined ? [] : [`Peak candidate states at a step · ${n}`];
const boundary = (q) => q.boundary ? '\n    Check the boundary · ' + q.boundary.message + ' ' + q.boundary.path : '';
const coverage = (q) => [
  ...(q.represents ? ['Model · ' + q.represents] : []),
  ...(q.program ? [(q.operation === 'trace' ? 'Recording from ' : 'Program · ') + q.program] : []),
  ...peak(q.peakCandidates),
  ...(q.recordedAt ? ['Recorded at · ' + q.recordedAt] : []),
  ...(q.recorder ? ['Recorder · ' + q.recorder.entry + (q.recorder.args ?? []).map((s) => ' ' + shellArgument(s)).join('')] : []),
  ...(q.properties ?? []).map((p) => p.kind + ' · ' + p.name),
  ...(q.fairness ?? []).map((f) => f.kind + ' fairness · ' + f.action),
  ...(q.observes ? ['Observes · ' + q.observes.join(', ')] : []),
].map((s) => '\n    ' + s).join('');
const fact = (q) => `${q.id}  ${q.operation} ${q.target}  [${q.state}]` +
  (q.run ? `  ${reportedOutcome(q)} · run ${q.run}` : q.previous ? `  last run ${q.previous}` : '') + coverage(q) + boundary(q);
const handover = (q) => [fact(q), ...(q.confirmation?.compared ? note(q) : []), ...fieldReview(q),
  ...(q.mapping ? ['  ' + q.mapping, '  Preserves · ' + q.refinement.preserves, '  Hides · ' + q.refinement.hides] : []), '  Under test · ' + q.statement];
function launch({ runtime, entry, args }) {
  return 'Driver settings · ' + runtime + ' · ' + entry + ' · arguments ' + JSON.stringify(args);
}

function run(r) {
  return [r.trial ? 'Trial · no run saved' : `Run ${r.id} · ${theoryLabel(r.theory)} · ${r.at}`,
    ...(r.keep ? ['Contrast · ' + r.keep] : []),
    ...r.answers.flatMap((a) => {
      const q = a.input.experiment;
      const histories = paths(a);
      if (a.failureEpisode) histories.unshift(...histories.splice(a.failureEpisode - 1, 1));
      return ['', `${a.id}  ${reportedOutcome(a)}${a.asExpected ? '' : ' · expected ' + a.expected + (a.required ? ' ' + a.required : '')}`,
        'Under test · ' + q.statement + coverage({ ...a, represents: a.input.models[0].represents, program: q.program, operation: q.operation, observes: q.observes, recorder: q.recorder, peakCandidates: q.trace ? a.native.most : undefined }),
        ...(a.config ? [launch(a.config), 'Driver SHA-256 · ' + a.input.driver.hash] : []), a.detail, ...histories.slice(0, 4).flatMap((path) => [
          '  ' + path.label, ...path.steps.slice(0, 12).map((s, i) => `    ${i + 1}  ${step(s)}`),
          ...(path.steps.length > 12 ? [`    … ${path.steps.length - 12} more steps in --json`] : []),
        ]), ...(histories.length > 4 ? [`    … ${histories.length - 4} more histories in --json`] : []),
        ...(a.native.detail ? [...reportContext(a), a.native.detail.trimEnd()] : []),
        ...q.limits.map((s) => '  Limit · ' + s)];
    })];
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
    '    Reviewed' + (r.by ? ' by ' + r.by : '') + (r.at ? ' · ' + r.at.slice(0, 10) : '') +
      (r.changes?.length ? ' · ' + r.changes.join(' · ') : '')];
  const judgement = (p) => p.review ?
    [...(grouped.has(p) ? [] : reviewText(p.review)), ...compared(p.review)] : fieldReview(p);
  return [title, f.id + ' [' + f.state + '] · ' + f.conclusion,
    f.because, ...judgements(f, cli), ...sources(f, selector), ...note(f), 'Reopen · ' + f.reopen,
    ...f.reasons.map((s) => '  ' + s),
    ...(f.disagreements ?? []).map((p) => '  Inspect the disagreement · ' + open(p)),
    ...previous.flatMap((p) => ['', 'Earlier judgement · ' + p.id + ' @ ' + p.run, ...judgement(p)]),
    '', 'Cited results',
    ...evidence.flatMap((p) => !p.available ? ['  ' + cited(p), ...judgement(p)] : [
      '  ' + cited(p) + ' · ' + reportedOutcome(p) + (p.asExpected === false ? ' · expected ' + p.expected : '') +
        ' · ' + p.operation + (p.program ? ' of ' + p.program : ''),
      '    Under test · ' + p.statement,
      ...judgement(p), '    ' + open(p),
    ]),
    ...shared.flatMap((group) => ['', 'Same review note · ' + group.map((p) => p.id).join(', '),
      ...reviewText(group[0].review)]),
  ];
}

function changedLine(edit, run, suffix = '') {
  return ['', `First source change · ${edit.path} · line ${edit.line}${suffix}`,
    `  Run ${run}${edit.path === edit.previousPath ? '' : ' · ' + edit.previousPath}  ${JSON.stringify(edit.before)}`,
    '  Current  ' + JSON.stringify(edit.after)];
}

const modelTarget = (q) => 'model ' + q.model + ' · target ' + q.target;

function experimentLines({ theory, title, experiment, current, result, choices, citations, links, controls, review }, cli, selector) {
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
    const prediction = answer?.input.models[0].represents ?? (!answer && current?.represents);
    const label = answer && result.status !== 'selected' ? 'Under test in ' + result.run : 'Under test';
    if (current?.state === 'current' && result?.status === 'selected' && answer.asExpected) {
      if (answer.outcome === 'diverges') first.push('The evidence is current. The experiment expected that disagreement.');
      if (answer.outcome === 'counterexample') first.push('The evidence is current. The experiment expected a counterexample.');
    }
    first.push(label + ' · ' + q.statement, q.operation + ' · ' + modelTarget(q) +
      (prediction ? ' (' + prediction + ')' : '') +
      (q.program ? ' · ' + (q.operation === 'trace' ? 'recording of ' : 'driver for ') + q.program : ''));
    if (q.refinement) first.push('  Preserves · ' + q.refinement.preserves, '  Hides · ' + q.refinement.hides);
    if (q.control) first.push('  ' + q.control.kind + ' for ' + q.control.for + ' · ' + q.control.name);
  }
  if (answer) {
    const role = result.status === 'selected' ? '' : ' · ' + result.status;
    first.push('', 'Run ' + result.run + role + ' · ' + answer.outcome +
      (answer.asExpected ? ' · as expected' : ' · expected ' + answer.expected), answer.detail);
    if (result.keep) first.push('Contrast · ' + result.keep);
    if (answer.outcome === 'diverges' && answer.asExpected && (current?.state !== 'current' || result.status !== 'selected')) {
      first.push('The observation contradicts this prediction. The experiment expected that disagreement.');
    }
    first.push(...historyLines(result, read + ' ' + experiment + ' --run ' + result.run));
    if (answer.config) first.push(launch(answer.config), 'Driver SHA-256 · ' + answer.input.driver.hash);
    if (saved.trace) {
      first.push('Recorded file · ' + answer.input.trace.path, ...peak(answer.native.most));
      if (answer.native.most !== undefined) first.push('  The largest number of possible model states at any one step of the recording.');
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
  if (result?.changes?.length) first.push('', 'Compared with today · ' + result.changes.join(' · '));
  for (const edit of result?.sourceChanges ?? []) first.push(...changedLine(edit, result.run));
  for (const { ref, before, after } of result?.descriptionChanges ?? []) {
    first.push('Model description · ' + ref, '  At the time of the run · ' + before, '  Today · ' + after);
  }
  first.push(...interpretation(theory, current, saved, answer?.input));
  if (current) first.push('Current declaration · ' + current.definition,
    ...(current.program && current.structure?.some((s) => s.id === current.program) ?
      ['Program today · ' + cli + ' system ' + current.program] : []), ...note(current), ...fieldReview(current),
    ...(current.boundary ? [boundary(current).trimStart()] : []));
  return [...first, ...issues(review),
    ...controls.map((c) => 'Related experiment · ' + c.id + ' [' + c.state + ']'),
    ...citations.flatMap((f) => ['', 'Cited by · ' + f.id + ' [' + f.state + '] · ' + f.conclusion,
      '  ' + read + ' --finding ' + f.id]),
    ...links.flatMap((l) => ['', 'Intent Check · ' + l.root + ' · ' + l.check + ' [' + l.state + ']',
      '  Linked experiments · ' + l.experiments.join(', '),
      '  ' + (l.experiments.length > 1 ? 'Reason for the group' : 'Reason') + ' · ' + l.because,
      '  Limit · ' + l.limits]),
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
  return [theoryLabel(t.key), t.title, ...(t.about ? ['About · ' + t.about.join(', ')] : []), ...(t.context ? [t.context] : []),
    ...t.findings.flatMap((f) => ['', `${f.id}  [${f.state}]  ${f.conclusion}`, ...judgements(f, cli), ...sources(f, selector),
      '  Reopen · ' + f.reopen, '  ' + f.pins.map(cited).join(' · '), '  ' + read + ' --finding ' + f.id]),
    ...results(t.experiments, read),
    ...conditions(t.experiments, t.key),
    ...contrastLines(t.contrasts, read),
    ...[...edits.values()].flatMap((e) => changedLine(e, e.run, ' · ' + e.experiments.join(', '))),
    ...connections(t.links.map((l) => ({ ...l, records: reliedOnRecords(l), experiments: l.pins.map((p) => p.id) }))),
    ...sections([['Left open', (t.gaps ?? []).map(gap)]]),
    ...(t.experiments.length ? ['', 'A current experiment meets its expectation on the recorded inputs. A counterexample may be expected.',
      'For the claim, model, controls and exact result use ' + read + ' EXPERIMENT.'] : []),
    '', `${count(t.runs.length, 'run')} · ${t.review.length} to review`, ...issues(t.review)];
}

function delta(change, equal, left, right) {
  return change ? [`First difference at step ${change.step}` + (change.fields.length ? ' · ' + change.fields.join(', ') : ''),
    '  ' + left + ' · ' + step(change.left), '  ' + right + ' · ' + step(change.right)] : [equal];
}

const scope = (r) => r.selection ? [r.selection.notice] : [];

const gap = (g) => [g.theory && theoryLabel(g.theory), g.root, g.kind, g.id].filter(Boolean).join(' · ') + '\n    ' + g.message;
const otherGaps = (t) => (t.gaps ?? []).filter((g) => g.kind !== 'boundary').map(gap);

function changes(r, cli) {
  const context = r.change && (r.change.commit ? 'Git changes since ' + r.change.base + ' (' + r.change.commit.slice(0, 9) + ')' : 'Git before the first commit');
  const label = r.path ?? [context, count(r.files.length, 'file')].filter(Boolean).join(' · ');
  const roles = (values) => values.map((role) => role === 'source' ? 'Spock source' : role).join(', ');
  const linked = new Set(r.affected.flatMap((v) => v.checks.map((c) => [v.theory, c.root, c.id].join('\0'))));
  const uses = (row) => r.path ? [] : row.files.map((f) =>
    '    ' + f.path + (f.roles ? ' · ' + roles(f.roles) : '') + (f.effect ? ' · ' + f.effect : ''));
  return [...scope(r), `${label} · ${count(r.affected.length, 'affected experiment')} · ${count(r.findings.length, 'finding')}`,
    ...(linked.size || r.links.length ? [
      'Check links · ' + linked.size + ' through affected experiments · ' + r.links.length + ' through Intent records or tied tests',
    ] : []),
    ...(r.accounts?.length ? ['Component accounts to reconsider',
      ...r.accounts.map((a) => '  ' + a.title + ' · ' + cli + ' ' + a.kind + ' ' +
        (a.kind === 'component' ? a.id : a.component + '/' + a.id))] : []),
    ...(r.affected.length ? ['Effects if these inputs change. Brackets show the current reading. Use ' + cli + ' review for outstanding work.',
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
    ...(r.files.length && r.unused.length === r.files.length ? [`No declared dependency in the selected areas. Check the boundary with ${cli} areas.`] : []),
    ...r.affected.flatMap((v) => [`  ${theoryLabel(v.theory)} · ${v.experiment} [${v.state}] · ${roles(v.roles)} · ${v.operation} · ${v.effect}`,
      ...uses(v), ...v.findings.map((id) => '    finding ' + id), ...v.checks.map((c) => `    Linked Check · ${c.root} · ${c.id}`)]),
    ...r.findings.filter((v) => v.via.length).flatMap((v) => [`  ${theoryLabel(v.theory)} · finding ${v.id} [${v.state}] · reconsider via ${v.via.join(', ')}\n    ${v.conclusion}`, ...uses(v)]),
    ...r.links.flatMap((l) => [`  ${theoryLabel(l.theory)} · ${l.root} · ${l.check} [${l.state}] · ${l.roles.join(', ')} · ` +
          (l.roles.length === 1 && l.roles[0] === 'tied test' ? 'inspect the test and its results' : 'review the link'), ...uses(l)]),
    ...(r.declarations.length ? ['Declared inputs',
      ...(r.declarations.some((d) => d.file.endsWith('/system.json')) ?
        ['  System files and Intent references provide context. A watch or link makes a content edit affect evidence.'] : []), ...r.declarations.map((d) =>
      '  ' + (r.path ? '' : d.path + ' → ') + d.file + ' · ' + d.id + ' · ' + d.field)] : []),
    ...(!r.path && r.unused.length ? [`No declared dependency for ${count(r.unused.length, 'file')}`,
      ...r.unused.slice(0, 8).map((path) => '  ' + JSON.stringify(path)), ...(r.unused.length > 8 ? ['  See unused in --json for all paths.'] : [])] : []),
    ...r.unresolved.map((u) => `  Incomplete · ${theoryLabel(u.theory)} · ${u.experiment} · ${u.reason}`), ...issues(r.issues)];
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
  const groups = shared.flatMap(({ theory, experiments, reasons, recorders = [] }) => {
    const entries = work.filter((item) => item.theory === theory && item.kind === 'experiment' && experiments.includes(item.id));
    entries.forEach((entry) => covered.add(entry));
    return [theoryLabel(theory) + '  Shared change [review] · ' + experiments.join(', '),
      ...reasons.map((reason) => '    ' + indent(reason)),
      ...new Set(entries.map((entry) => '    ' + entry.action)),
      '    Start with · ' + cli + ' read ' + selector(theory) + ' ' + experiments[0],
      ...entries.filter((entry) => recorders.includes(entry.id)).map((entry) => '    ' + entry.command),
      '    If one reason covers the experiments you reviewed, name them together.',
      '    ' + cli + ' confirm ' + selector(theory) + ' experiment ' + experiments.join(' ') + ' --because TEXT'];
  });
  return [...groups, ...issues(work.filter((entry) => !covered.has(entry)))];
}

function lines(cmd, r, cli = commandAt(), selection, selector) {
  switch (cmd) {
    case 'component': case 'behaviours': case 'behaviour': case 'claims': case 'claim':
      return [...scope(r), ...accountLines(cmd, r, cli, selector, selection.details),
        ...(r.issues?.length && !selection.details ?
          ['', 'Some records need review. Connections may be missing. See ' + cli + ' review.'] : issues(r.issues))];
    case 'context': {
      if (r.saved) return ['Saved Intent context for ' + r.name + ' in ' + r.source];
      const words = (label, value) => ['  ' + label + ' · ' + (value.claim ?? value.title) + ' · ' + value.path,
        ...[value.summary, value.holdsWhen && 'Holds when · ' + value.holdsWhen, value.failsWhen && 'Fails when · ' + value.failsWhen,
          value.limits && 'Limits · ' + value.limits].filter(Boolean).map((v) => '    ' + v)];
      return [r.name, ...r.references.flatMap((v) => ['', v.owner + ' · ' + v.relationship + ' · ' + v.root + ' · ' + v.record +
        (v.check ? ':' + v.check : '') + ' [' + v.state + ']',
        ...(v.saved && v.current && v.saved.local !== v.current.local ? ['  The local account changed.'] : []),
        ...(v.saved && v.state !== 'current' ? words('Saved', v.saved) : []),
        ...(v.current ? words('Current', v.current) : [v.error])]),
        ...(!r.references.length ? ['No Intent references.'] : [])];
    }
    case 'system': return [...scope(r), ...systemLines(r, cli, selector), ...issues(r.issues)];
    case 'index': return [(r.file ?? 'In memory') + ' · schema ' + r.format + ' · ' + r.state,
      ...(r.reason ? [r.reason] : []),
      [...(r.counts.participants ? [count(r.counts.participants, 'participant'), count(r.counts.interactions, 'interaction')] : []),
        ...(r.counts.accounts ? [count(r.counts.behaviours, 'behaviour'), count(r.counts.claims, 'claim')] : []),
        count(r.counts.theories, 'theory', 'theories'), count(r.counts.models, 'model'),
        count(r.counts.experiments, 'experiment'), count(r.counts.findings, 'finding'),
        count(r.counts.check_links, 'Check link'), count(r.counts.meanings, 'meaning'), count(r.counts.files, 'file')].join(' · '),
      ...issues(r.issues), ...r.unresolved.map((u) => theoryLabel(u.theory) + ' · ' + u.reason)];
    case 'view': return [...scope(r), ...directoryLines(r, cli, selection.browse, selector),
      ...(r.page === 'review' && !r.tree ? [] : issues(r.issues))];
    case 'map': return [...scope(r),
      ...(!r.theories.length && !r.issues.length ? [`No theories here. Use ${cli} areas to check the boundary.`] : []),
      ...r.theories.flatMap((t) => mapLines(t, cli, selector)), ...issues(r.issues),
    ];
    case 'gaps': return [...scope(r), ...r.gaps.map(gap), ...issues(r.issues),
      ...(!r.gaps.length && !r.issues.length ? [r.theories ? 'No gaps of these kinds in the selected theories.' : 'No theories selected.'] : []),
      ...(r.outside ? ['', 'Outside the declared theories', ...r.outside.map((p) => '  ' + p.kind + ' · ' + p.id + ' · ' + p.title),
        'Follow an entry · ' + cli + ' system ' + r.outside[0].id, ''] : []),
      'A gap can be intentional. This list cannot establish coverage.'];
    case 'version': return [r.version];
    case 'help': case 'guide': return [r.text.trimEnd()];
    case 'root': return ['Created forma/view.json in ' + r.root + (r.view.title ? ' · ' + r.view.title : '')];
    case 'areas': return ['Project · ' + r.root, ...(r.areas.length
      ? r.areas.flatMap((a) => [a.area, ...a.theories.map((k) => '  ' + theoryLabel(k))])
      : [`No theories here. Try ${cli} init delivery --example.`])];
    case 'init': return [
      'Project · ' + r.root,
      ...(r.sharedArea ? ['Shared area · ' + r.sharedArea + ' · For an independent project, use forma root in its directory.'] : []),
      `Created ${r.theory}/theory.json`,
      ...(r.sameName ? ['This name is also used by ' + r.sameName.join(', ') + '. Use the full path across areas.'] : []),
      `${cli} read ${selector(r.theory)}`,
    ];
    case 'review': return r.work.length ? reviewLines(r, cli, selector) : [r.theories
      ? `No outstanding review across ${count(r.theories, 'theory', 'theories')}.`
      : `No theories selected. Check the project boundary with ${cli} areas.`];
    case 'keep': return ['Kept ' + r.id + ' as a contrast · ' + r.because];
    case 'runs': case 'prune': return [
      theoryLabel(r.theory) + ' · ' + count(r.retained.length, 'retained run'), ...issues(r.unmatched),
      ...r.retained.flatMap((v) => [v.id + ' · ' + v.at + ' · ' + v.results.map((a) => a.id + ' ' + a.outcome).join(' · '),
        ...v.reasons.map((why) => '    ' + why)]),
      ...(r.removable ? ['', (r.applied ? 'Removed' : 'Eligible for removal') + ' · ' + removalCount(r.removable),
        ...r.removable.flatMap((v) => ['  runs/' + v.id + '.json' + (v.keep ? ' · ' + v.keep : ''),
          '    ' + v.at + ' · ' + v.results.map((a) => a.id + ' ' + a.outcome).join(' · '),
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
    case 'run': case 'trial': return run(r);
    case 'observe': return r.ndjson ? [r.ndjson.trimEnd()] : [
      ...r.recordings.flatMap((v) => [
        `${v.id} · ${count(v.steps, 'fresh observation')} · ${v.path}`,
        ...(v.missing.length ? ['Missing required fields · ' + v.missing.join(', ')] : []),
        ...(!v.saved ? ['No recording on disk.'] : v.problem ? [v.problem] :
          delta(v.difference, 'Fresh observations agree with the file.', 'Saved', 'Fresh')),
      ]),
      ...(r.recordings.length === 2 ? ['', 'Fresh recordings · ' + r.recordings.map((v) => v.id).join(' and '),
        ...delta(r.firstDifference, 'These fresh observations agree.', r.recordings[0].id, r.recordings[1].id)] : []),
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
      ...(r.identical && r.recordedOutcome === 'diverges' ? ['The driver repeated the saved replies from a disagreement.'] : []),
      ...r.inputChanges.map((name) => '  Changed since recording · ' + name),
      'Replay compares driver replies only. It leaves the run and its review unchanged.',
      ...r.changes.map((c) => `  ${c.episode}.${c.step}  ${modelText(c.recorded)} → ${modelText(c.actual)}`)];
    case 'compare': return [
      ...[r.left, r.right].flatMap((v) => [`${theoryLabel(v.theory)} · ${v.id} @ ${v.run}  ${v.outcome}`,
        ...(v.path ? ['  Path ' + v.path.index + ' of ' + v.histories.length + ' · ' + v.path.label] : []),
        ...(v.path?.loop ? ['  Loop to step ' + v.path.loop.to + ' via ' + v.path.loop.action] : []),
        '  ' + v.detail, ...peak(v.peakCandidates).map((label) => '  ' + label), '  ' + v.scope, ...v.limits.map((l) => '  Limit · ' + l)]),
      'Changes · ' + (r.changes.join(', ') || 'none'),
      ...requestLines(r.requests),
      ...(r.requests && r.firstDifference?.step === r.requests.shared + 1 &&
        r.requests.shared === Math.min(r.requests.left, r.requests.right) ?
        ['The recorded replies agree through step ' + r.requests.shared + '.'] : []),
      ...(r.requests && r.left.outcome !== r.right.outcome ?
        ['This comparison follows the recorded replies. The two models can judge those replies differently.'] : []),
      ...(r.loopChanged ? ['The paths differ in how they loop.'] : []),
      ...(!r.comparable ? ['At least one answer has no recorded history.'] : r.firstDifference ?
        ['First difference at step ' + r.firstDifference.step, '  ' + step(r.firstDifference.left), '  ' + step(r.firstDifference.right)] :
        [r.loopChanged || r.requests?.leftPaths ? 'The displayed actions and states agree.' : 'These recorded steps agree.'])];
    case 'impact': return changes(r, cli);
    case 'subject': return [r.subject, ...(!r.meanings.length ?
      ['No declared meaning here. Use ' + cli + ' view subjects for vocabulary or ' + cli + ' checks for Intent Checks.'] : []),
      ...r.meanings.flatMap((s) => [`  ${theoryLabel(s.theory)} · ${s.meaning}`,
      ...(s.refersTo ? ['    ' + (s.refersTo.includes(':') ?
        s.refersTo + ' · ' + cli + ' component ' + s.refersTo.split('/')[0] : 'Component claim · ' + cli + ' claim ' + s.refersTo)] : []),
      ...(s.failsWhen ? ['    Fails when ' + s.failsWhen] : []), ...(s.experiments.length ? ['    ' + s.experiments.join(', ')] : []),
      ...s.consumers.map((c) => '    Used in ' + theoryLabel(c.theory) + ' · ' + c.experiments.join(', '))]),
      ...r.unresolved.map((u) => `  Incomplete · ${theoryLabel(u.theory)} · ${u.experiment} · ${u.reason}`), ...issues(r.issues)];
    case 'confirm': return r.reviews ?
      [...r.reviews.map((v) => `Confirmed ${v.theory}/${v.kind}/${v.id}.json`), r.reviews[0].because] :
      [`Confirmed ${r.theory}/${r.kind}/${r.id}.json`, (r.confirmation ?? r).because, ...compared(r.confirmation ?? r)];
    case 'find': return [`Saved ${r.theory}/findings/${r.id}.json`, r.conclusion, 'Reopen · ' + r.reopen];
    case 'propose': return [r.markdown.trimEnd()];
    case 'link': {
      const { removedExperiments = [], removedDependencies = [], previousLimit } = selection.linkChange ?? {};
      return [`Linked ${r.root} · ${r.check} to ${r.pins.map((p) => p.id).join(', ')} in ${theoryLabel(r.theory)}.`,
        r.because, 'Limit · ' + r.limits,
        ...(previousLimit ? ['Previous limit · ' + previousLimit] : []),
        ...(removedExperiments.length ? ['Experiments no longer linked · ' + removedExperiments.join(', ')] : []),
        ...(removedDependencies.length ? ['Dependencies removed · ' + removedDependencies.join(', ')] : [])];
    }
    case 'unlink': return ['Removed the link to ' + r.root + ' · ' + r.removed + ' from ' + theoryLabel(r.theory) + '.'];
    case 'checks': return selection.browse === 'checks' ?
      [...checkOverview(r, cli, selection.area), ...otherCollections(r), ...issues(r.issues)] :
      [`${count(r.checks.length, 'Check')} in ${r.root}`, ...r.checks.flatMap((c) => [
      `${c.check.id}  ${c.check.claim}`, ...toAccounts(c, cli), ...c.links.map((l) => `  ${theoryLabel(l.theory)} [${l.state}] · ${l.experiments.map((q) => q.id).join(', ')}`)]), ...otherCollections(r), ...issues(r.issues)];
    case 'handoff':
      if (r.check) return [...checkOrigin(r), ...toAccounts(r, cli), ...r.links.flatMap((l) => [
        `${theoryLabel(l.theory)} · ${l.state}`, l.because, 'Limit · ' + l.limits, ...dependencies(l), ...l.experiments.flatMap(handover), ...conditions(l.experiments, l.theory), ...otherGaps(l),
        ...l.findings.flatMap((f) => [`${f.id} [${f.state}] ${f.conclusion}`, ...sources(f, selector)]), ...l.reasons,
        ...contrastLines(l.contrasts, cli + ' read ' + selector(l.theory))]), ...otherCollections(r), ...issues(r.issues), r.next];
      return [theoryLabel(r.theory), r.title, ...r.findings.flatMap((f) => ['', f.id + ' [' + f.state + '] ' + f.conclusion,
        f.because, ...judgements(f, cli), ...note(f), ...sources(f, selector), 'Reopen · ' + f.reopen, 'Evidence · ' + f.evidence.map(cited).join(' · ')]),
        ...r.premises.map((p) => `${p.id} · ${p.meaning}`), ...r.experiments.flatMap(handover), ...conditions(r.experiments, r.theory), ...otherGaps(r),
        ...contrastLines(r.contrasts, cli + ' read ' + selector(r.theory)),
        ...connections(r.checks), ...issues(r.review), r.next];
    default: throw new Error('No text view for ' + cmd);
  }
}

export function print(cmd, result, selection = {}) {
  const shown = result.kind && selection.theory ? { ...result, theory: selection.theory } : result;
  const selector = (key) => theoryArgument(key, selection.namesInAreas);
  const output = lines(cmd, shown, selection.invocation, selection, selector);
  const warnings = result.warnings ?? result.view?.warnings;
  if (warnings) output.unshift(...warnings, '');
  if (cmd === 'review' && !result.work.length && selection.gaps) {
    const area = selection.area ? ' --area=' + shellArgument(selection.area) : '';
    const theory = selection.theory ? ' ' + selector(selection.theory) : '';
    output.push(count(selection.gaps, 'gap') + ' in the argument · ' + selection.invocation + area + ' gaps' + theory);
  }
  return output.join('\n') + '\n';
}


function systemLines({ participants, interactions, title, focus, theories, account }, cli, selector) {
  const branches = Map.groupBy(participants, (p) => p.within);
  const size = (p) => p.theories.length ? count(p.theories.length, 'theory', 'theories') : 'no theory here';
  const label = (p) => p.id + ' · ' + p.name + ' · ' + size(p);
  if (!focus) {
    if (!participants.length) return ['No participants declared here. See ' + cli + ' guide system.'];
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
  const state = (q) => [q.represents, reportedOutcome(q), q.state !== 'current' && q.state,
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
  return [
    ...scope(t), t.title, [model.id, model.role, model.represents].filter(Boolean).join(' · '),
    model.meaning, theory + '/' + model.file,
    ...sections([
      ['About', [...t.participants.map((p) => p.name + ' · ' + p.id),
        ...t.interactions.map((i) => i.from + ' → ' + i.to + ' · ' + i.title + ' · ' + i.id)]],
      ['Vocabulary', t.subjects.map((s) => (s.theory === theory ? '' : theoryLabel(s.theory) + ' · ') +
        s.id + ' · ' + s.meaning)],
      ['Imports', model.imports.map(modelRoute)],
      ['Imported by', t.importedBy.map(modelRoute)],
      ['Analysis', experiments.filter((q) => q.group === 'analysis').map((q) => name(q) + ' · ' + q.statement)],
      ['Refinements from this model', experiments.filter((q) => q.refinement).map(refine)],
      ['Refinements to this model', t.incoming.map(refine)],
      ['Conformance', observations.map((q) => name(q) + ' · ' + (q.operation === 'trace' ? 'recording' : 'driver') +
        (q.observation.program ? ' of ' + q.observation.program : ''))],
      ['Findings citing these experiments', t.findings.map((f) => '[' + f.state + '] ' + f.conclusion +
        '\n    ' + read(theory) + ' --finding ' + f.id)],
      ['Intent Checks', t.links.map((l) => (l.root === '.' ? '' : l.root + ' · ') + l.check + ' [' + l.state + ']')],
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
  const result = (q) => [q.represents, q.outcome, q.state !== 'current' && q.state,
    q.run && 'run ' + q.run, q.recordedAt && 'recorded at ' + q.recordedAt].filter(Boolean).join(' · ');
  const read = cli + ' read ' + selector(t.key);
  const groups = [
    ['Intent Checks', t.links.map((l) => (l.root === '.' ? '' : l.root + ' · ') +
      l.check + ' → ' + l.experiments.join(', ') + ' [' + l.state + ']')],
    ['Models', t.models.map((m) => [m.id, m.role, m.represents, m.file].filter(Boolean).join(' · ') +
      (m.imports.length ? ' · imports ' + m.imports.map(local).join(', ') : '') + '\n    ' + m.meaning)],
    ['Transitions', t.transitions.map((v) => v.from + ' → ' + v.to + ' · ' + v.action + (v.when ? ' · ' + v.when : ''))],
    ['Analysis', t.experiments.filter((q) => q.group === 'analysis').map((q) =>
      q.id + ' · ' + modelTarget(q) + ' [' + result(q) + ']' +
      (q.control ? ' · ' + q.control.kind + ' for ' + q.control.for : '') + ' · ' + q.statement)],
    ['Refinements', t.experiments.filter((q) => q.refinement).map((q) =>
      q.id + ' · ' + modelTarget(q) + ' → ' + local(q.refinement.against) + ' · spec ' +
      q.refinement.spec + ' via ' + q.refinement.via + ' [' + result(q) + ']\n    Preserves · ' +
      q.refinement.preserves + '\n    Hides · ' + q.refinement.hides + boundary(q))],
    ['Conformance', t.experiments.filter((q) => q.observation).map((q) =>
      q.id + ' · ' + modelTarget(q) + ' ↔ ' + (q.operation === 'trace' ? 'recording' : 'driver') +
      (q.observation.program ? ' of ' + q.observation.program : '') + ' [' + result(q) + '] · ' + q.statement +
      coverage({ peakCandidates: q.observation.peakCandidates }))],
    ['Findings', t.findings.map((f) => f.id + ' [' + f.state + '] · ' + f.conclusion +
      '\n    ' + f.evidence.map(cited).join(' · ') + sources(f, selector).map((s) => '\n  ' + s).join('') +
      '\n    ' + read + ' --finding ' + f.id)],
    ['Left open', otherGaps(t)],
  ];
  const example = t.experiments.find((q) => q.outcome === 'diverges') ?? t.experiments[0];
  return [theoryLabel(t.key), t.title, ...(t.about ? ['About · ' + t.about.join(', ')] : []), ...(t.context ? [t.context] : []),
    ...sections(groups),
    ...(t.review.length ? ['', t.review.length + ' to review · ' + cli + ' review ' + selector(t.key)] : []),
    '', ...(example ? ['Follow one experiment · ' + read + ' ' + example.id] : []),
    'Read the scope and limits · ' + read, ''];
}
