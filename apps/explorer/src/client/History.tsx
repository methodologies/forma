import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Button, Slider, SliderThumb, SliderTrack } from 'react-aria-components';
import { exact, triage } from '../../../../library/src/wording.mjs';
import { different, histories, type Frame, type History, type Values } from '../domain/histories.ts';
import type { Answer } from '../domain/reading.ts';
import { Fold, Label, Missing, Pick, Raw, format, plural } from './primitives.tsx';
import { address, position, type Go, type Route } from './route.ts';

export function PathSelect({ all, index, select, label = 'History' }: {
  all: History[]; index: number; select: (i: number) => void; label?: string;
}) {
  if (all.length <= 1) return <strong className="pathName">{all[0]?.name}</strong>;
  return <Pick label={label} value={String(index)} select={(value) => select(Number(value))}
    choices={all.map((history, i) => [String(i), history.name])} />;
}

export function Steps({ count, at, move, label = 'Step' }: { count: number; at: number; move: (n: number) => void; label?: string }) {
  const [play, setPlay] = useState(false);
  useEffect(() => {
    if (!play) return;
    if (at >= count - 1) { setPlay(false); return; }
    const timer = setTimeout(() => move(at + 1), 1100);
    return () => clearTimeout(timer);
  }, [play, count, at, move]);
  const part = label.toLowerCase();
  const show = (i: number) => { setPlay(false); move(i); };
  return <div className="steps">
    <div className="transport">
      <Button className="tool" aria-label={'Previous ' + part} isDisabled={at === 0} onPress={() => show(at - 1)}>←</Button>
      <Button className="tool" aria-label={(play ? 'Pause ' : 'Play ') + part + ' history'} isDisabled={count < 2}
        onPress={() => { if (!play && at === count - 1) move(0); setPlay(!play); }}>{play ? 'Ⅱ' : '▷'}</Button>
      <Button className="tool" aria-label={'Next ' + part} isDisabled={at >= count - 1} onPress={() => show(at + 1)}>→</Button>
    </div>
    {count > 1 && <Slider className="slider" aria-label={label} minValue={1} maxValue={count} step={1} value={at + 1}
      onChange={(n) => show(n - 1)}>
      <SliderTrack className="track"><SliderThumb className="thumb" /></SliderTrack>
    </Slider>}
    <span className="stepCount" aria-live="polite">{at + 1} / {count}</span>
  </div>;
}

export function Action({ frame }: { frame?: Frame }) {
  return <strong className="action">{frame?.action ?? 'End of history'}
    {frame?.args !== undefined && <code> {format(frame.args)}</code>}
  </strong>;
}

function ValuesTable({ values, changed = [], title }: { values: Values; changed?: readonly string[]; title: string }) {
  const keys = [...new Set([...Object.keys(values), ...changed])];
  return keys.length ? <table className="values">
    <caption>{title}</caption>
    <tbody>{keys.map((key) => <tr key={key} className={changed.includes(key) ? 'changed' : undefined}>
      <th scope="row">{key}{changed.includes(key) && <span className="delta"><span aria-hidden="true"> Δ</span><span className="sr"> changed</span></span>}</th>
      <td>{Object.hasOwn(values, key) ? format(values[key]) : 'absent'}</td>
    </tr>)}</tbody>
  </table> : <p className="asideText">{title} · no fields</p>;
}

function State({ frame, previous, driver }: { frame: Frame; previous?: Frame; driver: boolean }) {
  const changed = previous ? different(previous, frame) : [];
  const additional = Object.fromEntries(Object.entries(frame.inferred ?? {}).filter(([key]) => !Object.hasOwn(frame.values, key)));
  return <div className="state">
    <Action frame={frame} />
    <ValuesTable title={frame.line ? 'Recorded · line ' + frame.line : driver ? 'Driver reply' : 'Model state'}
      values={frame.values} changed={changed} />
    {changed.length > 0 && <p className="caption">Δ Changed since the preceding step</p>}
    {frame.line && Object.keys(additional).length > 0 && <div className="inferred">
      <p><strong>Unobserved fields at this step</strong></p>
      <p>The observer did not record <code>{Object.keys(additional).join(', ')}</code>. The model supplied that part of the explanation.</p>
      <Fold title="One possible explanation" id="inferred">
        <ValuesTable title="Inferred by Spock" values={additional} />
      </Fold>
    </div>}
    {frame.line && !frame.inferred && <p className="asideText">No corresponding model state in the report.</p>}
  </div>;
}

