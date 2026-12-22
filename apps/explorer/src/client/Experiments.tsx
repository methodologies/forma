import { useMemo } from 'react';
import { examinedBy } from '../../../../library/src/accounts/assumed.mjs';
import { checked } from '../../../../library/src/checks/definitions.mjs';
import { behind, candidates, contrary, cutBy, cuts, evidenceKinds, exact, fair, misses, prediction, reached, restriction, shifted, surprise, unassumed, unfollowed } from '../../../../library/src/wording.mjs';
import { insteadOf, outcomeOf, ownerToday, taken, unnamed, wordsSince, type Assumed } from '../domain/argument.ts';
import type { Answer, Outline, Experiment, Sheet, Theory } from '../domain/reading.ts';
import { asRun, representation, type System } from '../domain/system.ts';
import { Filters, ids as visibleIDs, sections, visible } from './Filters.tsx';
import { Assumptions } from './components/Assumptions.tsx';
import { TopicLink, Topics } from './components/links.tsx';
import { HistoryPanel, useAddress } from './History.tsx';
import { Empty, Evidence, Fold, Label, Missing, NextStep, Notices, Raw, Reasons, ReviewNote, Rule, RunSelect, State, To, optionsFor, selection } from './primitives.tsx';
import { modelAt, experimentAt, type Go, type Route } from './route.ts';

// What a declaration that leads nowhere may have named belongs in the list
// as much as what can be read.
function Conditions({ q, assumptions = [], incomplete, none = unassumed, theory, system }: {
  q: Experiment | Answer['input']['experiment']; assumptions?: readonly Assumed[]; incomplete?: true; none?: string; theory: string; system: System;
}) {
  return <dl>
    <Label title="Scope">{q.scope}</Label>
    <Label title="Assumes"><Assumptions {...{ items: assumptions, theory, system }} />
      {incomplete ? <p>{unfollowed}</p> : !assumptions.length && none}</Label>
    <Label title="Left open">{q.limits.map((s, i) => <p key={i}>{s}</p>)}</Label>
    {q.observes && <Label title="Required fields"><code>{q.observes.join(', ')}</code></Label>}
    {q.recorder && <Label title="Recorder"><code>{q.recorder.entry}</code>
      {q.recorder.args?.map((arg, i) => <span key={i}> <code>{arg}</code></span>)}</Label>}
    {q.driver && <Label title="Driver"><code>{q.driver}</code></Label>}
    {q.trace && <Label title="Recorded in"><code>{q.trace}</code></Label>}
    {q.watch?.length ? <Label title="Watch">{q.watch.map((v) => <code className="path" key={v}>{v}</code>)}</Label> : null}
  </dl>;
}

// A confirmation can concern an assumption alone. Keep the original
// statement over the result, and put only revised wording beside it.
function Confirmed({ q, a, t, system }: { q: Experiment; a: Answer; t: Theory; system: System }) {
  const saved = a.input.experiment;
  const differs = (key: keyof typeof saved & keyof Experiment) => JSON.stringify(q[key]) !== JSON.stringify(saved[key]);
  const scope = ['scope', 'limits', 'recorder', 'watch', 'trace'] as const;
  const words = (items: readonly Assumed[] = []) => JSON.stringify(items.map((v) => [v.name, v.statement, v.failsWhen]));
  return <section className="reviewed">
    <ReviewNote item={q} />
    {differs('statement') && <><h3>Current statement</h3><p>{prediction(q)} · {q.statement}</p></>}
    {(scope.some(differs) || words(q.assumptions) !== words(taken(a))) && <Fold title="Current scope and inputs">
      <Conditions q={q} assumptions={q.assumptions} incomplete={q.incomplete} theory={t.key} system={system} /></Fold>}
    {q.refinement && differs('refinement') && <>
      <h3>Current interpretation of the mapping</h3>
      <dl>
        <Label title="Preserves">{q.refinement.preserves}</Label>
        <Label title="Hides">{q.refinement.hides}</Label>
      </dl>
    </>}
  </section>;
}

// A binding ties the author's sentence to the lines that state it.
const states = (s: { id: string }) => s.id.startsWith('property:');

const Open = ({ gaps }: { gaps: Theory['gaps'] }) => gaps.map((g) => <p className="asideText" key={g.message}>{g.message}</p>);

