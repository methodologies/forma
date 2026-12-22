import { gapHeading, narrowed, partial, readAt } from '../../../../library/src/wording.mjs';
import type { Sheet, Work } from '../domain/reading.ts';
import { TopicLink } from './components/links.tsx';
import { directory, pageSize, slicePage, Pager } from './Directory.tsx';
import { Filters, GroupTitle, theoryLabel, visible, type Page } from './Filters.tsx';
import { collection, Empty, NextStep, Passage, Reasons, Rule, State, To, Unsearched } from './primitives.tsx';
import { experimentAt, type Route } from './route.ts';

// What cannot be read has no page of its own.
function destination(w: Work, sheet: Sheet): Route | null {
  switch (w.kind) {
    case 'link': return { theory: w.theory, view: 'intent', link: w.root + '#' + w.id };
    case 'finding': return { theory: w.theory, view: 'findings', finding: w.id };
    case 'model': return { theory: w.theory, view: 'models', model: w.id };
    case 'experiment': return experimentAt(w.theory, w.id);
    // A review can outlive its experiment as well as its run.
    case 'review': return sheet.theories.some((t) => t.key === w.theory && t.experiments.some((q) => q.id === w.id)) ?
      experimentAt(w.theory, w.id) : { theory: w.theory };
    default: return sheet.theories.some((t) => t.key === w.theory) ? { theory: w.theory } : null;
  }
}

type Gap = Sheet['gaps'][number];

function gapTarget(g: Gap): Route {
  if (g.link) return { theory: g.theory, view: 'intent', link: g.link };
  if (g.kind === 'boundary' || g.kind === 'fault' || g.kind === 'control') return experimentAt(g.theory, g.id);
  if (g.kind === 'assumption' || g.kind === 'property') return { theory: g.owner ?? g.theory, view: 'models', subject: g.id };
  return { theory: g.theory, view: 'models', model: g.id };
}

const gapPlaces: Record<string, string> = {
  check: 'Intent Checks', boundary: 'Experiments', fault: 'Experiments', control: 'Experiments', assumption: 'Vocabulary', property: 'Vocabulary',
};

function Gaps({ gaps }: { gaps: readonly Gap[] }) {
  const groups = new Map<string, [Gap, ...Gap[]]>();
  for (const g of gaps) {
    const key = g.kind + '/' + g.message;
    const group = groups.get(key);
    if (group) group.push(g);
    else groups.set(key, [g]);
  }
  return <>
    <Rule>Gaps in the argument</Rule>
    <p className="context">A gap can be intentional. An empty list says nothing about how strong a property is.
      What a theory assumes for itself alone is not in the list, because nothing could examine it.</p>
    {[...groups].map(([key, entries]) => <Passage key={key} margin={<>
      <h4>{gapPlaces[entries[0].kind] ?? 'Models'}</h4>
      {entries.map((g) => <p key={g.theory + '#' + (g.link ?? g.id)}>
        <To to={gapTarget(g)}>{theoryLabel(g.theory)} · {collection(g.root)}{g.id}</To>
      </p>)}
    </>}>
      <h3>{gapHeading(entries[0].kind)}</h3>
      <p>{entries[0].message}</p>
    </Passage>)}
  </>;
}

type Unexamined = NonNullable<Sheet['unexamined']>;
const ofKind = (entries: Unexamined, kind: Unexamined[number]['kind']) => entries.filter((v) => v.kind === kind);

// A single theory cannot show this. Another one might examine the same
// entry, so the Library reports it only for a complete reading. Otherwise
// say so, since an empty list would say too much.
function Reliance({ sheet, entries, last }: { sheet: Sheet; entries: Unexamined; last: boolean }) {
  const { system } = sheet, circular = last ? sheet.circular ?? [] : [];
  const properties = ofKind(entries, 'property'), assumptions = ofKind(entries, 'assumption');
  return <>
    {!!properties.length && <>
      <Rule>Stated and not examined</Rule>
      <p className="context">No experiment or finding in the project examines these properties.</p>
      <ul className="accountList">{properties.map((v) => <li key={v.ref}><TopicLink system={system} address={v.ref} /></li>)}</ul>
    </>}
    {!!(assumptions.length + circular.length) && <Rule>Taken for granted</Rule>}
    {!!assumptions.length && <>
      <p className="context">Something here relies on each of these assumptions. No experiment or finding in the project examines it.</p>
      <ul className="accountList">{assumptions.map((v) => <li key={v.ref}>
        <TopicLink system={system} address={v.ref} /><p><strong>Fails when</strong> {v.failsWhen}</p></li>)}</ul>
    </>}
    {circular.map((path) => <Passage key={path.join()} margin={<h4>Reasons in a circle</h4>}>
      <h3>Each of these rests on the next</h3>
      {path.map((ref, i) => <p key={i}><TopicLink system={system} address={ref} /></p>)}
    </Passage>)}
    {last && sheet.incomplete && <p className="context">{partial}</p>}
  </>;
}

export function WorkList({ work, sheet }: { work: readonly Work[]; sheet: Sheet }) {
  return work.map((w, i) => {
    const target = destination(w, sheet);
    return <Passage key={i} margin={<><h4>Next step</h4><NextStep work={w} /></>}>
      <div className="eyeline"><span className="exactPath">{theoryLabel(w.theory)}</span> · <State state={w.state} /></div>
      <h3>{target ? <To to={target}>{w.kind} · {collection(w.root)}{w.id}</To> : w.id}</h3>
      <Reasons {...w} then={readAt[w.kind]} />
    </Passage>;
  });
}

export function Review({ sheet, route, go, local }: Page & { local?: string }) {
  const work = [...sheet.issues, ...sheet.theories.flatMap((t) => t.review)];
  const { gaps } = sheet;
  const groups = visible(sheet.view.pages.review, { scope: local });
  const filtered = local ? visible(groups, route) : directory(groups, sheet, route);
  const whole = !local && !route.scope && !route.under && !route.group && !route.filter;
  const unexamined = whole && sheet.unexamined ? [...ofKind(sheet.unexamined, 'property'), ...ofKind(sheet.unexamined, 'assumption')] : [];
  const { groups: result, ...range } = slicePage(filtered, route, unexamined.length);
  const from = range.start - (range.total - unexamined.length), last = range.page >= range.last;
  const pager = <Pager route={route} {...range} />;
  const tasks = result.filter((g) => !g.items[0]?.id.startsWith('gap-'));
  const open = result.flatMap((g) => g.items.filter((v) => v.id.startsWith('gap-')).map((v) => gaps[Number(v.id.slice(4))]!));
  const any = work.some((w) => !local || w.theory === local);
  return <>
    <Filters {...{ groups, route, go }} sheet={local ? undefined : sheet} label={any || !gaps.length ? 'review' : 'gaps'} />
    {pager}
    {!any && <Empty title="No outstanding review">
      Check for omitted dependencies and changes to external assumptions.</Empty>}
    {!!tasks.length && <Rule>Changes to review</Rule>}
    {!filtered.length && !!groups.length && <p className="empty">No matching items.</p>}
    {tasks.map((group) => <section key={group.name}>
      <GroupTitle group={group} />
      <WorkList sheet={sheet} work={group.items.map((v) => work[Number(v.id)]!)} />
    </section>)}
    {!!open.length && <Gaps gaps={open} />}
    {whole ? <Reliance {...{ sheet, last }} entries={unexamined.slice(Math.max(0, from), Math.max(0, from + pageSize))} /> :
      last && <p className="context">{narrowed}</p>}
    {!local && <Unsearched sheet={sheet} />}
    {pager}
  </>;
}