// Canonicalise the implicit first visit as well as explicit changes. A
// colleague can copy the URL before they have touched any controls.
export function useAddress(route: Route | undefined, go: Go) {
  useLayoutEffect(() => {
    if (route && location.hash !== address(route)) go(route, 'adjust');
  }, [route, go]);
}

function Timeline({ answer, all, route, go }: { answer: Answer; all: History[]; route: Route; go: Go }) {
  const { native } = answer;
  const index = position(route.path, (answer.failureEpisode ?? 1) - 1);
  const frames = all[index]?.frames ?? [];
  const isFailing = answer.failureEpisode === index + 1;
  const line = native.outcome?.line;
  const bad = frames.findIndex((f) => f.line !== undefined && f.line === line);
  const at = position(route.step, isFailing ? frames.length - 1 : Math.max(0, bad));
  const frame = frames[at];
  // A long history would fill the page with controls. Say what the rail
  // leaves out, or its last entry looks like the last step.
  const start = Math.max(0, at - 20), end = Math.min(frames.length, at + 40);
  const path = String(index + 1);
  const base = { ...route, path: undefined, step: undefined };
  const move = (n: number) => go({ ...route, path, step: String(n + 1) }, 'adjust');
  useAddress(frame ? { ...route, path, step: String(at + 1) } : undefined, go);
  if (!all[index] || !frame) return <Missing item={all[index] ? 'Step' : 'History'} to={base}>Read the recorded history</Missing>;
  return <section className="history" aria-label="History">
    <div className="row">
      <PathSelect all={all} index={index} select={(i) => go({ ...base, path: String(i + 1) }, 'adjust')} />
      <span className="caption">{plural(frames.length, 'step')}</span>
    </div>
    <Steps key={index} count={frames.length} at={at} move={move} />
    <div className="timeline">
      <div className="rail" role="group" aria-label="History steps" data-scroll="" ref={(node) => {
        const active = node?.querySelector<HTMLElement>('[aria-current]');
        if (node && active && (active.offsetTop < node.scrollTop ||
            active.offsetTop + active.clientHeight > node.scrollTop + node.clientHeight)) {
          node.scrollTop = active.offsetTop - (node.clientHeight - active.clientHeight) / 2;
        }
      }}>
        {start > 0 && <p className="caption">{plural(start, 'earlier step')}</p>}
        {frames.slice(start, end).map((f, i) => <Button key={i + start} className="event"
          aria-current={at === i + start ? 'step' : undefined} onPress={() => move(start + i)}>
          <span>{i + start + 1}</span><span>{f.action}
            {i + start === bad && <span className="attention"> · {native.outcome?.kind?.replaceAll('_', ' ')}</span>}</span>
        </Button>)}
        {end < frames.length && <p className="caption">{plural(frames.length - end, 'later step')}</p>}
        {native.back_to !== undefined && index === 0 && native.back_to < frames.length && end === frames.length &&
          <Button className="event loop" onPress={() => move(native.back_to!)}>
            <span>↰</span><span>{String(native.back_step?.action ?? 'Stutter')} to step {native.back_to + 1}</span></Button>}
      </div>
      <State frame={frame} previous={frames[at - 1]} driver={!!answer.episodes} />
    </div>
    {native.back_to !== undefined && index === 0 && <p className="asideText">
      The loop returns to step {native.back_to + 1} via <code>{String(native.back_step?.action ?? 'stuttering')}</code>.</p>}
    {isFailing && at === frames.length - 1 && <p className="asideText">
      Last reply in the original failing episode. Spock may report a shorter history after shrinking.</p>}
  </section>;
}

