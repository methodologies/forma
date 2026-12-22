import { useMemo } from 'react';
import { Button, Checkbox } from 'react-aria-components';
import { equal, pairedPaths, requestComparison } from '@forma/library/requests';
import { asked, candidates, contrary, cuts, fair, prediction, restriction } from '../../../../library/src/wording.mjs';
import { insteadOf, outcomeOf, sameInputs, taken, unnamed } from '../domain/argument.ts';
import { asRun, representation, type System } from '../domain/system.ts';
import { different, firstDifference, histories, type History } from '../domain/histories.ts';
import { directory } from './Directory.tsx';
import { Filters, theoryLabel, visible } from './Filters.tsx';
import type { Answer, Sheet, Theory } from '../domain/reading.ts';
import { Assumptions } from './components/Assumptions.tsx';
import { Action, PathSelect, Steps, useAddress } from './History.tsx';
import { Empty, Fold, Missing, Pick, RunSelect, State, To, format, optionsFor, selection } from './primitives.tsx';
import { position, experimentAt, type Go, type Route } from './route.ts';

type Locator = { route: Route; go: Go };

function StepsTogether({ a, b, route, go, outcomesDiffer }: Locator & { a: History; b: History; outcomesDiffer: boolean }) {
  const first = useMemo(() => firstDifference(a.frames, b.frames), [a, b]);
  const linked = route.align !== 'free';
  const count = Math.max(a.frames.length, b.frames.length);
  const left = position(route.step, first ?? 0);
  const right = position(route.rightStep, linked ? left : 0);
  const ok = ['free', 'ordinal'].includes(route.align ?? 'ordinal') && left >= 0 && right >= 0 &&
    (linked ? left === right && left < count : left < a.frames.length && right < b.frames.length);
  const where = (l: number, r: number, together = linked): Route => ({
    ...route, step: String(l + 1), rightStep: String(r + 1), align: together ? 'ordinal' : 'free',
  });
  useAddress(ok ? where(left, right) : undefined, go);
  if (!ok) return <Missing item="Comparison position" to={where(0, 0, true)}>Start at step 1</Missing>;
  const x = a.frames[left], y = b.frames[right];
  const diff = different(x, y);
  const keys = [...new Set([...Object.keys(x?.values ?? {}), ...Object.keys(y?.values ?? {})])];
  const align = (i: number) => go(where(i, i, true), 'adjust');
  return <>
    <div className="row compareTools">
      {first === null ? <strong>No differing step</strong> :
        <Button className="plain" onPress={() => align(first)}>First difference · step {first + 1}</Button>}
      <Checkbox className="check" isSelected={linked} onChange={(together) => together ? align(left) :
        go(where(Math.min(left, a.frames.length - 1), Math.min(right, b.frames.length - 1), false), 'adjust')}>
        <span aria-hidden="true" />Link steps</Checkbox>
    </div>
    {first === null && outcomesDiffer && <p className="asideText">
      The displayed steps agree. The experiments reached different results. Check each prediction and the other histories it covers.</p>}
    {linked ? <Steps count={count} at={left} move={align} /> :
      <div className="pair controls"><Steps count={a.frames.length} at={left} move={(i) => go(where(i, right), 'adjust')} label="Left step" />
        <Steps count={b.frames.length} at={right} move={(i) => go(where(left, i), 'adjust')} label="Right step" /></div>}
    <table className="values compareValues">
      <caption>{linked ? 'Aligned by step number. Steps may describe different events.' : 'Independent positions.'} Δ marks differing values.</caption>
      <thead><tr><th scope="col">Field</th>
        <th scope="col"><span className="caption">Left · {x ? left + 1 : 'end'}</span><Action frame={x} /></th>
        <th scope="col"><span className="caption">Right · {y ? right + 1 : 'end'}</span><Action frame={y} /></th></tr></thead>
      <tbody>{keys.map((key) => <tr key={key} className={diff.includes(key) ? 'changed' : ''}>
        <th scope="row">{key}{diff.includes(key) && <span className="delta"> Δ</span>}</th>
        <td>{format(x?.values[key])}</td><td>{format(y?.values[key])}</td>
      </tr>)}</tbody>
    </table>
    <p className="asideText">This compares actions, arguments and values on the two selected paths.
      A dash means no value. Inferred fields from a trace are excluded.</p>
  </>;
}

