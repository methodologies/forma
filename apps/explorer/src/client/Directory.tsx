import { Button } from 'react-aria-components';
import { branchGroups, selectGroups, theoryLabel } from '../../../../library/src/browse.mjs';
import type { Group, Sheet } from '../domain/reading.ts';
import { partName } from '../domain/system.ts';
import { Fold, Pick, To } from './primitives.tsx';
import { systemAt, type Route } from './route.ts';

type Branch = Sheet['view']['branches'][number];
type Props = { sheet: Sheet; route: Route; move: (next: Route) => void };

function selection(sheet: Sheet, route: Route) {
  const { branches } = sheet.view;
  return route.under ? branches.find((v) => v.path === route.under) : branches[0];
}

function listBranch(sheet: Sheet, route: Route) {
  const branch = selection(sheet, route);
  return route.scope && !branch?.theories.includes(route.scope) ? undefined : branch;
}

// An obsolete selection has no count. An empty list is meaningful only
// after its path, theory and group have all been resolved.
export function unavailableList(groups: readonly Group[], sheet: Sheet, route: Route) {
  if (!listBranch(sheet, route)) return 'branch';
  if (route.group && !groups.some((g) => g.name === route.group)) return 'group';
  return undefined;
}

// Each page contains references to its theories. Filter the list at the
// selected branch, leaving all the relationships on an opened item intact.
export function directory(groups: readonly Group[], sheet: Sheet, route: Route) {
  const branch = listBranch(sheet, route);
  if (!branch) return [];
  const matching = selectGroups(groups, { theory: route.scope, filter: route.filter, group: route.group,
    keys: branch.parent ? new Set(branch.theories) : undefined });
  return route.view && route.view !== 'project' ? matching : branchGroups(matching, sheet.view.branches, branch.path);
}

function Choices({ entries, value, label, pick, deeper }: {
  entries: readonly Branch[]; value?: string; label: string; pick: (b: Branch) => void; deeper?: Set<string>;
}) {
  if (!entries.length) return null;
  // Keep named routes in sight even on a wide tree. A selection from
  // the menu takes the last visible slot and keeps its pressed state.
  const wide = entries.length > 7 || entries.reduce((n, b) => n + b.name.length, 0) > 94;
  const current = entries.find((b) => b.path === value);
  const first = wide ? entries.slice(0, 4) : entries;
  const visible = current && !first.includes(current) ? first.with(-1, current) : first;
  const more = entries.filter((b) => !visible.includes(b));
  const [one, many] = label === 'View' ? ['view', 'views'] : ['branch', 'branches'];
  return <div className={label === 'View' ? 'viewTabs' : 'branchChoices'} role="group" aria-label={label}>
    {visible.map((b) => <Button key={b.path} className="branchChoice" aria-pressed={b.path === value}
      onPress={() => pick(b)}>{b.name}{label !== 'View' && <span>{b.theories.length}</span>}
      {deeper?.has(b.path) && <span aria-hidden="true" className="deeper">›</span>}
    </Button>)}
    {!!more.length && <Pick label={more.length + ' more ' + (more.length === 1 ? one : many)}
      choices={more.map((b) => [b.path, b.name + ' · ' + b.theories.length])}
      select={(key) => pick(more.find((b) => b.path === key)!)} />}
  </div>;
}

function lineage(branches: readonly Branch[], start: Branch | undefined) {
  const path = [];
  for (let b = start; b; b = branches.find((v) => v.path === b?.parent)) path.unshift(b);
  return path;
}

// A direct link to a theory has no browsing history. Offer the nearest
// group in each view so its other neighbours are still reachable.
export function Placements({ sheet, theory }: { sheet: Sheet; theory: string }) {
  const { branches } = sheet.view;
  const routes = branches.filter((b) => b.theories.includes(theory));
  const parents = new Set(routes.map((b) => b.parent));
  const paths = routes.filter((b) => b.parent && !parents.has(b.path));
  const locations = [...sheet.system.participants, ...sheet.system.interactions].filter((p) => p.theories.includes(theory));
  if ((sheet.theories.length < 2 || !paths.length) && !locations.length) return null;
  return <div className="placements">
    <Fold title="Theory paths">
      <nav aria-label="Theory paths">
        {locations.length > 0 && <div>
          <h2 className="eyeline">System</h2>
          {locations.map((p) => <To key={p.id} to={systemAt(p.id)}>{partName(sheet.system, p.id)}</To>)}
        </div>}
        {paths.length > 0 && <div>
          <h2 className="eyeline">Related theories</h2>
          {paths.map((b) => <To key={b.path} to={{ under: b.path }}>
            {lineage(branches, b).map((v) => v.name).join(' / ')}
          </To>)}
        </div>}
      </nav>
    </Fold>
  </div>;
}

