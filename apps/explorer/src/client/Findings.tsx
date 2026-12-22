import { useEffect, useRef, useState } from 'react';
import { cutBy, cuts, evidenceKinds, otherForm, prediction, readAt, restriction } from '../../../../library/src/wording.mjs';
import { Button, TextArea, TextField } from 'react-aria-components';
import { insteadOf, outcomeOf } from '../domain/argument.ts';
import type { Theory } from '../domain/reading.ts';
import { asRun, representation } from '../domain/system.ts';
import { Filters, ids, sections, theoryLabel, visible } from './Filters.tsx';
import { Empty, Fold, Missing, Notices, Passage, Pick, Reopen, ReviewNote, Rule, State, To } from './primitives.tsx';
import { Judgements } from './components/links.tsx';
import { ExperimentReading, type Reading } from './Experiments.tsx';
import { address, experimentAt, type Route } from './route.ts';

function Proposal({ finding }: { finding: Theory['findings'][number] }) {
  const [selected, setSelected] = useState('behavior');
  const draft = useRef<HTMLTextAreaElement>(null);
  const value = finding.proposal;
  const layer = value.layers.find((v) => v.name === selected) ?? value.layers[0]!;
  return <Fold title="Prepare an Intent proposal" id={'proposal-' + finding.id}>
    <p>Choose the layer with the owner. This draft leaves Intent unchanged.</p>
    <div className="row">
      <Pick label="Intent layer" value={layer.name} choices={value.layers.map((v) => [v.name, v.name])} select={setSelected} />
      <Button className="tool" onPress={() => { draft.current?.focus(); draft.current?.select(); }}>Select draft</Button>
    </div>
    <TextField aria-label="Intent proposal" isReadOnly value={layer.heading + value.body}>
      <TextArea ref={draft} className="draft" rows={12} />
    </TextField>
    <p className="asideText">From the project root, generate this proposal with the current files</p>
    <pre tabIndex={0} className="source">{layer.command}</pre>
  </Fold>;
}

function Cited({ t, route, go, f, sheet }: Reading & { f: Theory['findings'][number] }) {
  const active = route.inset === f.id;
  const panelId = 'cited-' + f.id;
  const parent: Route = { theory: t.key, view: route.view, part: route.part, finding: route.finding, group: route.group, filter: route.filter };
  const close = () => {
    if (history.state?.inset && (history.state.origin === address(parent) ||
      history.state.origin === address({ theory: t.key }))) history.back();
    else go(parent, 'dismiss');
  };
  useEffect(() => {
    if (!active) return;
    const leave = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role=dialog], [role=listbox]')) close();
    };
    window.addEventListener('keydown', leave);
    return () => window.removeEventListener('keydown', leave);
  });
  const valid = f.pins.some((p) => p.id === route.experiment && p.run === route.run && p.available);
  // What nothing has tried to break belongs beside the conclusion that
  // rests on it, as long as the cited answer is the one in use.
  const unbroken = (p: { id: string; run: string }) => t.experiments.some((q) => q.id === p.id && q.run === p.run) ?
    t.gaps.filter((g) => ['fault', 'control'].includes(g.kind) && g.id === p.id) : [];
  return <article className="finding">
    <Passage margin={<>
      <h3 className="eyeline">Evidence</h3>
      <div className="evidenceList">
        {f.pins.map((p) => {
          const open = active && p.id === route.experiment;
          const run = p.available ? t.runs.find((r) => r.id === p.run) : undefined;
          const answer = run?.answers.find((a) => a.id === p.id);
          const q = answer?.input.experiment;
          const saved = answer && asRun(answer);
          return <div className="pin" key={p.id}>
            {q ? <Button className="turn" data-citation={f.id + '#' + p.id} aria-expanded={open}
              aria-controls={open ? panelId : undefined} onPress={() => {
              if (open) close();
              else go({ ...parent, view: 'findings', inset: f.id, experiment: p.id, run: p.run }, 'reveal');
            }}><span aria-hidden="true">{open ? '▾' : '▸'}</span>
              <span><span className="pinRef">{evidenceKinds[q.operation]}{saved?.name && ' · ' + saved.name}
                {saved?.represents && ' · ' + representation[saved.represents]}</span>
                {prediction(q)} · {q.statement}<span className="pinRef">{p.id} · run {p.run} · {outcomeOf(answer)}
                  {!answer.asExpected ? ' · ' + insteadOf(answer) :
                    (p.outcome === 'diverges' || p.outcome === 'counterexample') && ' · as expected'}</span>
                {cuts(answer?.restrictions).map((r) => <span className="pinRef" key={r.kind + r.name}>{restriction(r)}</span>)}
                {unbroken(p).map((g) => <span className="pinRef" key={g.message}>{g.message}</span>)}</span>
            </Button> : <p>{p.id} · cited run {p.run} missing or changed</p>}
            {q && p.review && <Fold title="Reviewed interpretation" id={'review-' + f.id + '-' + p.id}>
              <p>{p.review.statement}</p><p>{p.review.scope}</p>
              {p.review.assumptions?.map((v) => <p key={v.name}><strong>Assumes</strong> {v.statement}</p>)}
              {p.review.assumptions?.length === 0 && <p>{otherForm}</p>}
              {p.review.limits.map((s) => <p key={s}>{s}</p>)}
              <ReviewNote item={{ confirmation: p.review }} />
            </Fold>}
          </div>;
        })}
      </div>
    </>}>
      <div className="eyeline"><To to={{ theory: t.key, view: 'findings', part: route.part, finding: f.id }}>{f.id}</To> · <State state={f.state}>
        {f.state === 'current' ? 'No review pending' : 'Reopen'}</State></div>
      <h2>{f.conclusion}</h2>
      <p>{f.because}</p>
      <Judgements system={sheet.system} finding={f} />
      {f.from?.map((v) => <section className="quoted" key={v.theory + '#' + v.id}>
        <h3 className="eyeline">Cited finding · {v.visible ? <To to={{ theory: v.theory, view: 'findings', finding: v.id }}>
          {theoryLabel(v.theory)} · {v.id}</To> : <code>{v.theory}#{v.id}</code>} · <State state={v.state} /></h3>
        <p>{v.conclusion}</p>
        {v.currentConclusion && v.currentConclusion !== v.conclusion && <p><strong>Now</strong> {v.currentConclusion}</p>}
      </section>)}
      <Notices {...f} then={readAt.finding} />
      <Reopen when={f.reopen} />
      <ReviewNote item={f} />
      <Proposal finding={f} />
    </Passage>
    {active && <section className="inset" id={panelId} data-destination="start" tabIndex={-1} aria-label="Cited answer">
      <div className="row">
        {valid && route.experiment && <To to={{ ...experimentAt(t.key, route.experiment, route.run), part: route.part, path: route.path, step: route.step }}>Open experiment</To>}
        <Button className="tool" onPress={close}>Close</Button>
      </div>
      {valid ? <ExperimentReading {...{ t, route, go, sheet }} /> : <Missing item="Citation" to={parent}>Read the finding</Missing>}
    </section>}
  </article>;
}

