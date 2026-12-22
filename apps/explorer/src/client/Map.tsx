import { candidates, cuts, prediction, restriction } from '../../../../library/src/wording.mjs';
import type { Entry, Outline, Sheet } from '../domain/reading.ts';
import { partName, representation } from '../domain/system.ts';
import { Evidence, Outcome, Passage, Rule, State, To } from './primitives.tsx';
import { Filters, ids, sections, theoryLabel, visible } from './Filters.tsx';
import { Topics } from './components/links.tsx';
import { modelAt, experimentAt, systemAt, type Go, type Route } from './route.ts';

const local = (key: string, name: string) => name.startsWith(key + '#') ? name.slice(key.length + 1) : theoryLabel(name);

function Statement({ t, q }: { t: Outline; q: Entry }) {
  return <div className="statement">
    <To to={experimentAt(t.key, q.id, q.run)}>{q.statement}</To>
    <div className="caption">
      {prediction(q)} · {!q.refinement && <>{q.id}{q.id !== q.target && ' · target ' + q.target} · </>}
      <Outcome q={q} />
    </div>
    {cuts(q.restrictions).map((r) => <div className="caption" key={r.kind + r.name}>{restriction(r)}</div>)}
    {t.gaps.filter((g) => ['fault', 'control'].includes(g.kind) && g.id === q.id).map((g) => <div className="caption" key={g.message}>{g.message}</div>)}
  </div>;
}

// The theory and its experiments each name what they address.
function named(t: Outline, role: 'examines' | 'assumes' | 'behaviours') {
  return [...new Set([t, ...t.experiments].flatMap((item) => item.account?.[role] ?? []))];
}

function Refinement({ t, q }: { t: Outline; q: Entry }) {
  const ref = q.refinement!;
  const localTarget = t.models.find((m) => m.ref === ref.against);
  return <Passage className="mapping" margin={<>
    <h4>Preserves</h4><p>{ref.preserves}</p>
    <h4>Hides</h4><p>{ref.hides}</p>
    {q.boundary && <>
      <h4>Check the boundary</h4>
      <p>{q.boundary.message}</p>
      <To to={modelAt(ref.against)}>{localTarget?.file ?? q.boundary.path}</To>
    </>}
  </>}>
    <div className="eyeline">Refinement · <span className="exactPath">{q.id}</span></div>
    <div className="mappingPath">
      <To to={modelAt(ref.against)}>{local(t.key, ref.against)} · spec {ref.spec}</To>
      <span className="rise">↑ via {ref.via}</span>
      <To to={modelAt(q.from)}>{q.model} · target {q.target}</To>
    </div>
    <Statement t={t} q={q} />
  </Passage>;
}