// What the engine tested, in its own words, under the author's. A reader
// who sees only the statement has no way to notice that they differ.
function Checked({ t, a, open, rows }: { t: Theory; a: Answer; open: Theory['gaps']; rows: ReturnType<typeof checked> }) {
  if (!a.properties) return null;
  const here = a.input.models[0]?.theory;
  const listing = (d: typeof rows[number]) => d.text && <pre tabIndex={0} className="source">{d.text}</pre>;
  return <>
    <Rule>What was checked</Rule>
    {rows.filter((d) => !d.restricts).map((d) => <section className="exact" key={d.kinds + d.name}>
      <h3 className="eyeline">{d.undecided && exact(d) + ' · '}{d.kinds.join(' and ')} · {d.name}</h3>
      {d.terms?.filter(states).map((s) => <p key={s.id}>{s.meaning}</p>)}
      {listing(d)}
      {(d.path || d.terms) && <p className="caption">{d.path && d.path + ':' + d.line}{d.terms?.map((s) => <span key={s.id}>{' · '}
        <To to={{ theory: ownerToday(t.key, here, s.theory), view: 'models', subject: s.id }}>{s.id}</To></span>)}</p>}
      {a.rules?.brokenBy[d.name]?.map((id) => <p className="caption" key={id}>Broken by{' '}
        <To to={experimentAt(t.key, id, t.experiments.find((q) => q.id === id)?.run)}>{id}</To></p>)}
    </section>)}
    <Open gaps={open} />
    <dl>
      {rows.filter((d) => d.restricts && d.text).map((d) => <Label key={d.name} title={d.kinds.join(' and ')}><code>{d.name}</code>{listing(d)}</Label>)}
      {!!a.fairness?.length && <Label title="Fairness">{a.fairness.map((f, i) => <p key={i}>{fair(f)}</p>)}</Label>}
      {!!a.constants?.length && <Label title="Values">{a.constants.map((c) =>
        <p key={c.name}><code>{c.name} = {c.value ?? 'unset'}</code></p>)}</Label>}
    </dl>
    {here && here !== t.key && <p className="caption">Paths as recorded in <code>{here}</code></p>}
  </>;
}

function Basis({ t, a, open, system }: { t: Theory; a: Answer; open: Theory['gaps']; system: System }) {
  // Each assumption stands with the event that would break it, and each
  // bound property with its exact version. Keep the rest within reach. A
  // step through the history leaves all of it as it is.
  const rows = useMemo(() => a.properties ? checked(a) : [], [a]);
  const stated = new Set(rows.flatMap((d) => d.terms?.filter(states).map((s) => s.theory + '#' + s.id) ?? []));
  const terms = a.input.subjects.filter((s) => !s.id.startsWith('assumption:') && !stated.has(s.theory + '#' + s.id));
  return <>
    <Checked {...{ t, a, open, rows }} />
    <Rule>Scope of this result</Rule>
    <Conditions q={a.input.experiment} assumptions={taken(a)} none={unnamed(a)} theory={t.key} system={system} />
    {a.config && <dl>
      <Label title="Replay settings">
        <code>{a.config.runtime}</code> · arguments <code>{JSON.stringify(a.config.args)}</code>
        <p>Replay sends the saved requests to the current driver with these recorded settings.</p>
        {a.config.runtime === 'exec' && <p>For compiled code, check that the executable includes the source changes.</p>}
      </Label>
    </dl>}
    {!!terms.length && <Fold title={'Vocabulary as run · ' + terms.length + (terms.length === 1 ? ' term' : ' terms')} id="vocabulary">
      {terms.map((s) => <section className="quoted" key={s.theory + '/' + s.id}>
        <h4>{s.id}</h4><p>{s.meaning}</p>
        <To to={{ theory: ownerToday(t.key, a.input.models[0]?.theory, s.theory), view: 'models', subject: s.id }}>Current meaning</To>
      </section>)}
    </Fold>}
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

function Result({ a, t, doubt, open, status, route, go, system }: {
  a: Answer; t: Theory; doubt?: string; open: Theory['gaps']; status?: string; route: Route; go: Go; system: System;
}) {
  const ref = a.input.experiment.refinement;
  const { name, represents } = asRun(a);
  const hasSteps = !!(a.input.trace || a.episodes?.length || a.native.witnesses?.length ||
    Array.isArray(a.native.trace) && a.native.trace.length);
  useAddress(!hasSteps ? route : undefined, go);
  return <>
    <div className="answer">
      <div className="row">
        <div><State state={a.outcome}>{outcomeOf(a)}</State> · {a.asExpected ? 'as expected' : insteadOf(a)} at recording
          {status !== 'selected' && <> · <State state="stale">{status}</State></>}</div>
        <To to={{ theory: t.key, view: 'compare', experiment: a.id, run: route.run, path: route.path }}>Compare run</To>
      </div>
      <p>{a.detail}</p>
      {doubt && <p className="notice">{doubt}</p>}
      {cuts(a.restrictions).map((r) => <p key={r.kind + r.name}>{restriction(r)}</p>)}
      <p className="basisLabel">
        <strong>{evidenceKinds[a.input.experiment.operation]}</strong>{name && <> · {name}</>}
        {represents && <> · {representation[represents]} model</>}
      </p>
      {a.input.trace && a.native.most !== undefined && <p>{candidates(a.native.most)}</p>}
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
    <Basis {...{ t, a, open, system }} />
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
            <span>{[q.control?.kind === 'fault' ? 'fault' : q.operation,
              ...(q.state === 'current' ? [q.outcome?.replaceAll('-', ' '), cutBy(q.restrictions)] : [q.state])].filter(Boolean).join(' · ')}</span>
          </To>)}
        </div>;
      })}
      {!!archived.length && <div><h2 className="eyeline">Archived</h2>{archived.map((id) =>
        <To key={id} className="experimentRef" current={id === active} to={target(id)}>{id}</To>)}</div>}
    </div>
  </nav>;
}

