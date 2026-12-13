// A drawing of the author's declarations. There is no implied initial state, order or recorded walk.
import Elk, { type ELK, type ElkNode, type ElkShape } from 'elkjs/lib/elk.bundled.js';
import { useEffect, useId, useRef, useState } from 'react';
import type { Edition } from '../../../domain/intent.ts';
import { plural } from '../../../domain/words.ts';
import { declarationId } from '../../app/address.ts';
import { useLoad } from '../../data/load.ts';
import { PageLink } from '../../ui/PageLink.tsx';
import text from '../../ui/text.module.css';
import styles from './Transitions.module.css';

type Move = Edition['transitions'][number];
const involves = (t: Move, id: string) => t.from === id || t.action === id || t.to === id;

export function Transitions({ edition, selected }: { edition: Edition; selected?: string }) {
  const { subjects, transitions } = edition;
  const [show, setShow] = useState(selected ?? '');
  const ids = new Set(transitions.flatMap((t) => [t.from, t.action, t.to]));
  const subject = subjects.find((s) => s.id === show && ids.has(s.id));
  const visible = subject ? transitions.filter((t) => involves(t, show)) : transitions;
  const choose = (id: string) => setShow(show === id ? '' : id);
  return (
    <section aria-labelledby="transitions" className={styles.panel}>
      <h3 className={text.cap} id="transitions" tabIndex={-1}>Declared transitions</h3>
      <p>The author declares these moves. The diagram does not establish reachability.</p>
      {show && !subject && <p role="status">No declared transition involves {show} in this revision.</p>}
      <Drawing transitions={transitions} show={subject?.id} choose={choose} />
      <div className={styles.filter}>
        <label>
          <span className={text.cap}>Show moves involving </span>
          <select value={subject?.id ?? ''} onChange={(event) => setShow(event.target.value)}>
            <option value="">All states and actions</option>
            {subjects.filter((s) => ids.has(s.id)).map((s) => <option key={s.id}>{s.id}</option>)}
          </select>
        </label>
        <span role="status">{plural(visible.length, 'transition')}</span>
      </div>
      {subject && (
        <div className={styles.definition}>
          <PageLink to={declarationId(subject.id)}>{subject.id}</PageLink>
          <span>{subject.meaning}</span>
          <button onClick={() => setShow('')}>Show all</button>
        </div>
      )}
      <ul aria-label="Declared moves" className={styles.moves}>
        {visible.map(({ from, action, to, when }, i) => (
          <li key={i}>
            <div>
              <PageLink to={declarationId(from)}>{from}</PageLink>
              {' → '}<PageLink to={declarationId(action)}>{action}</PageLink>
              {' → '}<PageLink to={declarationId(to)}>{to}</PageLink>
            </div>
            {when && <div className={styles.condition}><span className={text.cap}>When </span>{when}</div>}
          </li>
        ))}
      </ul>
    </section>
  );
}

const labelFor = (id: string, narrow: boolean) => narrow ? id.slice(id.indexOf(':') + 1) : id;

// Split at the same hyphens the browser uses. A name such as "gap-publication"
// needs room for its longest word, even if it fits into two shorter lines by count.
function labelSize(label: string, perLine: number, state: boolean) {
  let lines = 1;
  let widest = 0;
  while (label.length > perLine) {
    const end = label.lastIndexOf('-', perLine - 1) + 1 || perLine;
    widest = Math.max(widest, end);
    label = label.slice(end);
    lines++;
  }
  // The 12px monospace face uses 7.2px per character. Leave room for
  // the double selection rule and keep even a one-letter state tappable.
  const width = Math.max(40, Math.ceil(Math.max(widest, label.length) * 7.5) + 8);
  return { width, height: Math.max(40, lines * 16 + (state ? 18 : 12)) };
}

let layout: ELK | undefined;

