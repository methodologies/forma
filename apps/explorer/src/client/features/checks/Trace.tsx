// The reader steps through one recorded history. A neighbouring pair of states only describes that transition.
import { useState, type ReactNode } from 'react';
import { nativeRows } from '../../../domain/derive/nativeState.ts';
import type { NativePath } from '../../../domain/derive/nativeTrace.ts';
import type { TraceStep } from '../../../domain/intent.ts';
import { Player, useWalk } from '../../player/Player.tsx';
import text from '../../ui/text.module.css';
import styles from './NativeEvidence.module.css';

type Props = NativePath & {
  engine: string;
  renderState?: (step: TraceStep, previous?: TraceStep) => ReactNode;
};

export function Trace({ engine, title, steps, kind, subject, qualification, loop, renderState }: Props) {
  const walk = useWalk(steps.length - 1);
  const step = steps[walk.at];
  if (!step) return null;
  const previous = steps[walk.at - 1];
  const multiple = steps.length > 1;
  const heading = !multiple && title === 'Trace' ? 'State' : title;
  const select = (at: number) => walk.send({ type: 'seek', at });
  return (
    <div className={styles.trace} role="group" aria-label={[heading, subject, kind].filter(Boolean).join(' · ')}>
      <div className={styles.heading}>
        <span className={text.cap}>{heading}</span>
        {subject && <strong>{subject}</strong>}
        {kind && <span>{kind}</span>}
        {multiple && <span>{steps.length} recorded states</span>}
      </div>
      {qualification && <p className={styles.note}>{qualification}</p>}
      {multiple && (
        <div className={styles.controls}>
          <Player walk={walk} />
          <input
            type="range"
            min={0}
            max={walk.last}
            value={walk.at}
            aria-label="Trace step"
            aria-valuetext={`Step ${walk.at} of ${walk.last} · ${step.label}`}
            onChange={(event) => select(event.target.valueAsNumber)}
          />
        </div>
      )}
      <div className={multiple ? styles.history : undefined}>
        {multiple && <Path steps={steps} engine={engine} current={walk.at} select={select} />}
        <div className={styles.snapshot}>
          <div className={styles.action} aria-live="polite" aria-atomic="true">
            {step.state !== undefined
              ? <span>TLC state {previous?.state !== undefined && `${previous.state} → `}{step.state}</span>
              : multiple && engine !== 'alloy' && <span>Step {previous && `${walk.at - 1} → `}{walk.at}</span>}
            <strong>{step.label}</strong>
            {step.source && <span>{step.source}</span>}
          </div>
          {renderState ? renderState(step, previous) : <StateTable engine={engine} step={step} previous={previous} />}
        </div>
      </div>
      {loop && (
        <p className={styles.loop}>
          {loop.stuttering ? 'The last state stutters.' : (
            <>{loop.action ? <strong>{loop.action}</strong> : 'The last state'} returns to{' '}
              {multiple
                ? <button type="button" onClick={() => select(loop.at)}>step {loop.at}</button>
                : <>step {loop.at}</>}.</>
          )}
        </p>
      )}
    </div>
  );
}

// On long paths, keep both endpoints and a short window around the selected step in direct reach.
function Path({ steps, engine, current, select }: {
  steps: TraceStep[]; engine: string; current: number; select: (at: number) => void;
}) {
  const last = steps.length - 1;
  const start = Math.max(1, Math.min(current - 2, last - 5));
  const indices = steps.length <= 9 ? steps.map((_, i) => i) : [0, start, start + 1, start + 2, start + 3, start + 4, last];
  return (
    <ol className={styles.path} aria-label="Recorded path">
      {indices.map((at, i) => {
        const step = steps[at]!;
        const gap = at - (indices[i - 1] ?? -1) - 1;
        const event = engine === 'quint' && step.values.event;
        return (
          <li key={at} value={at}>
            {gap > 0 && <span className={styles.gap}>{gap} intervening {gap === 1 ? 'state' : 'states'}</span>}
            <button type="button" aria-current={current === at ? 'step' : undefined} onClick={() => select(at)}>
              <span className={styles.number}>{at}</span>
              <span>
                {step.label}
                {typeof event === 'string' && <span className={styles.event}>event = {JSON.stringify(event)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function StateTable({ engine, step, previous, label }: {
  engine: string; step: TraceStep; previous?: TraceStep; label?: string;
}) {
  const [changesOnly, setChangesOnly] = useState(false);
  const rows = nativeRows(step, previous, engine);
  const changes = rows.filter((row) => row.change);
  const filter = previous && rows.length > 6;
  const visible = filter && changesOnly ? changes : rows;
  if (!rows.length) return <p>No state values reported.</p>;
  return (
    <>
      {filter && (
        <label className={styles.filter}>
          <input type="checkbox" checked={changesOnly} onChange={(event) => setChangesOnly(event.target.checked)} />
          Changes only ({changes.length} of {rows.length})
        </label>
      )}
      {!visible.length ? <p>No recorded values changed.</p> : (
        <table className={styles.state} aria-label={label ?? `State at ${step.label}`}>
          <thead>
            <tr>
              <th scope="col">Name</th>
              {previous && <th scope="col">Before</th>}
              <th scope="col">{previous ? 'After' : 'Value'}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.name} className={row.change ? styles.changed : undefined}>
                <th scope="row">{row.name} {row.change && <span>{row.change}</span>}</th>
                {previous && <td>{row.before ?? <i>absent</i>}</td>}
                <td>{row.value ?? <i>absent</i>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
