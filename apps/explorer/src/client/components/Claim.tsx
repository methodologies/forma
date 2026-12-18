import { origin, type Account, type Claim } from '../../domain/accounts.ts';
import type { Entry, Outline, Sheet } from '../../domain/reading.ts';
import { evidenceKind, partName, representation } from '../../domain/system.ts';
import { Fold, Outcome, Passage, Rule, State, To } from '../primitives.tsx';
import { experimentAt, topicAt } from '../route.ts';
import { Context } from './Context.tsx';

type Finding = Outline['findings'][number];

export function Position({ theory, component, finding, direction }: {
  theory: string; component: string; finding: Finding; direction?: string;
}) {
  const cited = new Set(finding.evidence.map((pin) =>
    !pin.available ? 'Unavailable' : pin.operation ? evidenceKind(pin.operation) + (pin.program ? ' · ' + pin.program : '') : 'Saved answer'));
  return <Passage className="position" margin={<>
    <h4>Cited evidence</h4>
    {Array.from(cited, (label) => <p key={label}>{label}</p>)}
  </>}>
    {(direction || finding.state !== 'current') && <div className="caption">
      {direction && direction + ' this claim'}
      {finding.state !== 'current' && <>{direction && ' · '}<State state={finding.state} /></>}
    </div>}
    <h3><To to={{ theory, part: component, view: 'findings', finding: finding.id }}>{finding.conclusion}</To></h3>
    <Fold title="When to reconsider" id={theory + '#' + finding.id}><p>{finding.reopen}</p></Fold>
  </Passage>;
}

function Experiment({ sheet, t, q, address }: { sheet: Sheet; t: Outline; q: Entry; address: string }) {
  const program = q.observation?.program;
  const bindings = q.bindings?.filter((b) => b.refersTo === address);
  return <Passage className="subjectTest" margin={<>
    <h4>Scope</h4><p>{q.scope}</p>
    {q.limits.map((v, i) => <p key={i}>{v}</p>)}
  </>}>
    <div className="caption">{evidenceKind(q.operation)}
      {program && <> · {partName(sheet.system, program)}</>}
      {q.represents && <> · {representation[q.represents]}</>}
    </div>
    <h3><To to={experimentAt(t.key, q.id, q.run)}>{q.statement}</To></h3>
    <p className="caption">{q.id} · <Outcome q={q} /></p>
    {q.control && <p>Control for {q.control.for} · {q.control.name}</p>}
    {bindings?.map((b, i) => {
      const model = t.models.find((m) => m.file === b.file);
      return <p className="jumps" key={i}><code>{b.term}</code> · {b.file}
        {model && b.lines.map((n) => <To key={n} to={{ theory: t.key, view: 'models', model: model.id,
          subject: b.subject, line: String(n) }}>line {n}</To>)}</p>;
    })}
  </Passage>;
}

const steps = [
  ['analysis', 'In the model'],
  ['refine', 'Between models'],
  ['trace', 'Saved recordings'],
  ['test', 'Driven tests'],
  ['control', 'Controls'],
] as const;

function stage(q: Entry) {
  if (q.control || q.represents === 'fault') return 'control';
  return q.operation === 'check' || q.operation === 'prove' ? 'analysis' : q.operation;
}

// The finding names its own evidence. A fresh reader may have a
// different run selected for the very same experiment.
function Investigation({ t, selected, sheet, address }: {
  t: Outline; selected: readonly string[]; sheet: Sheet; address: string;
}) {
  const ids = new Set(selected);
  const targets = t.experiments.filter((q) => ids.has(q.id));
  const related = t.findings.filter((f) => !f.supports?.includes(address) && !f.challenges?.includes(address) &&
    f.evidence.some((pin) => ids.has(pin.id)));
  return <section className="investigation">
    <h3><To to={{ theory: t.key, part: address.split('/')[0] }}>{t.title}</To></h3>
    {!targets.length && <p>No experiment from this theory currently addresses the claim.</p>}
    {steps.map(([step, label]) => {
      const entries = targets.filter((q) => stage(q) === step);
      return entries.length ? <Fold key={step} title={label} id={t.key + '/' + step}>
        {entries.map((q) => <Experiment key={q.id} {...{ sheet, t, q, address }} />)}
      </Fold> : null;
    })}
    {related.length > 0 && <Fold title="Other findings using these experiments" id={t.key + '/related'}>
      {related.map((f) => <p key={f.id}><To to={{ theory: t.key, view: 'findings', finding: f.id }}>{f.conclusion}</To>
        {f.state !== 'current' && <> · <State state={f.state} /></>}</p>)}
    </Fold>}
  </section>;
}

export function Assertion({ sheet, account, entry }: { sheet: Sheet; account: Account; entry: Claim }) {
  const address = account.component + '/' + entry.id;
  const theories = new Map(sheet.theories.map((t) => [t.key, t]));
  const investigations = entry.treatments.flatMap((v) => {
    const t = theories.get(v.theory);
    return t ? [{ t, selected: v.experiments }] : [];
  });
  const findings = investigations.flatMap(({ t }) => t.findings.flatMap((f) => {
    const direction = f.supports?.includes(address) ? 'Supports' : f.challenges?.includes(address) ? 'Challenges' : null;
    return direction ? [{ t, f, direction }] : [];
  }));
  return <>
    <Passage className="accountLead" margin={<>
      <h2 className="eyeline">{entry.behaviours.length === 1 ? 'Behaviour' : 'Behaviours'}</h2>
      {account.behaviours.filter((b) => entry.behaviours.includes(b.id)).map((b) =>
        <p key={b.id}><To to={topicAt('behaviour', account.component + '/' + b.id)}>{b.title}</To></p>)}
      <Context {...{ sheet, account, entry }} />
    </>}>
      <div className="eyeline">{origin[entry.origin]}</div>
      <p className="claim">{entry.statement}</p>
      {entry.rationale && <p>{entry.rationale}</p>}
      {entry.assumptions?.map((v, index) => <p key={index}><strong>Assumption</strong> {v}</p>)}
    </Passage>
    {findings.length ? <>
      <Rule>Findings</Rule>
      {findings.map(({ t, f, direction }) => <Position key={t.key + '#' + f.id}
        theory={t.key} component={account.component} finding={f} direction={direction} />)}
    </> : <p className="preface asideText">{investigations.length ? 'No finding takes a position on this claim yet.' :
      'No investigation is linked to this claim here.'}</p>}
    {!!investigations.length && <>
      <Rule>Experiments by theory</Rule>
      {investigations.map(({ t, selected }) =>
        <Investigation {...{ t, selected, sheet, address }} key={t.key} />)}
    </>}
  </>;
}