function Requests({ a, b, left, right }: { a: Answer; b: Answer; left: number; right: number }) {
  const pair = useMemo(() => a.episodes && b.episodes &&
    requestComparison(a.episodes, left, b.episodes, right), [a, b, left, right]);
  if (!pair) return null;
  const { shared, leftPaths, rightPaths } = pair;
  if (shared === Math.min(pair.left, pair.right)) return <p className="asideText">{asked(pair)}</p>;
  return <p className="notice">{asked(pair)}
    {leftPaths?.length === 1 && <> Left history {leftPaths[0]} starts with every request on the right.</>}
    {rightPaths?.length === 1 && <> Right history {rightPaths[0]} starts with every request on the left.</>}
  </p>;
}

function loop(answer: Answer, index: number) {
  const { back_to, back_step, trace } = answer.native;
  if (index || back_to === undefined || !trace?.length) return;
  return { to: back_to + 1, action: String(back_step?.action ?? 'stuttering'), args: back_step?.args };
}

function loopLabel(value: ReturnType<typeof loop>) {
  if (!value) return 'No loop';
  const args = Array.isArray(value.args) && value.args.length ? ' ' + format(value.args) : '';
  return 'Loop to step ' + value.to + ' via ' + value.action + args;
}

function Pair({ a, b, route, go }: Locator & { a: Answer; b: Answer }) {
  const left = useMemo(() => histories(a), [a]);
  const right = useMemo(() => histories(b), [b]);
  const defaults = useMemo(() => route.path === undefined && route.rightPath === undefined
    ? pairedPaths(a, b, {}) : {}, [a, b, route.path, route.rightPath]);
  const li = position(route.path, (defaults.leftPath ?? a.failureEpisode ?? 1) - 1);
  const sibling = a === b && !a.episodes && right.length > 1 ? (li === 0 ? 1 : 0) : 0;
  const ri = position(route.rightPath, (defaults.rightPath ?? b.failureEpisode ?? sibling + 1) - 1);
  const first = left[li];
  const second = right[ri];
  const base = { ...route, path: undefined, rightPath: undefined, step: undefined, rightStep: undefined, align: undefined };
  const chosen = { ...base, path: String(li + 1), rightPath: String(ri + 1) };
  const noHistory = !left.length || !right.length;
  const missing = (route.path && !first) || (route.rightPath && !second) || (noHistory && (route.step || route.rightStep));
  useAddress(noHistory && !missing ? base : undefined, go);
  if (noHistory && !missing) return <p className="empty">
    At least one answer has no steps. Compare the scope, results and limits above.</p>;
  if (!first || !second) return <Missing item="History" to={base}>Read the two answers</Missing>;
  const leftLoop = loop(a, li), rightLoop = loop(b, ri);
  return <section className="history" aria-label="History comparison">
    <div className="pair">
      <PathSelect all={left} index={li} select={(i) => go({ ...chosen, path: String(i + 1) }, 'adjust')} label="Left history" />
      <PathSelect all={right} index={ri} select={(i) => go({ ...chosen, rightPath: String(i + 1) }, 'adjust')} label="Right history" />
    </div>
    <Requests a={a} b={b} left={li + 1} right={ri + 1} />
    {(leftLoop || rightLoop) && (equal(leftLoop, rightLoop) ?
      <p className="asideText">{loopLabel(leftLoop)} on both sides.</p> :
      <p className="notice">The loops differ. Left · {loopLabel(leftLoop)}. Right · {loopLabel(rightLoop)}.</p>)}
    <StepsTogether key={li + '-' + ri} a={first} b={second} outcomesDiffer={a.outcome !== b.outcome}
      route={{ ...route, path: chosen.path, rightPath: chosen.rightPath }} go={go} />
  </section>;
}