function Fields({ title, items }: { title: string; items?: readonly string[] }) {
  return items?.length ? <Label title={title}><code>{items.join(', ')}</code></Label> : null;
}

// A step of an induction that does not hold. It is no history of the
// system, so it stands apart from the timeline.
function FailedStep({ item }: { item: NonNullable<Answer['native']['failures']>[number] }) {
  const { label, pre, post, reachability } = item;
  return <section className="state failedStep">
    <h4>Failed · <span className="exactPath">{label}</span></h4>
    {pre && <ValuesTable title={post ? 'Before the step' : 'In this state'} values={pre.state} />}
    {reachability && <p className="asideText">{triage(reachability)}</p>}
    {post && <ValuesTable title={pre ? 'After the step' : 'At the start'} values={post.state}
      changed={pre ? different({ values: pre.state }, { values: post.state }) : []} />}
    <Raw title="Report of this step" id={'failed ' + label} value={item} />
  </section>;
}

// The engine can shorten a failure. Its diagnostic belongs to that
// counterexample even when a later attempt succeeded.
function DriverReport({ answer, route }: { answer: Answer; route: Route }) {
  const { failureEpisode, native } = answer;
  const { original_steps: original, shrunk_steps: reduced } = native;
  const selected = position(route.path, (failureEpisode ?? 1) - 1);
  if (!native.detail) return null;
  return <>
    {failureEpisode && <p className="asideText">
      Spock report · model {native.model} · original failure in episode {failureEpisode}.
      {selected + 1 !== failureEpisode && ' The selected episode has a separate history.'}
      {typeof original === 'number' && typeof reduced === 'number' && reduced >= 0 && reduced < original &&
        <> Spock shortened the failure from {original} {original === 1 ? 'action' : 'actions'} to {reduced}.
          Report lines follow the shorter history, starting with reset at line 1.</>}
    </p>}
    <pre tabIndex={0} className="source diagnostic">{native.detail}</pre>
  </>;
}

export function HistoryPanel({ answer, route, go }: { answer: Answer; route: Route; go: Go }) {
  const all = useMemo(() => histories(answer), [answer]);
  const { native } = answer;
  const outside = native.missing_actions ?? [];
  const attempted = useMemo(() => new Set(answer.episodes?.flatMap((episode) =>
    episode.flatMap(({ request }) => typeof request.action === 'string' ? [request.action] : []))), [answer.episodes]);
  return <>
    {all.length > 0 ? <Timeline {...{ answer, all, route, go }} /> : (route.path || route.step) ?
      <Missing item="History" to={{ ...route, path: undefined, step: undefined }}>Read the answer</Missing> : null}
    {!answer.properties && !!native.unchecked?.length && <p className="notice">{exact({ undecided: true })} · {native.unchecked.join(', ')}</p>}
    {native.failures?.map((item, i) => <FailedStep key={i} item={item} />)}
    {native.unknowns?.map((item, i) => <Raw key={i} title={'Unresolved · ' + item.label} value={item} />)}
    {native.outcome?.misses !== undefined && <Raw title={'Divergence at line ' + native.outcome.line} value={native.outcome.misses} />}
    {native.coverage && <dl>
      <Fields title="Observed fields" items={native.coverage.observed_fields} />
      <Fields title="Unobserved fields" items={native.coverage.missing_fields} />
      <Fields title="Actions outside coverage" items={native.coverage.missing_actions} />
    </dl>}
    {answer.episodes && <>
      <dl>
        <Fields title="Fields outside coverage" items={native.missing_fields} />
        <Fields title="Requested without agreement" items={outside.filter((name) => attempted.has(name))} />
        <Fields title="No recorded request" items={outside.filter((name) => !attempted.has(name))} />
      </dl>
      <DriverReport answer={answer} route={route} />
      <Raw title="Test configuration and exchanges" value={{ config: answer.config, episodes: answer.episodes }} />
    </>}
  </>;
}
