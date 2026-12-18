// A component reading starts with the software. Native terms and
// additional details are available without changing the selected records.
import { conditions, reportedOutcome } from './summary.mjs';

export function judgements(finding, cli) {
  const lines = [];
  for (const key of ['supports', 'challenges']) {
    for (const ref of finding[key] ?? []) lines.push('  ' + (key === 'supports' ? 'Supports' : 'Challenges') +
      ' · ' + cli + ' claim ' + ref);
  }
  return lines;
}

const group = (name, rows) => rows.length ? ['', name, ...rows.map((v) => '  ' + v)] : [];
const origin = { requirement: 'Owner requirement', observation: 'Observation', constraint: 'Design constraint', hypothesis: 'Hypothesis' };
const op = { check: 'Model check', prove: 'Model proof', trace: 'Saved recording', test: 'Drive test', refine: 'Refinement' };

function direction(f, ref) {
  if (ref && f.supports?.includes(ref)) return 'Supports';
  if (ref && f.challenges?.includes(ref)) return 'Challenges';
}

function findings(entry, ref, read, details) {
  return entry.findings.flatMap((f) => {
    const label = direction(f, ref);
    if (ref && !label && !details) return [];
    const basis = [...new Set(f.evidence.map((pin) => !pin.available ? 'Unavailable' :
      pin.operation && (op[pin.operation] + (pin.program ? ' · ' + pin.program : ''))).filter(Boolean))];
    return ['  ' + (label ?? 'Related finding') + (f.state !== 'current' ? ' [' + f.state + ']' : '') + ' · ' + f.conclusion,
      ...(basis.length ? ['    Cites · ' + basis.join(', ')] : []),
      ...(details ? ['    Reopen · ' + f.reopen] : []), '    ' + read + ' --finding ' + f.id];
  });
}

function related(entry, ref, cli, selector, details) {
  const read = cli + ' read ' + selector(entry.theory);
  const positions = findings(entry, ref, read, details);
  const heading = ['', entry.title, ...positions];
  if (!entry.experiments.length) return [...heading, '  No experiment selected. ' + read];
  if (!details) return positions.length ? heading : [...heading, '  ' + read];
  const experiments = entry.experiments.flatMap((q) => {
    const program = q.observation?.program;
    const outcome = [reportedOutcome(q), q.state !== 'current' && q.state, q.run && 'run ' + q.run].filter(Boolean).join(' · ');
    const bindings = (q.bindings ?? []).filter((b) => b.refersTo === ref);
    const target = [q.target, q.represents].filter(Boolean).join(' · ');
    return ['  ' + op[q.operation] + (program ? ' of ' + program : '') + ' · ' + q.id + ' [' + outcome + ']',
      '    ' + q.statement, '    Model · ' + target,
      ...bindings.map((b) => '    ' + b.term + ' · ' + b.file + ' · lines ' + b.lines.join(', ')),
      '    ' + read + ' ' + q.id];
  });
  return [...heading, ...experiments, ...conditions(entry.experiments, entry.theory)];
}

export function participation(rows = [], cli) {
  return rows.map((v) => v.title + ' · ' + cli + ' behaviour ' + v.component + '/' + v.id);
}

export function accountLines(command, r, cli, selector, details) {
  const { id, name } = r.component;
  const items = (kind) => r[kind + 's'].map((v) => v.title +
    (v.origin ? ' · ' + origin[v.origin] : '') + ' · ' + cli + ' ' + kind + ' ' + id + '/' + v.id);
  const intent = (entry) => {
    if (!entry.intent.length) return [];
    const changed = entry.intent.some((v) => v.state !== 'current');
    const route = cli + ' context ' + id;
    if (!details) return ['', 'Intent' + (changed ? ' · Review needed' : '') + ' · ' + route];
    return [...group('Intent', entry.intent.map((v) => {
      const words = v.current ?? v.saved;
      return v.relationship + ' · ' + (words?.claim ?? words?.title ?? v.record) + ' [' + v.state + ']';
    })), '  ' + route];
  };
  const others = participation(r.structure?.participatesIn ?? r.participatesIn, cli);
  if (command === 'component') return [name, ...(r.responsibility ? [r.responsibility] : []),
    ...group('Components', r.components.map((p) => p.name + ' · ' + cli + ' component ' + p.id)),
    ...group('Behaviours', items('behaviour')),
    ...(r.claims.length ? ['', 'Claims · ' + cli + ' claims ' + id] : []),
    ...(others.length > 3 ? ['', 'Related behaviours · ' + cli + ' behaviours ' + id] : group('Related behaviours', others)),
    ...(!r.behaviours.length && !r.components.length && !others.length ? ['No behaviours recorded here. See ' + cli + ' guide accounts.'] : []),
    ...intent(r), 'Interactions and files · ' + cli + ' system ' + id];
  if (command === 'behaviours' || command === 'claims') {
    const lines = items(command.slice(0, -1));
    return [name, ...(lines.length || others.length ? lines : ['No ' + command + ' recorded here. See ' + cli + ' guide accounts.']),
      ...group('Related behaviours', others)];
  }
  const entry = r[command];
  const ref = id + '/' + entry.id;
  const label = (id) => r.subjects.find((s) => s.id === id)?.title ?? id;
  const premises = r.subjects.filter((s) => s.id.startsWith('premise:'));
  const assumptions = [...(entry.assumptions ?? []), ...premises.map((s) => s.meaning + (s.failsWhen ? ' Fails when · ' + s.failsWhen : ''))];
  const heading = [name + ' · ' + entry.title];
  const source = details ? ['', 'Declared in ' + entry.source] : ['', 'More · ' + cli + ' ' + command + ' ' + ref + ' --details'];
  if (command === 'behaviour') {
    const other = r.evidence.flatMap((t) => {
      const selected = t.findings.filter((f) => !r.claims.some((c) => direction(f, id + '/' + c.id)));
      return findings({ ...t, findings: selected }, undefined, cli + ' read ' + selector(t.theory), false);
    });
    return [...heading, entry.description, ...group('Claims', items('claim')),
      ...(details ? [
        ...group('Participants', r.participants.filter((p) => p.id !== id).map((p) => p.name + ' · ' + cli + ' system ' + p.id)),
        ...group('Interactions', r.interactions.map((v) => v.title + ' · ' + cli + ' system ' + v.id)),
        ...group('Transitions', (entry.transitions ?? []).map((t) =>
          label(t.from) + ' → ' + label(t.action) + ' → ' + label(t.to) + [t.when, t.effect].filter(Boolean).map((v) => '\n    ' + v).join(''))),
        ...group('Assumptions', assumptions),
        ...r.evidence.flatMap((t) => related(t, undefined, cli, selector, true)),
      ] : other.length ? ['', ...other] : []), ...intent(entry), ...source];
  }
  const judged = r.evidence.some((t) => t.findings.some((f) => direction(f, ref)));
  return [...heading, origin[entry.origin] + ' · ' + entry.statement,
    ...(entry.rationale ? [entry.rationale] : []), ...group('Behaviour', items('behaviour')),
    ...group('Assumptions', assumptions),
    ...(r.evidence.length ? [
      ...(!judged ? ['', 'No finding takes a position on this claim yet.'] : []),
      ...r.evidence.flatMap((t) => related(t, ref, cli, selector, details)),
    ] : ['', 'No investigation refers to this claim.']), ...intent(entry), ...source];
}
