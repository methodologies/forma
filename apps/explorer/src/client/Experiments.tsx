import type { Answer, Outline, Experiment, Sheet, Theory } from '../domain/reading.ts';
import { asRun, evidenceKind, representation } from '../domain/system.ts';
import { Filters, ids as visibleIDs, sections, visible } from './Filters.tsx';
import { Topics } from './components/links.tsx';
import { HistoryPanel, useAddress } from './History.tsx';
import { Empty, Evidence, Fold, Label, Missing, NextStep, Notices, Raw, ReviewNote, Rule, RunSelect, State, To, optionsFor, selection } from './primitives.tsx';
import { modelAt, experimentAt, type Go, type Route } from './route.ts';

function Conditions({ q }: { q: Experiment | Answer['input']['experiment'] }) {
  return <dl>
    <Label title="Scope">{q.scope}</Label>
    {q.assumptions?.length ? <Label title="Assumes">{q.assumptions.map((s, i) => <p key={i}>{s}</p>)}</Label> : null}
    <Label title="Left open">{q.limits.map((s, i) => <p key={i}>{s}</p>)}</Label>
    {q.observes && <Label title="Required fields"><code>{q.observes.join(', ')}</code></Label>}
    {q.recorder && <Label title="Recorder"><code>{q.recorder.entry}</code>
      {q.recorder.args?.map((arg, i) => <span key={i}> <code>{arg}</code></span>)}</Label>}
    {q.driver && <Label title="Driver"><code>{q.driver}</code></Label>}
    {q.trace && <Label title="Recorded in"><code>{q.trace}</code></Label>}
    {q.watch?.length ? <Label title="Watch">{q.watch.map((v) => <code className="path" key={v}>{v}</code>)}</Label> : null}
  </dl>;
}

// A confirmation can concern a premise alone. Keep the original
// statement over the result, and put only revised wording beside it.
function Confirmed({ q, saved }: { q: Experiment; saved: Answer['input']['experiment'] }) {
  const differs = (key: keyof typeof saved & keyof Experiment) => JSON.stringify(q[key]) !== JSON.stringify(saved[key]);
  const scope = ['scope', 'assumptions', 'limits', 'recorder', 'watch', 'trace'] as const;
  return <section className="reviewed">
    <ReviewNote item={q} />
    {differs('statement') && <><h3>Current statement</h3><p>{q.statement}</p></>}
    {scope.some(differs) && <Fold title="Current scope and inputs"><Conditions q={q} /></Fold>}
    {q.refinement && differs('refinement') && <>
      <h3>Current interpretation of the mapping</h3>
      <dl>
        <Label title="Preserves">{q.refinement.preserves}</Label>
        <Label title="Hides">{q.refinement.hides}</Label>
      </dl>
    </>}
  </section>;
}

function Basis({ t, a }: { t: Theory; a: Answer }) {
  return <>
    <Rule>Scope of this result</Rule>
    <Conditions q={a.input.experiment} />
    <dl>
      {a.config && <Label title="Replay settings">
        <code>{a.config.runtime}</code> · arguments <code>{JSON.stringify(a.config.args)}</code>
        <p>Replay sends the saved requests to the current driver with these recorded settings.</p>
        {a.config.runtime === 'exec' && <p>For compiled code, check that the executable includes the source changes.</p>}
      </Label>}
      {a.properties?.map((p, i) => <Label key={i} title={p.kind}><code>{p.name}</code></Label>)}
      {a.fairness?.map((f, i) => <Label key={'fair' + i} title={f.kind + ' fairness'}><code>{f.action}</code></Label>)}
    </dl>
    {a.input.subjects.map((s) => <section className="premise" key={s.theory + '/' + s.id}>
      <h3 className="eyeline">{s.id}</h3><p>{s.meaning}</p>
      {s.failsWhen && <p><strong>Reconsider if</strong> {s.failsWhen}</p>}
      <To to={{ theory: s.theory ?? t.key, view: 'models', subject: s.id }}>Current meaning</To>
    </section>)}
    <Fold title={'Source as run · ' + a.input.models.length + (a.input.models.length === 1 ? ' file' : ' files')}>
      {a.input.models.map((m) => <div key={m.ref ?? m.file}>
        <h4>{m.path ?? m.file}</h4>
        <pre tabIndex={0} className="source">{m.source}</pre>
      </div>)}
      {a.input.trace && <><h4>{a.input.trace.path}</h4><pre tabIndex={0} className="source">{a.input.trace.source}</pre></>}
      {a.input.driver && <p className="caption">Driver SHA-256 · <code>{a.input.driver.path}</code> · {a.input.driver.hash}</p>}
      {a.input.watched.map((w) => <p className="caption" key={w.path}><code>{w.path}</code> · {w.hash}</p>)}
    </Fold>
    <Raw title={'Spock ' + a.version + ' · native report'} value={a.native} />
  </>;
}