export function TheoryMap({ t, sheet, route, go }: { t: Outline; sheet: Sheet; route: Route; go: Go }) {
  const mappings = t.experiments.filter((q) => q.refinement);
  const observations = t.experiments.filter((q) => q.observation);
  const rows = [
    ...t.findings.map((f) => ({ group: 'Findings', id: 'finding/' + f.id, words: [f.conclusion, f.reopen, ...f.evidence.map((q) => q.id)] })),
    ...t.links.map((l) => ({ group: 'Intent Checks', id: 'link/' + l.id, words: [l.check, l.claim, l.because, l.limits, ...l.experiments] })),
    ...t.models.map((m) => ({ group: 'Models and analysis', id: 'model/' + m.id,
      words: [m.file, m.meaning, m.role, ...t.experiments.filter((q) => q.from === m.ref).flatMap((q) => [q.id, q.statement, q.target])] })),
    ...[...mappings, ...observations].map((q) => ({ group: q.refinement ? 'Refinement' : 'Conformance', id: q.id,
      words: [q.model, q.target, q.operation, q.statement, q.scope, q.refinement?.via, q.observation?.path, ...q.limits] })),
  ];
  const groups = sections(rows, (r) => r.id, (r) => r.group, (r) => r.words);
  const found = ids(visible(groups, route));
  const all = !route.group && !route.filter;
  const findings = t.findings.filter((f) => found.has('finding/' + f.id));
  const links = t.links.filter((l) => found.has('link/' + l.id));
  const models = t.models.filter((m) => found.has('model/' + m.id));
  const refinements = mappings.filter((q) => found.has(q.id));
  const software = observations.filter((q) => found.has(q.id));
  const claims = <>
    {links.map((l) => <p key={l.id}>
      <To to={{ theory: t.key, part: route.part, view: 'intent', link: l.id }}>{l.unavailable && 'Saved · '}{l.claim}</To>
      {l.state !== 'current' && <> · <State state={l.state} /></>}
      {t.gaps.filter((g) => g.link === l.id).map((g) => <span className="caption" key={g.id}> {g.message}</span>)}</p>)}
    {all && !links.length && <p>No Intent Check is linked here.</p>}
  </>;
  const conclusions = <>
    <h2>{findings.length ? <To to={{ theory: t.key, view: 'findings', part: route.part }}>Findings</To> : 'Findings'}</h2>
    {findings.map((f) => <p key={f.id}>
      <To to={{ theory: t.key, view: 'findings', part: route.part, finding: f.id }}>{f.conclusion}</To>
      {f.state !== 'current' && <> · <State state={f.state} /></>}
      {f.from?.map((v) => <span className="caption" key={v.theory + '#' + v.id}><br />From{' '}
        {v.visible ? <To to={{ theory: v.theory, view: 'findings', finding: v.id }}>{theoryLabel(v.theory)} · {v.id}</To> :
          <code>{v.theory}#{v.id}</code>}</span>)}</p>)}
    {all && !findings.length && <p>No finding yet.</p>}
  </>;
  return <>
    <Filters {...{ groups, route: { ...route, view: 'map' }, go }} label="map entries" />
    {all && t.context && <p className="context">{t.context}</p>}
    {all && <Topics system={sheet.system} scope={{ examines: named(t, 'examines'), assumes: named(t, 'assumes'), behaviours: named(t, 'behaviours') }} id={t.key} />}
    {!all && !found.size && <p className="empty">No matching entries.</p>}
    {all || (findings.length && links.length) ?
      <Passage className="bookends" margin={<><h3 className="eyeline">Intent Checks</h3>{claims}</>}>{conclusions}</Passage> :
      findings.length || links.length ? <section className="bookends context">
        {findings.length ? conclusions : <><h2>Intent Checks</h2>{claims}</>}
      </section> : null}
    {(all || !!models.length) && <Rule>Models and analysis</Rule>}
    {all && !t.models.length && <p className="empty">No model has been written yet.</p>}
    {models.map((m) => {
      const analysis = t.experiments.filter((q) => q.group === 'analysis' && q.from === m.ref);
      const comparisons = mappings.filter((q) => q.from === m.ref || q.refinement?.against === m.ref);
      const tests = observations.filter((q) => q.from === m.ref);
      return <Passage key={m.ref} margin={<>
        {analysis.length > 0 && <><h4>Analysis</h4>
          {analysis.map((q) => <Statement key={q.id} t={t} q={q} />)}</>}
        {comparisons.length > 0 && <><h4>Refinement</h4><span className="jumps">{comparisons.map((q) =>
          <To key={q.id} to={experimentAt(t.key, q.id, q.run)}>{q.id}</To>)}</span></>}
        {tests.length > 0 && <><h4>Conformance</h4><span className="jumps">{tests.map((q) =>
          <To key={q.id} to={experimentAt(t.key, q.id, q.run)}>{q.id}</To>)}</span></>}
        {!analysis.length && !comparisons.length && !tests.length && 'No direct experiment.'}
      </>}>
        <div className="eyeline">{m.role} · <span className="exactPath">{m.id}</span>{m.represents && ' · ' + representation[m.represents]}</div>
        <h3><To to={modelAt(m.ref)}>{m.file}</To></h3>
        <p>{m.meaning}</p>
        {t.gaps.filter((g) => (g.kind === 'refinement' || g.kind === 'conformance') && g.id === m.id)
          .map((g) => <p className="caption" key={g.kind}>{g.message}</p>)}
        {m.imports.length > 0 && <div className="caption">Imports <span className="jumps">{m.imports.map((name) =>
          <To key={name} to={modelAt(name)}>{local(t.key, name)}</To>)}</span></div>}
      </Passage>;
    })}
    {(all || !!refinements.length) && <Rule>Refinement</Rule>}
    {refinements.length ? refinements.map((q) => <Refinement key={q.id} t={t} q={q} />) :
      all && <p className="empty">No mapping between models has been declared.</p>}
    {(all || !!software.length) && <Rule>Conformance</Rule>}
    {software.length ? software.map((q) => {
      const same = mappings.filter((v) => v.from === q.from && v.target === q.target);
      return <Passage key={q.id} margin={<>
        <h4>Fields requested</h4><p><code>{q.observation!.fields.join(', ')}</code></p>
        <h4>Left open</h4>{q.limits.map((s, i) => <p key={i}>{s}</p>)}
        {same.length > 0 && <><h4>Same model and target</h4>
          {same.map(({ id, run, outcome, restrictions }) => <Evidence key={id} theory={t.key} {...{ id, run, outcome, restrictions }} />)}</>}
      </>}>
        <div className="eyeline">{q.operation === 'trace' ? 'Saved recording' : 'Drive test'} · <span className="exactPath">{q.id}</span></div>
        <h3><To to={experimentAt(t.key, q.id, q.run)}>{q.statement}</To></h3>
        {q.observation?.program && <p className="asideText">Program · <To to={systemAt(q.observation.program)}>
          {partName(sheet.system, q.observation.program)}</To>{q.represents && ' · Prediction · ' + representation[q.represents]}</p>}
        <p>{q.scope}</p>
        {q.observation?.peakCandidates !== undefined && <p className="caption">{candidates(q.observation.peakCandidates)}</p>}
        {q.observation?.recorder && <p className="caption">Recorder · <code>{q.observation.recorder.entry}</code></p>}
        <p className="caption"><To to={modelAt(q.from)}>Model {q.model} · target {q.target}</To> ↔ <To to={{ view: 'files', file: q.observation!.path }}>{q.observation!.path}</To></p>
        <p className="caption">{prediction(q)} · <Outcome q={q} /></p>
      </Passage>;
    }) : all && <p className="empty">No software observation is attached to this theory.</p>}
  </>;
}