const recorded = (t: Theory) => optionsFor(t).filter((id) => t.runs.some((r) => r.answers.some((a) => a.id === id)));

function available(t: Theory, id: string) {
  const answer = selection(t, id).answer;
  return answer && histories(answer).length > 0;
}

function Choice({ t, value, side, onSelect, route, system }: {
  t: Theory; value: ReturnType<typeof selection>; side: 'Left' | 'Right'; onSelect: (q: string, run?: string) => void; route: Route; system: System;
}) {
  const { q, id, runs, run, answer: a, status } = value;
  const role = a && asRun(a).represents, assumptions = a ? taken(a) : [];
  const path = side === 'Left' ? route.path : route.rightPath;
  const step = side === 'Left' ? route.step : route.rightStep;
  // At a linked position past the last event, open the history at its end.
  const count = a && histories(a)[position(path)]?.frames.length;
  return <>
    <div className="row">
      <Pick label={side + ' experiment'} value={id} select={(id) => onSelect(id)} choices={recorded(t).map((v) => [v, v])} />
      {id && runs.length > 0 && <RunSelect runs={runs} run={run} q={q} select={(rid) => onSelect(id, rid)} label={side + ' run'} />}
    </div>
    {value.ambiguous ? <p className="notice">Parallel runs answer this experiment. Choose the {side.toLowerCase()} run by name.</p>
      : a && run && id ? <div className="compareAnswer">
      <div className="eyeline">{prediction(a.input.experiment)} · {role && representation[role] + ' · '}Model{' '}
        <span className="exactPath">{a.input.experiment.model}</span> · target{' '}
        <span className="exactPath">{a.input.experiment.target}</span></div>
      <h3><To to={{ ...experimentAt(t.key, id, run.id), path, step: count && Number(step) > count ? String(count) : step }}>
        {a.input.experiment.statement}</To></h3>
      <div className="caption"><State state={a.outcome}>{outcomeOf(a)}</State>
        {a.asExpected ? ' as expected' : ' · ' + insteadOf(a)} · {status === 'selected' ? q?.state : status}</div>
      {q?.run && status === 'historical' && !sameInputs(q, run) &&
        <p className="asideText">Run {q.run} matches the current execution inputs.</p>}
      {q?.disagreements?.filter((v) => v.run === run.id).map((v) => <p className="asideText" key={v.run}>{contrary(v)}</p>)}
      <p>{a.detail}</p>
      {a.rules?.problem && <p className="notice">{a.rules.problem}</p>}
      {cuts(a.restrictions).map((r) => <p key={r.kind + r.name}>{restriction(r)}</p>)}
      {a.input.trace && a.native.most !== undefined && <p>{candidates(a.native.most)}</p>}
      <Fold title="Scope and limits" id={side + '-limits'}>
        <p>{a.input.experiment.scope}</p>
        {a.fairness?.map((f, i) => <p key={i}>{fair(f)}</p>)}
        <h4>Assumes</h4>
        {assumptions.length ? <Assumptions items={assumptions} theory={t.key} system={system} /> : <p>{unnamed(a)}</p>}
        <h4>Left open</h4>
        {a.input.experiment.limits.map((v, i) => <p key={i}>{v}</p>)}
      </Fold>
    </div> : <p className="notice">The selected experiment or run is unavailable. Choose a recorded answer.</p>}
  </>;
}

// Prefer a relevant competing path, such as two traces of the same
// boundary, or a fault next to the witness for the same property.
function alternative(t: Theory, { id, answer: selected }: ReturnType<typeof selection>) {
  if (selected && (selected.native.witnesses?.length ?? 0) > 1) return id;
  const a = selected?.input.experiment;
  const peers = recorded(t).filter((key) => key !== id);
  const history = peers.filter((key) => available(t, key));
  const pair = history.find((key) => {
    const b = selection(t, key).answer!.input.experiment;
    return a?.model === b.model && a.operation === b.operation &&
      (a.target === b.target || a.control?.for && a.control.for === b.control?.for);
  });
  return pair ?? history[0] ?? peers[0] ?? id;
}