function Result({ a, t, current, route, go }: {
  a: Answer; t: Theory; current: boolean; route: Route; go: Go;
}) {
  const ref = a.input.experiment.refinement;
  const { name, represents } = asRun(a);
  const hasSteps = !!(a.input.trace || a.episodes?.length || a.native.witnesses?.length ||
    Array.isArray(a.native.trace) && a.native.trace.length);
  useAddress(!hasSteps ? route : undefined, go);
  return <>
    <div className="answer">
      <div className="row">
        <div><State state={a.outcome} /> · {a.asExpected ? 'as expected at recording' : 'expected ' + a.expected + ' at recording'}
          {!current && <> · <State state="stale">historical</State></>}</div>
        <To to={{ theory: t.key, view: 'compare', experiment: a.id, run: route.run, path: route.path }}>Compare run</To>
      </div>
      <p>{a.detail}</p>
      <p className="basisLabel">
        <strong>{evidenceKind(a.input.experiment.operation)}</strong>{name && <> · {name}</>}
        {represents && <> · {representation[represents]} model</>}
      </p>
      {a.input.trace && a.native.most !== undefined && <p>Peak candidate states at a step · {a.native.most}</p>}
      {a.input.trace && <p className="caption">Spock checked a saved recording without running the software.
        {(a.native.most ?? 0) > 1 && ' More than one model state fits at least one step. The report shows one possible path.'}</p>}
      {a.episodes?.some((e) => e.length) && <p className="caption">Spock sent requests through the driver. The replies cover the sampled histories and observed fields.</p>}
    </div>
    {ref && <dl>
      <Label title="Mapping"><code>{a.input.mapping}</code></Label>
      <Label title="Preserves">{ref.preserves}</Label>
      <Label title="Hides">{ref.hides}</Label>
    </dl>}
    <HistoryPanel answer={a} route={route} go={go} />
    <Basis t={t} a={a} />
  </>;
}

const groups = ['analysis', 'refinements', 'conformance'];
export type Reading = { t: Theory; sheet: Sheet; route: Route; go: Go };

function Index({ t, outline, active, keep, route }: Reading & { outline: Outline; active?: string; keep: Set<string> }) {
  const ids = optionsFor(t).filter((id) => keep.has(id));
  const target = (id: string, run?: string) => ({ ...experimentAt(t.key, id, run), part: route.part, filter: route.filter, group: route.group });
  const archived = ids.filter((id) => !t.experiments.some((q) => q.id === id));
  return <nav className="experimentList" aria-label="Experiments">
    <div className="experimentIndex" data-scroll="">
      {groups.map((group) => {
        const items = outline.experiments.filter((q) => q.group === group && keep.has(q.id));
        return items.length > 0 && <div key={group}>
          <h2 className="eyeline">{group}</h2>
          {items.map((q) => <To key={q.id} className="experimentRef" current={q.id === active} to={target(q.id, q.run)}>
            <span>{q.id}</span>
            <span>{q.control?.kind === 'fault' ? 'fault' : q.operation} · {q.state === 'current' ? q.outcome?.replaceAll('-', ' ') : q.state}</span>
          </To>)}
        </div>;
      })}
      {!!archived.length && <div><h2 className="eyeline">Archived</h2>{archived.map((id) =>
        <To key={id} className="experimentRef" current={id === active} to={target(id)}>{id}</To>)}</div>}
    </div>
  </nav>;
}

