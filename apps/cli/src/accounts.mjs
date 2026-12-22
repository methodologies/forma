// A component reading starts with the software. Native terms and
// additional details are available without changing the selected records.
import { versions } from '../../../library/src/checks/definitions.mjs';
import { cutBy, evidenceKinds, exact, origins, prediction, standing } from '../../../library/src/wording.mjs';
import { theoryLabel } from '../../../library/src/browse.mjs';
import { conditions, indent, reportedOutcome } from './summary.mjs';

const plural = { behaviour: 'behaviours', property: 'properties', assumption: 'assumptions' };
const title = { behaviours: 'Behaviours', properties: 'Properties', assumptions: 'Assumptions' };
const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

export function judgements(finding, cli) {
  return (finding.positions ?? []).map(({ relationship, ref, kind, title }) =>
    '  ' + (relationship === 'supports' ? 'Supports' : 'Challenges') + ' · ' + (title ?? ref) + ' · ' +
      (kind ? cli + ' ' + kind + ' ' + ref : 'no longer recorded'));
}

const group = (name, rows) => rows.length ? ['', name, ...rows.map((v) => '  ' + v)] : [];

function direction(f, ref) {
  if (ref && f.supports?.includes(ref)) return 'Supports';
  if (ref && f.challenges?.includes(ref)) return 'Challenges';
}

function findings(entry, ref, read, details) {
  return entry.findings.flatMap((f) => {
    const label = direction(f, ref);
    if (ref && !label && !details) return [];
    const basis = [...new Set(f.evidence.map((pin) => !pin.available ? 'Unavailable' :
      pin.operation && (evidenceKinds[pin.operation] + (pin.program ? ' · ' + pin.program : ''))).filter(Boolean))];
    return ['  ' + (label ?? 'Related finding') + (f.state !== 'current' ? ' [' + f.state + ']' : '') + ' · ' + indent(f.conclusion),
      ...(basis.length ? ['    Cites · ' + basis.join(', ')] : []),
      ...(details ? ['    Reopen · ' + indent(f.reopen)] : []), '    ' + read + ' --finding ' + f.id];
  });
}

const code = (text, limit) => {
  const rows = text.split('\n');
  return [...rows.slice(0, limit), ...(rows.length > limit ? ['… ' + count(rows.length - limit, 'more line')] : [])];
};

// The words come first. The exact version is what an engine can refute,
// so show both together, the experiments it comes from, what cut the search
// short, which turns it took for granted and which fault has already broken
// it. One text can come back with another answer, and is quoted once.
function exactly(entry) {
  const quoted = new Set();
  return versions(entry.experiments).flatMap((d) => {
    const text = quoted.has(d.text) ? undefined : d.text;
    quoted.add(text);
    return ['  ' + exact(d) + ' · ' + d.name + (d.path ? ' · ' + d.path + ':' + d.line : ''), ...(text ? code(text, 8).map((s) => '      ' + s) : []),
      '    In · ' + d.by.join(', '), ...d.conditions.map((s) => '    ' + s), '    Broken by · ' + (d.brokenBy?.join(', ') ?? 'nothing here today')];
  });
}

function related(entry, ref, cli, selector, details) {
  const read = cli + ' read ' + selector(entry.theory);
  const positions = findings(entry, ref, read, details);
  const heading = ['', entry.title, ...positions, ...(ref ? exactly(entry) : [])];
  if (!entry.experiments.length) return [...heading, '  No experiment selected. ' + read];
  if (!details) return positions.length ? heading : [...heading, '  ' + read];
  const experiments = entry.experiments.flatMap((q) => {
    const program = q.observation?.program;
    const outcome = [reportedOutcome(q), cutBy(q.restrictions), q.state !== 'current' && q.state, q.run && 'run ' + q.run].filter(Boolean).join(' · ');
    const target = [q.target, q.represents].filter(Boolean).join(' · ');
    return ['  ' + evidenceKinds[q.operation] + (program ? ' of ' + program : '') + ' · ' + q.id + ' [' + outcome + ']',
      '    ' + prediction(q) + ' · ' + indent(q.statement), '    Model · ' + target, '    ' + read + ' ' + q.id];
  });
  return [...heading, ...experiments, ...conditions(entry.experiments, entry.theory)];
}