export function Views({ sheet, route, move }: Props) {
  const { branches } = sheet.view;
  const roots = branches.filter((b) => !b.parent);
  const branch = selection(sheet, route);
  return <>
    <Choices entries={roots} value={lineage(branches, branch)[0]?.path} label="View"
      pick={(b) => move({ under: b.path, scope: undefined })} />
    {route.scope && branch?.theories.includes(route.scope) && <Button className="plain"
      aria-label={'Clear theory filter ' + theoryLabel(route.scope)} onPress={() => move({ scope: undefined })}>
      {theoryLabel(route.scope)} <span aria-hidden="true">×</span>
    </Button>}
  </>;
}

export function Branches({ route, sheet, move }: Props) {
  const { branches } = sheet.view;
  const branch = selection(sheet, route);
  const { scope, under, view, layout } = route;
  // A regrouping can leave both names valid but their intersection empty.
  const outside = scope && !branch?.theories.includes(scope) && sheet.theories.some((t) => t.key === scope);
  const follow = outside && <To to={{ view, scope, layout }}>Show {theoryLabel(scope)} across the project</To>;
  if (!branch) return <p role="status">The branch “{under}” is unavailable in this reading. {follow}</p>;
  return <>
    <BranchPath {...{ branches, branch, move }} />
    {outside && <p role="status">The theory “{theoryLabel(scope)}” is outside “{under}”. {follow}</p>}
  </>;
}

function BranchPath({ branches, branch, move }: { branches: readonly Branch[]; branch: Branch; move: Props['move'] }) {
  const children = branches.filter((b) => b.parent === branch.path);
  const path = lineage(branches, branch);
  const levels = children.length ? path : path.slice(0, -1);
  const deeper = new Set(branches.map((v) => v.parent));
  const pick = (b: Branch) => move({ under: b.path, scope: undefined });
  if (!levels.length || (!branch.parent && children.length === 1 && !deeper.has(children[0]!.path))) return null;
  return <nav className="branchPath" aria-label="Browse theories">
    {levels.map((b, level) => <div className="branchLevel" key={b.path}>
      <Button className="branchChoice parentChoice" aria-pressed={!path[level + 1]} onPress={() => pick(b)}>
        {b.parent ? 'All in ' + b.name : 'All'}<span>{b.theories.length}</span>
      </Button>
      <Choices entries={branches.filter((v) => v.parent === b.path)} value={path[level + 1]?.path}
        label={level ? 'Branches in ' + b.name : 'Branches'} pick={pick} deeper={deeper} />
    </div>)}
  </nav>;
}

// Bound the initial reading, including projects without any chosen
// classification. Carry the page in the address for Back and reload.
export const pageSize = 12;
export function pageRange(total: number, route: Route) {
  const last = Math.ceil(total / pageSize);
  const requested = Number(route.page);
  const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, last || 1) : 1;
  const start = (page - 1) * pageSize;
  return { start, page, last, total };
}

// A page can show `more` entries of another kind once its groups end.
export function slicePage(groups: readonly Group[], route: Route, more = 0) {
  const total = groups.reduce((n, g) => n + g.items.length, more);
  const { start, page, last } = pageRange(total, route);
  let n = 0;
  const part = groups.flatMap((g) => {
    const items = g.items.slice(Math.max(0, start - n), Math.max(0, start + pageSize - n));
    n += g.items.length;
    return items.length ? [{ ...g, items, total: g.items.length }] : [];
  });
  return { groups: part, start, page, last, total };
}

export function Pager({ route, start, page, last, total }: {
  route: Route; start: number; page: number; last: number; total: number;
}) {
  if (last < 2) return null;
  return <div className="pager">
    {page > 1 && <To to={{ ...route, page: page === 2 ? undefined : String(page - 1) }}>Previous</To>}
    <span>{start + 1}–{Math.min(start + pageSize, total)} of {total}</span>
    {page < last && <To to={{ ...route, page: String(page + 1) }}>Next</To>}
  </div>;
}