export function ExperimentReading({ t, route, go, sheet }: Reading) {
  const { q, id, answer, runs, run, ambiguous } = selection(t, route.experiment, route.run);
  const key = t.key;
  if (!id || (!q && !runs.length)) return <Missing item="Experiment" to={{ theory: key, view: 'experiments' }}>Choose another experiment</Missing>;
  const active = q?.run === run?.id && !!q;
  const show = answer?.input.experiment ?? q;
  const premise = answer ? asRun(answer).represents : q?.represents;
  const label = premise === 'alternative' ? 'Alternative prediction' :
    premise === 'fault' ? 'Deliberate fault' : premise === 'proposal' ? 'Proposed behaviour' : 'Under test';
  const controls = t.experiments.filter((v) => v.control?.for === id);
  const work = t.review.find((w) => w.kind === 'experiment' && w.id === id);
  const links = t.links.filter((l) => l.pins.some((p) => p.id === id));
  const uses = t.findings.filter((f) => f.pins.some((p) => p.id === id && p.run === run?.id && p.available));
  return <article className="experiment">
    <div className="row">
      <span className="eyeline">{label} · {id}{show && ' · ' + show.operation + ' · target ' + show.target}</span>
      {!!runs.length && <RunSelect runs={runs} run={run} q={q} select={(run) => go({ ...experimentAt(key, id, run), part: route.part, filter: route.filter, group: route.group })} />}
    </div>
    {ambiguous && <p className="notice">Parallel runs answer this experiment. Choose a run by name.</p>}
    {route.run !== undefined && !answer ? <Missing item="Run" to={experimentAt(key, id)}>Read the experiment</Missing> : show && <>
      <h2>{show.statement}</h2>
      {q && <Topics system={sheet.system} scope={q.account} id={t.key + '/' + id} />}
      {show.control && <p className="asideText">Named {show.control.kind} <code>{show.control.name}</code> for{' '}
        <To to={experimentAt(key, show.control.for)}>{show.control.for}</To></p>}
      {q ? <Notices reasons={q.reasons} /> : <p className="notice">This experiment is archived.</p>}
      {q?.boundary && (active || !answer) && <aside className="notice boundary">
        <strong>Check the boundary</strong>
        <p>{q.boundary.message}</p>
        {q.boundary.theory === t.key ? q.boundary.next.map((v) =>
          <span key={v.id}><To to={experimentAt(t.key, v.id)}>{v.id}</To>{' '}</span>) : <code>{q.boundary.path}</code>}
      </aside>}
      {q && run && q.previous === run.id && q.sourceChanges?.map((edit) =>
        <section className="firstChange" key={edit.ref}>
          <h3>First source change since run {run.id}</h3>
          <p><To to={{ ...modelAt(edit.ref), line: String(edit.line) }}>{edit.path} · line {edit.line}</To></p>
          {edit.path !== edit.previousPath && <p>Previously <code>{edit.previousPath}</code></p>}
          <dl>
            <Label title="As run"><code>{JSON.stringify(edit.before)}</code></Label>
            <Label title="Current"><code>{JSON.stringify(edit.after)}</code></Label>
          </dl>
        </section>)}
      {q && active && q.state !== 'current' && <p className="notice">Current experiment · <State state={q.state} /></p>}
      {answer && active && work && <NextStep work={work} />}
      {q && (!active || q.state === 'review') && answer && <Fold title="Current statement and scope">
        <p>{q.statement}</p><Conditions q={q} />
      </Fold>}
      {answer && run ? <>
        <Result a={answer} t={t} current={active} route={{ ...route, experiment: id, run: run.id }} go={go} />
        {q && active && q.confirmation && <Confirmed q={q} saved={answer.input.experiment} />}
        {q && (active || q.previous === run.id) && q.descriptionChanges?.map((edit) =>
          <Fold key={edit.ref} title={'Changed model description · ' + edit.ref.split('#').at(-1)} id={'description-' + edit.ref}>
            <To to={modelAt(edit.ref)}>Current model · {edit.ref}</To>
            <dl>
              <Label title="At the time of the run">{edit.before}</Label>
              <Label title="Today">{edit.after}</Label>
            </dl>
          </Fold>)}
        {answer.input.models[0]?.theory && answer.input.models[0].theory !== t.key &&
          <p className="caption">Theory at the time of this run · <code>{answer.input.models[0].theory}</code></p>}
        <p className="caption">Recorded {run.at.slice(0, 19).replace('T', ' ')} UTC · Forma {run.build} · <code>{t.key}/runs/{run.id}.json</code></p>
      </> : q && <>
        {work && <NextStep work={work} />}
        <Conditions q={q} />
      </>}
      {q && <p className="caption">Current definition · <To to={{ view: 'files', file: q.definition }}>{q.definition}</To> · <To to={{ theory: key, view: 'models', model: q.model }}>Current model</To></p>}
      {controls.length > 0 && <><h3>Controls for this experiment</h3>
        {controls.map((c) => <Evidence key={c.id} theory={key} id={c.id} run={c.run} outcome={c.outcome}>{c.statement}</Evidence>)}</>}
      {uses.length > 0 && <><h3>Findings that cite this answer</h3>
        {uses.map((f) => <p key={f.id}><To to={{ theory: key, view: 'findings', finding: f.id }}>{f.conclusion}</To>
          {f.state !== 'current' && ' · ' + f.state}</p>)}</>}
      {links.length > 0 && <><h3>Checks linked to the experiment</h3>
        {links.map((l) => <p key={l.id}><To to={{ theory: key, view: 'intent', link: l.id }}>{l.claim}</To> · {l.limits}</p>)}</>}
    </>}
  </article>;
}