export function Compare({ t, sheet, route, go, other }: Locator & {
  t: Theory; sheet: Sheet; other: { theory?: Theory; error?: string };
}) {
  const key = route.other ?? t.key;
  const u = key === t.key ? t : other.theory;
  const recordedKeys = new Set(sheet.theories.filter((s) => s.answers).map((s) => s.key));
  const groups = directory(sheet.view.pages.theories, sheet, {}).map((g) => ({ ...g, items: g.items.filter((v) => recordedKeys.has(v.id)) }))
    .filter((g) => g.items.length);
  const all = groups.flatMap((g) => g.items.map((v): [string, string] => [v.id, v.label]));
  const eligible = recorded(t);
  const left = selection(t, route.experiment ?? eligible.find((id) => available(t, id)) ?? eligible[0], route.run);
  const rightId = route.right ?? (u && (u === t ? alternative(t, left) : recorded(u)[0]));
  const right = u && selection(u, rightId, route.rightRun);
  const base: Route = { theory: t.key, view: 'compare', other: key, experiment: left.id, run: left.run?.id ?? route.run,
    right: right?.id ?? route.right, rightRun: right?.run?.id ?? route.rightRun };
  const list = visible(groups, route).flatMap((g) => g.items);
  const filters = <>
    <Filters {...{ route, go, groups }} label="theories with results"
      onChange={({ filter, group }) => ({ ...route, filter, group })} />
    {(route.group || route.filter || !eligible.length) && <div className="compareResults">
      {!list.length && !!all.length && <p className="empty">No matching theories.</p>}
      {list.map(({ id, label, detail }) => <div className="summaryRow" key={id}>
        <div><span className="caption">{label}</span><p>{detail}</p></div>
        <div className="summaryLinks">
          <To to={eligible.length ? { ...base, theory: id, experiment: undefined, run: undefined } : { theory: id, view: 'compare' }}>
            {eligible.length ? 'Use on left' : 'Compare results'}
          </To>
          {!!eligible.length && <To to={{ ...base, other: id, right: undefined, rightRun: undefined }}>Use on right</To>}
        </div>
      </div>)}
    </div>}
  </>;
  if (!eligible.length) return <>{filters}<Empty title="No recorded answers">Record a run to compare histories in this theory.</Empty></>;
  if (!sheet.theories.some((item) => item.key === key)) return <>{filters}<Missing item="Theory" sheet={sheet} to={{ theory: t.key, view: 'compare' }}>Choose a new pair</Missing></>;
  const same = t === u && left.run && left.run.id === right?.run?.id;
  return <>
    {filters}
    <div className="pair pairHead">
      <section aria-labelledby="left-answer"><h2 className="eyeline" id="left-answer">Left</h2>
        <Pick label="Left theory" choices={all} value={t.key}
          select={(theory) => go({ ...base, theory, experiment: undefined, run: undefined })} />
        <Choice t={t} side="Left" value={left} route={route} system={sheet.system} onSelect={(experiment, run) => go({ ...base, experiment, run })} />
      </section>
      <section aria-labelledby="right-answer"><h2 className="eyeline" id="right-answer">Right</h2>
        <Pick label="Right theory" choices={all} value={key}
          select={(other) => go({ ...base, other, right: undefined, rightRun: undefined })} />
        {u && right ? <Choice t={u} side="Right" value={right} route={route} system={sheet.system} onSelect={(right, rightRun) => go({ ...base, right, rightRun })} />
          : <p>{other.error ?? 'Reading…'}</p>}
      </section>
    </div>
    {same && <p className="commonRun">One run · {theoryLabel(t.key)} · run {left.run!.id}
      {left.id === right?.id && ' · both sides use the same answer'}</p>}
    {left.answer && right?.answer && <Pair key={[t.key, left.id, left.run?.id, key, right.id, right.run?.id].join('/')}
      route={{ ...route, ...base }} go={go} a={left.answer} b={right.answer} />}
  </>;
}
