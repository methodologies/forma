import type { Account, Behaviour } from '../../domain/accounts.ts';
import { Missing, Passage, Pick, To } from '../primitives.tsx';
import { topicAt, type Go } from '../route.ts';

// Each visit follows a declared edge. There is no distinguished start,
// unique next state or implied run. Keep loops and alternative arrivals.
export function Transitions({ account, entry, state, go }: {
  account: Account; entry: Behaviour; state: string; go: Go;
}) {
  const base = topicAt('behaviour', account.component + '/' + entry.id);
  const edges = entry.transitions ?? [];
  const states = new Set(edges.flatMap((t) => [t.from, t.to]));
  const words = new Map(account.subjects.map((term) => [term.id, term]));
  const label = (id: string) => words.get(id)?.title ?? id.slice(id.indexOf(':') + 1).replaceAll('-', ' ');
  const names = new Map<string, number>();
  for (const id of states) names.set(label(id), (names.get(label(id)) ?? 0) + 1);
  const name = (id: string) => (names.get(label(id)) ?? 0) > 1 ? label(id) + ' · ' + id : label(id);
  const at = (state: string) => ({ ...base, state });
  if (!states.has(state)) return <Missing item="State" to={base}>Return to the behaviour</Missing>;
  const next = edges.filter((t) => t.from === state);
  const actions = new Map<string, typeof next>();
  for (const step of next) {
    if (!actions.has(step.action)) actions.set(step.action, []);
    actions.get(step.action)!.push(step);
  }
  const incoming = edges.filter((t) => t.to === state && t.from !== state);
  return <Passage className="statechart" margin={<>
    <h3 className="eyeline">States and transitions</h3>
    <Pick label="State" value={state} choices={Array.from(states, (id) => [id, name(id)])}
      select={(id) => go(at(id))} />
    <p>The author describes the possible steps here. No model runs as you follow them.</p>
    {!!incoming.length && <><h4>Into this state</h4>
      {incoming.map((t, i) => <p key={i}><To to={at(t.from)}>{name(t.from)}</To> · {label(t.action)}
        {t.when && <> · {t.when}</>}</p>)}</>}
  </>}>
    <div className="chartFrom">
      <h2 tabIndex={-1} data-destination="nearest">{name(state)}</h2>
      <p>{words.get(state)?.meaning}</p>
    </div>
    {next.length ? <ul className="chartOut" aria-label="Possible transitions">{Array.from(actions, ([action, choices]) =>
      <li key={action}>
        <h3>{label(action)}</h3>
        {choices.map((t, i) => <div className="chartChoice" key={i}>
          {t.when && <p>{t.when}</p>}
          {t.effect && <p className="effect">{t.effect}</p>}
          <div className="chartTo">{t.to === state ? <>Remains in {name(state)}</> :
            <><span aria-hidden="true">→ </span><To to={at(t.to)}>{name(t.to)}</To></>}</div>
        </div>)}
      </li>)}</ul> : <p className="asideText">This behaviour describes no further step from here.</p>}
    <p><To to={base}>Return to {entry.title}</To></p>
  </Passage>;
}
