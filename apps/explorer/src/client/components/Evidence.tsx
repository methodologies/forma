import { cuts, evidenceKinds, exact, prediction, reached, restriction } from '../../../../../library/src/wording.mjs';
import type { Account, Assumption, Property } from '../../domain/accounts.ts';
import { exactly } from '../../domain/argument.ts';
import type { Entry, Outline, Sheet } from '../../domain/reading.ts';
import { partName, representation } from '../../domain/system.ts';
import { theoryLabel } from '../Filters.tsx';
import { Fold, Outcome, Passage, Rule, State, To } from '../primitives.tsx';
import { experimentAt, modelAt } from '../route.ts';

type Finding = Outline['findings'][number];

export function Position({ theory, component, finding, direction }: {
  theory: string; component: string; finding: Finding; direction?: string;
}) {
  const cited = new Set(finding.evidence.map((pin) =>
    !pin.available ? 'Unavailable' : pin.operation ? evidenceKinds[pin.operation] + (pin.program ? ' · ' + pin.program : '') : 'Saved answer'));
  return <Passage className="position" margin={<>
    <h4>Cited evidence</h4>
    {Array.from(cited, (label) => <p key={label}>{label}</p>)}
  </>}>
    {(direction || finding.state !== 'current') && <div className="caption">
      {direction}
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
    <div className="caption">{evidenceKinds[q.operation]}
      {program && <> · {partName(sheet.system, program)}</>}
      {q.represents && <> · {representation[q.represents]}</>}
    </div>
    <h3><To to={experimentAt(t.key, q.id, q.run)}>{q.statement}</To></h3>
    <p className="caption">{prediction(q)} · {q.id} · <Outcome q={q} /></p>
    {cuts(q.restrictions).map((r) => <p key={r.kind + r.name}>{restriction(r)}</p>)}
    {q.control && <p>Control for {q.control.for} · {reached({ ...q, control: q.control })}</p>}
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

type Selected = { t: Outline; selected: readonly string[] };

// The finding names its own evidence. A fresh reader may have a
// different run selected for the very same experiment.
function Investigation({ t, selected, sheet, address }: Selected & { sheet: Sheet; address: string }) {
  const ids = new Set(selected);
  const targets = t.experiments.filter((q) => ids.has(q.id));
  const related = t.findings.filter((f) => !f.supports?.includes(address) && !f.challenges?.includes(address) &&
    f.evidence.some((pin) => ids.has(pin.id)));
  return <section className="investigation">
    <h3><To to={{ theory: t.key, part: address.split('/')[0] }}>{t.title}</To></h3>
    {!targets.length && <p>No experiment from this theory examines it yet.</p>}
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

// The entry says it in words. An engine can only refute the version
// written in a model, so a reader needs both to notice a difference.
function Checked({ sheet, investigations, address, noun }: { sheet: Sheet; investigations: Selected[]; address: string; noun: string }) {
  // What nothing breaks in one theory can be broken in another.
  const rows = exactly(sheet, investigations, address), several = new Set(rows.map(({ t }) => t.key)).size > 1;
  if (!rows.length) return null;
  return <>
    <Rule>As checked</Rule>
    <p className="preface asideText">Each experiment tests a version of this {noun} written in Spock. Compare it with the words above.</p>
    {rows.map(({ t, version: v, model }, i) => <Passage key={i} className="exact" margin={<>
      {v.path && <><h4>Source</h4>
        <p>{model ? <To to={{ ...modelAt(model.ref), line: String(v.line) }}>
          {v.theory && v.theory !== t.key && theoryLabel(v.theory) + '/'}{model.file} · line {v.line}</To> :
          <code>{v.path} · line {v.line}</code>}</p></>}
      <h4>In</h4>
      {v.by.map((id) => <p key={id}><To to={experimentAt(t.key, id, t.experiments.find((q) => q.id === id)?.run)}>{id}</To></p>)}
      <h4>Broken by</h4>
      {v.brokenBy ? v.brokenBy.map((id) => <p key={id}>
        <To to={experimentAt(t.key, id, t.experiments.find((q) => q.id === id)?.run)}>{id}</To></p>) :
        <p>Nothing here breaks it today.</p>}
    </>}>
      <h3 className="eyeline">{several && theoryLabel(t.key) + ' · '}{exact(v)} · {v.kinds.join(' and ')} · {v.name}</h3>
      {v.text && <pre tabIndex={0} className="source">{v.text}</pre>}
      {v.conditions.map((says) => <p className="caption" key={says}>{says}</p>)}
    </Passage>)}
  </>;
}

export function Evidence({ sheet, account, entry, noun }: {
  sheet: Sheet; account: Account; entry: Property | Assumption; noun: string;
}) {
  const address = account.component + '/' + entry.id;
  const theories = new Map(sheet.theories.map((t) => [t.key, t]));
  const investigations = entry.treatments.flatMap((v) => {
    const t = theories.get(v.theory);
    return t ? [{ t, selected: v.experiments }] : [];
  });
  const findings = investigations.flatMap(({ t }) => t.findings.flatMap((f) => {
    const direction = f.supports?.includes(address) ? 'Supports' : f.challenges?.includes(address) ? 'Challenges' : null;
    return direction ? [{ t, f, direction: direction + ' this ' + noun }] : [];
  }));
  return <>
    {findings.length ? <>
      <Rule>Findings</Rule>
      {findings.map(({ t, f, direction }) => <Position key={t.key + '#' + f.id}
        theory={t.key} component={account.component} finding={f} direction={direction} />)}
    </> : <p className="preface asideText">{investigations.length ? 'No finding takes a position on this ' + noun + ' yet.' :
      noun === 'assumption' ? 'No experiment here examines this assumption.' : 'No investigation is linked to this property here.'}</p>}
    <Checked {...{ sheet, investigations, address, noun }} />
    {!!investigations.length && <>
      <Rule>Experiments by theory</Rule>
      {investigations.map(({ t, selected }) =>
        <Investigation {...{ t, selected, sheet, address }} key={t.key} />)}
    </>}
  </>;
}