export function Experiments(props: Reading & { outline: Outline }) {
  const { t, outline, route, go } = props;
  const entries = new Map(outline.experiments.map((q) => [q.id, q]));
  const list = sections(optionsFor(t), (id) => id, (id) => {
    const group = entries.get(id)?.group ?? 'archived';
    return group[0]!.toUpperCase() + group.slice(1);
  }, (id) => {
    const q = entries.get(id);
    return q ? [q.statement, q.scope, q.target, q.model, q.operation, q.state, q.outcome, q.control?.kind, q.control?.name,
      q.observation?.path, ...q.limits] : [];
  });
  const keep = visibleIDs(visible(list, route));
  const experiment = route.experiment ?? [...keep][0];
  const filter = (next: Route) => {
    const results = visibleIDs(visible(list, next));
    if (experiment && results.has(experiment)) return { ...next, experiment, run: route.run, path: route.path, step: route.step };
    return { ...next, experiment: [...results][0] };
  };
  const scoped = { ...route, experiment };
  return <>
    <Filters groups={list} route={scoped} go={go} label="experiments" onChange={filter} />
    {!list.length ? <Empty title="No experiments yet">
      State the behaviour to test. Add a model to <code>{t.key}/theory.json</code> and an experiment under <code>analysis/</code>. See <code>forma guide model</code>.
    </Empty> : !keep.size ? <p className="empty">No matching experiments.</p> :
      <div className="experimentLayout">
        <Index {...props} active={experiment} keep={keep} />
        <ExperimentReading {...props} route={scoped} />
      </div>}
  </>;
}