export function Findings(props: Reading) {
  const { t, route, go } = props;
  const groups = sections(t.findings, (f) => f.id, (f) => f.state === 'current' ? 'Current' : 'Reopen',
    (f) => [f.conclusion, f.reopen, f.because, ...f.pins.map((p) => p.id),
      ...f.from?.flatMap((v) => [v.id, theoryLabel(v.theory), v.conclusion]) ?? []]);
  const keep = ids(visible(groups, route));
  const list = t.findings.filter((f) => route.finding ? route.finding === f.id : keep.has(f.id));
  const all: Route = { theory: t.key, view: 'findings', part: route.part };
  const other = t.experiments.filter((q) => !t.findings.some((f) =>
    f.pins.some((p) => p.id === q.id && p.run === q.run && p.available)));
  const missing = (route.inset && !list.some((f) => f.id === route.inset)) || (route.finding && !list.length);
  return <>
    <Filters {...{ groups, route, go }} label="findings" />
    {missing ? <Missing item="Finding" to={all}>All findings</Missing> : <>
      {t.context && !route.filter && !route.group && !route.finding && <p className="context">{t.context}</p>}
      {!t.findings.length && <Empty title="No finding recorded">Use <code>forma find</code> to save a conclusion and the conditions that would reopen it.</Empty>}
      {!!t.findings.length && !list.length && <p className="empty">No matching findings.</p>}
      {list.map((f) => <Cited key={f.id} {...props} f={f} />)}
      {route.finding && <div className="more"><To to={all}>All findings</To></div>}
      {!route.filter && !route.group && !route.finding && other.length > 0 && <>
        <Rule>Other experiments</Rule>
        {other.map((q) =>
          <Passage key={q.id} margin={<div className="caption">
            {[prediction(q), q.id, q.state, q.outcome?.replaceAll('-', ' '), cutBy(q.restrictions)].filter(Boolean).join(' · ')}</div>}>
            <To to={experimentAt(t.key, q.id, q.run)}>{q.statement}</To></Passage>)}
      </>}
    </>}
  </>;
}