// The sentence names a run. Make that name the way to it.
function RunNote({ t, id, run, says }: { t: Theory; id: string; run: string; says: string }) {
  const name = 'Run ' + run, at = says.indexOf(name);
  return <p className="notice">{says.slice(0, at)}<To to={experimentAt(t.key, id, run)}>{name}</To>{says.slice(at + name.length)}</p>;
}

export function ExperimentReading({ t, route, go, sheet }: Reading) {
  const { q, id, answer, runs, run, ambiguous, status } = selection(t, route.experiment, route.run);
  const key = t.key;
  if (!id || (!q && !runs.length)) return <Missing item="Experiment" to={{ theory: key, view: 'experiments' }}>Choose another experiment</Missing>;
  const active = q?.run === run?.id && !!q;
  const show = answer?.input.experiment ?? q;
  const model = answer ? asRun(answer).represents : q?.represents;
  // A statement that its author expects to see refuted says the opposite of
  // what was found. Say so before anybody reads it.
  const label = [show && prediction(show), model && representation[model]].filter(Boolean).map((word) => word + ' · ');
  const examined = answer ? examinedBy(answer.input) : q?.examined;
  const controls = t.experiments.filter((v) => v.control?.for === id);
  // Review leads here for what is open today, although the answer can be
  // stale or one of two that count. An older answer can have checked
  // something else.
  const latest = status !== 'historical';
  const open = (kind: string, id: string) => latest ? t.gaps.filter((g) => g.kind === kind && g.id === id) : [];
  // An open reason shows its own sentences. The rest changed as well.
  const words = q && wordsSince(q, answer, runs), shown = q?.reasons.flatMap((reason) => behind(reason, words)) ?? [];
  const reworded = words?.filter((w) => !shown.includes(w)) ?? [];
  // A doubt about the latest answer is a reason for a new run, and that
  // reason stands above the answer already.
  const problem = answer?.rules?.problem, doubt = problem && q?.reasons.includes(problem) ? undefined : problem;
  const work = t.review.find((w) => w.kind === 'experiment' && w.id === id);
  // A review whose run has gone comes before any other step.
  const unmatched = t.review.find((w) => w.kind === 'review' && w.id === id);
  const links = t.links.filter((l) => l.pins.some((p) => p.id === id));
  const uses = t.findings.filter((f) => f.pins.some((p) => p.id === id && p.run === run?.id && p.available));
  return <article className="experiment">
    <div className="row">
      <span className="eyeline">{label}<span className="exactPath">{id}</span>{show && <> · {show.operation} · target <span className="exactPath">{show.target}</span></>}</span>
      {!!runs.length && <RunSelect runs={runs} run={run} q={q} select={(run) => go({ ...experimentAt(key, id, run), part: route.part, filter: route.filter, group: route.group })} />}
    </div>
    {ambiguous && <p className="notice">Parallel runs answer this experiment. Choose a run by name.</p>}
    {route.run !== undefined && !answer ? <Missing item="Run" to={experimentAt(key, id)}>Read the experiment</Missing> : show && <>
      <h2>{show.statement}</h2>
      {examined?.map((e) => <p className="asideText" key={e.ref}>Examines <TopicLink system={sheet.system} address={e.ref} /></p>)}
      {q && <Topics system={sheet.system} scope={q.account} id={t.key + '/' + id} />}
      {show.control && <><p className="asideText">Named {show.control.kind} <code>{show.control.name}</code> for{' '}
        <To to={experimentAt(key, show.control.for)}>{show.control.for}</To></p><Open gaps={open('control', id)} /></>}
      {q ? <Notices {...q} wordChanges={words} /> : <p className="notice">This experiment is archived.</p>}
      {unmatched && <><Notices {...unmatched} /><NextStep work={unmatched} /></>}
      {q?.expectedBefore?.map((v) => <RunNote key={v.run} t={t} id={id} run={v.run} says={surprise(v)} />)}
      {q?.disagreements?.map((v) => <RunNote key={v.run} t={t} id={id} run={v.run} says={contrary(v)} />)}
      {q?.moved && <RunNote t={t} id={id} run={q.moved.run} says={shifted(q.moved)} />}
      {q?.boundary && latest && <aside className="notice boundary">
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
      {q && latest && q.state !== 'current' && <p className="notice">Current experiment · <State state={q.state} /></p>}
      {answer && latest && work && <NextStep work={work} />}
      {q && (!active || q.state === 'review') && answer && <Fold title="Current statement and scope">
        <p>{prediction(q)} · {q.statement}</p><Conditions q={q} assumptions={q.assumptions} incomplete={q.incomplete} theory={key} system={sheet.system} />
      </Fold>}
      {answer && run ? <>
        <Result a={answer} open={open('fault', id)} {...{ t, doubt, status, go }} route={{ ...route, experiment: id, run: run.id }} system={sheet.system} />
        {q && active && q.confirmation && <Confirmed q={q} a={answer} t={t} system={sheet.system} />}
        {!!reworded.length && <Fold title="Reworded since this run" id="reworded">
          <Reasons reasons={[...new Set(reworded.map((w) => w.reason))]} wordChanges={reworded} />
        </Fold>}
        {answer.input.models[0]?.theory && answer.input.models[0].theory !== t.key &&
          <p className="caption">Theory at the time of this run · <code>{answer.input.models[0].theory}</code></p>}
        <p className="caption">Recorded {run.at.slice(0, 19).replace('T', ' ')} UTC · Forma {run.build} · <code>{t.key}/runs/{run.id}.json</code></p>
      </> : q && <>
        {work && <NextStep work={work} />}
        <Open gaps={open('fault', id)} />
        <Conditions q={q} assumptions={q.assumptions} incomplete={q.incomplete} theory={key} system={sheet.system} />
      </>}
      {q && <p className="caption">Current definition · <To to={{ view: 'files', file: q.definition }}>{q.definition}</To> · <To to={{ theory: key, view: 'models', model: q.model }}>Current model</To></p>}
      {controls.length > 0 && <><h3>Controls for this experiment</h3>
        {controls.map((c) => {
          // A gap is about the answer in use. Any other one is compared with
          // the fault on its own.
          const gaps = open('control', c.id), unrelated = !gaps.length && answer?.rules?.unrelated.includes(c.id);
          return <div className="control" key={c.id}>
            <Evidence theory={key} id={c.id} run={c.run} outcome={c.outcome} restrictions={c.restrictions}>{c.statement}</Evidence>
            {c.control && <p className="caption">{c.control.kind === 'fault' ? 'Fault' : 'Witness'} · {c.id} {reached({ ...c, control: c.control })}</p>}
            <Open gaps={gaps} />
            {unrelated && c.control && <p className="asideText">{misses(c.control.name)}</p>}
          </div>;
        })}</>}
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