// Give every declaration its own edge and action label, including parallel moves and self-loops.
async function arrange(transitions: Move[], available: number) {
  layout ??= new Elk();
  const narrow = available < 540;
  const states = new Set(transitions.flatMap((t) => [t.from, t.to]));
  const perLine = available < 330 ? 11 : narrow ? 14 : 26;
  const size = (id: string, state: boolean) => labelSize(labelFor(id, narrow), perLine, state);
  // A long chain can exceed even a desktop column. Turn it down the page
  // and put action labels on their paths before resorting to scrolling.
  const graph = (down: boolean): ElkNode => ({
    id: 'declarations',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': down ? 'DOWN' : 'RIGHT',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.spacing.edgeLabel': '5',
      'elk.spacing.edgeEdge': '12',
      'elk.spacing.nodeNode': narrow ? '8' : '20',
      'elk.layered.spacing.nodeNodeBetweenLayers': narrow ? '13' : '22',
      'elk.padding': '[top=12,left=6,bottom=12,right=6]',
    },
    children: Array.from(states, (id) => ({ id, ...size(id, true) })),
    edges: transitions.map(({ from, action, to }, i) => ({
      id: String(i), sources: [from], targets: [to],
      labels: [{ text: action, ...size(action, false), layoutOptions: {
        'elk.edgeLabels.placement': 'CENTER', 'elk.edgeLabels.inline': String(down),
      } }],
    })),
  });
  if (!narrow) {
    const across = await layout.layout(graph(false));
    if (across.width !== undefined && across.width <= available) return across;
  }
  return layout.layout(graph(true));
}

const box = ({ x, y, width, height }: ElkShape) => ({ left: x, top: y, width, height });

function Drawing({ transitions, show, choose }: { transitions: Move[]; show?: string; choose(id: string): void }) {
  const marker = useId();
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      // Reserve space in 30px increments so dragging a window does not
      // redraw at every pixel. Ignore the diagram's own scrollbars.
      const room = entry.target.getBoundingClientRect().width;
      setWidth(Math.floor(room / 30) * 30);
    });
    if (frame.current) observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  const narrow = width < 540;
  const load = useLoad(JSON.stringify([width, transitions]), () => width ? arrange(transitions, width) : Promise.resolve(undefined));
  const drawing = load.state === 'ready' ? load.value : undefined;
  return (
    <div ref={frame} className={styles.frame} data-diagram="" aria-busy={!width || load.state === 'pending'}>
      {load.state === 'failed' && <p>The diagram could not be drawn. The list gives each declared move.</p>}
      {drawing && (
        <div className={styles.map} style={{ width: drawing.width, height: drawing.height }} role="group" aria-label="Transition diagram">
          <svg width={drawing.width} height={drawing.height} aria-hidden="true">
            <defs>
              <marker id={marker} viewBox="0 0 8 8" markerWidth="8" markerHeight="8"
                refX="8" refY="4" markerUnits="userSpaceOnUse" orient="auto">
                <path d="M0 0L8 4L0 8Z" fill="var(--blue-7)" />
              </marker>
            </defs>
            {drawing.edges?.map((edge) => {
              const active = show && involves(transitions[Number(edge.id)]!, show);
              return edge.sections?.map((section) => (
                <polyline key={section.id} className={active ? styles.selected : undefined}
                  points={[section.startPoint, ...(section.bendPoints ?? []), section.endPoint].map(({ x, y }) => x + ',' + y).join(' ')}
                  markerEnd={'url(#' + marker + ')'} />
              ));
            })}
          </svg>
          {drawing.children?.map((state) => (
            <button key={state.id} style={box(state)} className={styles.state} aria-label={state.id}
              aria-pressed={show === state.id} onClick={() => choose(state.id)}>{labelFor(state.id, narrow)}</button>
          ))}
          {drawing.edges?.map((edge) => {
            const label = edge.labels?.[0];
            const { action, from, to, when } = transitions[Number(edge.id)]!;
            return label && (
              <button key={edge.id} style={box(label)} className={styles.action}
                aria-label={action + ' from ' + from + ' to ' + to + (when ? ' when ' + when : '')}
                aria-pressed={show === action}
                onClick={() => choose(action)}>{labelFor(action, narrow)}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}