export function participation(rows = [], cli, kind = 'behaviour') {
  return rows.map((v) => v.title + ' · ' + cli + ' ' + kind + ' ' + v.component + '/' + v.id);
}

function entries(rows, kind, cli, details = false) {
  return rows.flatMap((v) => [v.title + (v.origin ? ' · ' + origins[v.origin] : '') +
    (kind === 'behaviour' ? '' : ' · ' + (v.outside ? 'findings outside this selection' : standing(v.positions))) + ' · ' + cli + ' ' + kind + ' ' + v.ref,
  ...(details && v.failsWhen ? ['  Fails when · ' + indent(v.failsWhen)] : [])]);
}

// What a theory states for itself, with the way to its other meanings.
function stated(theories = [], kind, cli) {
  return theories.flatMap((t) => ['', 'Stated in ' + theoryLabel(t.theory), ...t[plural[kind]].flatMap((v) =>
    ['  ' + v.id + ' · ' + indent(v.statement) + ' · ' + cli + ' subject ' + kind + ':' + v.id, ...(v.failsWhen ? ['    Fails when · ' + indent(v.failsWhen)] : [])])]);
}

export function accountLines(command, r, cli, selector, details) {
  if (r.components && !r.component) {
    const kind = Object.keys(plural).find((k) => plural[k] === command);
    return [title[command], ...r.components.flatMap((c) => group(c.component.name, entries(c[command], kind, cli, true))),
      ...(r.components.length ? [] : ['No component records its ' + command + ' here. See ' + cli + ' guide accounts.']),
      ...stated(r.theories, kind, cli)];
  }
  const { id, name } = r.component;
  const intent = (entry) => {
    if (!entry.intent.length) return [];
    const changed = entry.intent.some((v) => v.state !== 'current');
    const route = cli + ' context ' + id;
    // A Check is the promise this property makes exact. Name it at once.
    const checks = entry.intent.filter((v) => v.check).map((v) =>
      v.relationship + ' · ' + v.record + ':' + v.check + ' · ' + ((v.current ?? v.saved)?.claim ?? 'unavailable') + ' [' + v.state + ']');
    if (!details) return checks.length ? group('Intent' + (changed ? ' · Review needed' : ''), checks) :
      ['', 'Intent' + (changed ? ' · Review needed' : '') + ' · ' + route];
    return [...group('Intent', entry.intent.map((v) => {
      const words = v.current ?? v.saved;
      return v.relationship + ' · ' + (words?.claim ?? words?.title ?? v.record) + ' [' + v.state + ']';
    })), '  ' + route];
  };
  const others = participation(r.structure?.participatesIn ?? r.participatesIn, cli);
  const expected = participation(r.structure?.expectedBy ?? r.expectedBy, cli, 'assumption');
  const empty = !r.responsibility && !r.behaviours?.length && !r.properties?.length && !r.assumptions?.length;
  // A folder that nobody can open holds what it holds. That is no absence.
  const hidden = r.issues?.some((v) => v.id === id) || r.closed?.some((path) => path.split('/').slice(-2).join('/') === 'forma/components');
  if (command === 'component') return [name, ...(r.responsibility ? [indent(r.responsibility)] : []),
    ...(empty ? [hidden ? 'What is recorded for it cannot be read here. See ' + cli + ' review.' :
      'No responsibility, behaviour, property or assumption is recorded for it. See ' + cli + ' guide accounts.'] : []),
    ...group('Components', r.components.map((p) => p.name + ' · ' + cli + ' component ' + p.id)),
    ...group('Behaviours', entries(r.behaviours, 'behaviour', cli)),
    ...group('Properties', entries(r.properties, 'property', cli)),
    ...group('Assumptions', entries(r.assumptions, 'assumption', cli)),
    ...(others.length > 3 ? ['', 'Related behaviours · ' + cli + ' behaviours ' + id] : group('Related behaviours', others)),
    ...group('Expected by others', expected),
    ...intent(r), '', 'Interactions and files · ' + cli + ' system ' + id];
  if (Object.values(plural).includes(command)) {
    const kind = Object.keys(plural).find((k) => plural[k] === command);
    const rows = entries(r[command], kind, cli, true);
    const nearby = command === 'behaviours' ? others : command === 'assumptions' ? expected : [];
    return [name, ...(rows.length || nearby.length ? rows.map((v) => '  ' + v) : ['No ' + command + ' recorded here. See ' + cli + ' guide accounts.']),
      ...group(command === 'behaviours' ? 'Related behaviours' : 'Expected by others', nearby), ...stated(r.theories, kind, cli)];
  }
  const entry = r[command];
  const ref = id + '/' + entry.id;
  const label = (id) => r.subjects.find((s) => s.id === id)?.title ?? id;
  const heading = [name + ' · ' + entry.title];
  const source = details ? ['', 'Declared in ' + entry.source] : ['', 'More · ' + cli + ' ' + command + ' ' + ref + ' --details'];
  const parts = () => [
    ...group('Participants', r.participants.filter((p) => p.id !== id).map((p) => p.name + ' · ' + cli + ' system ' + p.id)),
    ...group('Interactions', r.interactions.map((v) => v.title + ' · ' + cli + ' system ' + v.id))];
  if (command === 'behaviour') {
    const other = r.evidence.flatMap((t) => {
      const selected = t.findings.filter((f) => !r.properties.some((p) => direction(f, p.ref)));
      return findings({ ...t, findings: selected }, undefined, cli + ' read ' + selector(t.theory), false);
    });
    return [...heading, indent(entry.description), ...group('Properties', entries(r.properties, 'property', cli)),
      ...(details ? [...parts(),
        ...group('Transitions', (entry.transitions ?? []).map((t) =>
          label(t.from) + ' → ' + label(t.action) + ' → ' + label(t.to) + [t.when, t.effect].filter(Boolean).map((v) => '\n    ' + indent(v)).join(''))),
        ...r.evidence.flatMap((t) => related(t, undefined, cli, selector, true)),
      ] : other.length ? ['', ...other] : []), ...intent(entry), ...source];
  }
  const judged = r.evidence.some((t) => t.findings.some((f) => direction(f, ref)));
  const reliance = [...r.assumedBy.map((v) => v.title + ' · ' + cli + ' property ' + v.ref),
    ...r.assumedIn.map((t) => t.title + (t.experiments.length ? ' · ' + t.experiments.join(', ') : '') + ' · ' + cli + ' read ' + selector(t.theory))];
  const evidence = r.evidence.length ? [
    ...(!judged ? ['', 'No finding takes a position on this ' + command + ' yet.'] : []),
    ...r.evidence.flatMap((t) => related(t, ref, cli, selector, details)),
  ] : ['', command === 'assumption' ? 'No experiment here examines this assumption.' : 'No investigation refers to this property.'];
  if (command === 'assumption') return [...heading, indent(entry.statement), 'Fails when · ' + indent(entry.failsWhen),
    ...(entry.rationale ? [indent(entry.rationale)] : []), ...parts(),
    ...group('Would follow from', entries(r.supportedBy, 'property', cli)),
    ...group('Assumed by', reliance), ...evidence, ...intent(entry), ...source];
  return [...heading, origins[entry.origin] + ' · ' + indent(entry.statement),
    ...(entry.rationale ? [indent(entry.rationale)] : []), ...group(r.behaviours.length > 1 ? 'Behaviours' : 'Behaviour', entries(r.behaviours, 'behaviour', cli)),
    ...group('Assumes', r.assumes.flatMap((v) => entries([v], v.kind, cli, true))),
    ...evidence, ...group('Assumed by', reliance), ...intent(entry), ...source];
}
