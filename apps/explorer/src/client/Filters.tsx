import type { ReactNode } from 'react';
import { Button } from 'react-aria-components';
import { selectGroups, theoryLabel } from '../../../../library/src/browse.mjs';
import type { Group, Sheet } from '../domain/reading.ts';
import { Branches, directory, unavailableList, Views } from './Directory.tsx';
import { Pick } from './primitives.tsx';
import type { Go, Route } from './route.ts';

export { theoryLabel };
export type Page = { sheet: Sheet; route: Route; go: Go };

export function sections<T>(values: readonly T[], key: (v: T) => string, name: (v: T) => string,
  words: (v: T) => (string | undefined)[]): Group[] {
  const groups = new Map<string, { name: string; items: Group['items'][number][] }>();
  for (const value of values) {
    const section = name(value);
    if (!groups.has(section)) groups.set(section, { name: section, items: [] });
    groups.get(section)!.items.push({ id: key(value), label: '', detail: '', theories: [], search: words(value).join(' ') });
  }
  return [...groups.values()];
}

const size = (groups: readonly Group[]) => groups.reduce((n, g) => n + g.items.length, 0);
export const ids = (groups: readonly Group[]) => new Set(groups.flatMap((g) => g.items.map((v) => v.id)));

export function visible(groups: readonly Group[], route: Route) {
  return selectGroups(groups, { filter: route.filter, group: route.group, theory: route.scope });
}

export function GroupTitle({ group }: { group: Group & { total?: number } }) {
  return <h2 className="groupTitle">{group.name}<span>{group.total ?? group.items.length}</span></h2>;
}

function Sections({ groups, matching, active, change }: {
  groups: readonly Group[]; matching: readonly Group[]; active?: string; change: (value?: string) => void;
}) {
  const counts = new Map(matching.map((g) => [g.name, g.items.length]));
  // User-defined names can contain punctuation, including sentinel values.
  // The position identifies a control, never a saved selection.
  const entries = [{ name: 'All', count: size(matching) },
    ...groups.map((g) => ({ name: g.name, count: counts.get(g.name) ?? 0 }))];
  const current = active ? entries.findIndex((g, i) => i > 0 && g.name === active) : 0;
  if (groups.length < 2 && !active) return null;
  const long = entries.length > 8 || entries.reduce((sum, e) => sum + e.name.length, 0) > 107;
  return <>
    {!long && <div className="groupTabs" role="group" aria-label="Groups">
      {entries.map(({ name, count }, i) => <Button className="groupTab" key={i} aria-pressed={i === current}
        onPress={() => change(i ? name : undefined)}>{name}<span>{count}</span></Button>)}
    </div>}
    <div className={long ? 'groupPick' : 'groupPick narrow'}>
      <Pick label="Group" value={current < 0 ? undefined : String(current)}
        choices={entries.map((g, i) => [String(i), (i ? g.name : 'All groups') + ' · ' + g.count])}
        select={(i) => change(Number(i) ? entries[Number(i)]?.name : undefined)} />
    </div>
  </>;
}

function Jump({ route, groups, go, label }: {
  route: Route; groups: readonly Group[]; go: Go; label: string;
}) {
  if (!route.theory) return null;
  const type = route.view ?? 'findings';
  const options = groups.flatMap((g) => g.items);
  if (!options.length || !['findings', 'experiments', 'intent', 'models'].includes(type)) return null;
  const base = { theory: route.theory, view: route.view, part: route.part, group: route.group };
  const target = (id: string): Route => type === 'findings' ? { finding: id } : type === 'intent' ? { link: id } :
    type === 'experiments' ? { experiment: id } : id.includes(':') ? { subject: id } : { model: id };
  const value = type === 'models' ? route.subject ?? route.model :
    type === 'intent' ? route.link : type === 'experiments' ? route.experiment : route.finding;
  return <Pick label={'Browse ' + label} value={value} choices={options.map((row) => [row.id, row.label || row.id])}
    select={(id) => go({ ...base, ...target(id) })} />;
}

export function Filters({ groups, route, go, label, sheet, children, onChange }: {
  groups: readonly Group[]; route: Route; go: Go; label: string; sheet?: Sheet; children?: ReactNode;
  onChange?: (next: Route) => Route;
}) {
  const { theory, view, group, scope, filter, layout, under } = route;
  const selected = route.file ?? route.link ?? route.finding ?? (!theory ? route.subject : undefined);
  const active = group || scope || filter || selected || under || route.model || route.subject;
  const base = { theory, view, part: route.part, group, scope, layout, under };
  const update = (changes: Route, visit = false) => {
    const next = { ...base, ...changes };
    go(onChange ? onChange(next) : next, visit ? 'visit' : 'adjust');
  };
  const move = (changes: Route) => update({ group: undefined, ...changes }, true);
  const unavailable = sheet && unavailableList(groups, sheet, route);
  const matching = sheet ? directory(groups, sheet, { ...route, group: undefined }) :
    selectGroups(groups, { filter });
  const shown = selected ? Number(groups.some((g) => g.items.some((row) => row.id === selected || row.label === selected))) :
    group ? matching.find((g) => g.name === group)?.items.length ?? 0 : size(matching);
  const lost = scope && sheet && !sheet.theories.some((t) => t.key === scope) ? theoryLabel(scope) :
    group && !groups.some((g) => g.name === group) ? group : undefined;
  const total = size(groups);
  const noun = total === 1 ? ({ theories: 'theory', 'map entries': 'map entry', 'theories with results': 'theory with results',
    'models and subjects': 'model or subject' } as Record<string, string>)[label] ?? label.replace(/s$/, '') : label;
  const grouped = !sheet || (view && view !== 'project');
  return <div className="filters" role="group" aria-label={'Browse ' + label}>
    <div className="filterRow">
      {sheet ? <Views {...{ route, sheet, move }} /> :
        <Jump groups={visible(groups, route)} {...{ route, go, label }} />}
      <div className="filterMeta">
        {!unavailable && <span className="caption" role="status">{active && total !== shown ? shown + ' of ' : ''}{total} {noun}</span>}
        {active && <Button className="plain" onPress={() => update({ group: undefined, scope: undefined, under: undefined })}>Reset</Button>}
        {children}
      </div>
    </div>
    {sheet && <Branches {...{ route, sheet, move }} />}
    {grouped && unavailable !== 'branch' &&
      <Sections groups={groups} matching={matching} active={group} change={(v) => update({ group: v })} />}
    {lost && <p className="asideText">The selection “{lost}” is unavailable in this reading.</p>}
    {filter && <p className="asideText">This saved address filters on “{filter}”.</p>}
  </div>;
}
