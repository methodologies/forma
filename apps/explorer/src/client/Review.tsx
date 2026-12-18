import type { Outline, Work } from '../domain/reading.ts';
import { directory, slicePage, Pager } from './Directory.tsx';
import { Filters, GroupTitle, theoryLabel, visible, type Page } from './Filters.tsx';
import { Empty, NextStep, Passage, Rule, State, To } from './primitives.tsx';
import { experimentAt, type Route } from './route.ts';

function destination(w: Work): Route | null {
  switch (w.kind) {
    case 'link': return { theory: w.theory, view: 'intent', link: w.root + '#' + w.id };
    case 'finding': return { theory: w.theory, view: 'findings', finding: w.id };
    case 'model': return { theory: w.theory, view: 'models' };
    case 'experiment': return experimentAt(w.theory, w.id);
    default: return w.state === 'open' ? { theory: w.theory } : null;
  }
}

type Gap = Outline['gaps'][number] & { theory: string };

function gapTarget(g: Gap): Route {
  if (g.link) return { theory: g.theory, view: 'intent', link: g.link };
  if (g.kind === 'boundary') return experimentAt(g.theory, g.id);
  return { theory: g.theory, view: 'models', model: g.id };
}

const gapHeadings: Record<string, string> = {
  boundary: 'Joining refinements', refinement: 'Refinement', conformance: 'Conformance', check: 'Evidence for a Check',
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
    <p className="context">A gap can be intentional. Check it before using a result to support a broader claim.</p>
    {[...groups].map(([key, entries]) => <Passage key={key} margin={<>
      <h4>{entries[0].link ? 'Intent Checks' : entries[0].kind === 'boundary' ? 'Experiments' : 'Models'}</h4>
      {entries.map((g) => <p key={g.theory + '#' + (g.link ?? g.id)}>
        <To to={gapTarget(g)}>{theoryLabel(g.theory)} · {g.root && <>{g.root} · </>}{g.id}</To>
      </p>)}
    </>}>
      <h3>{gapHeadings[entries[0].kind] ?? entries[0].kind}</h3>
      <p>{entries[0].message}</p>
    </Passage>)}
  </>;
}

export function WorkList({ work }: { work: readonly Work[] }) {
  return work.map((w, i) => {
    const target = destination(w);
    return <Passage key={i} margin={<><h4>Next step</h4><NextStep work={w} /></>}>
      <div className="eyeline"><span className="exactPath">{theoryLabel(w.theory)}</span> · <State state={w.state} /></div>
      <h3>{target ? <To to={target}>{w.kind} · {w.root && <>{w.root} · </>}{w.id}</To> : w.id}</h3>
      {w.reasons.map((r, i) => <p key={i}>{r}</p>)}
    </Passage>;
  });
}

export function Review({ sheet, route, go, local }: Page & { local?: string }) {
  const work = [...sheet.issues, ...sheet.theories.flatMap((t) => t.review)];
  const gaps = sheet.theories.flatMap((t) => t.gaps.map((g) => ({ ...g, theory: t.key })));
  const groups = visible(sheet.view.pages.review, { scope: local });
  const filtered = local ? visible(groups, route) : directory(groups, sheet, route);
  const { groups: result, ...range } = slicePage(filtered, route);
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
    {!result.length && !!groups.length && <p className="empty">No matching items.</p>}
    {tasks.map((group) => <section key={group.name}>
      <GroupTitle group={group} />
      <WorkList work={group.items.map((v) => work[Number(v.id)]!)} />
    </section>)}
    {!!open.length && <Gaps gaps={open} />}
    {pager}
  </>;
}
