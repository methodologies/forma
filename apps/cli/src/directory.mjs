// A bare view offers the next choice. An explicit page, group or filter
// requests the entries themselves. Both use the same indexed membership.
import { theoryLabel } from '../../../library/src/browse.mjs';
import { shellArgument } from '../../../library/src/project.mjs';
import { indent } from './summary.mjs';

const amount = (n) => n === 1 ? '1 theory' : n + ' theories';
const flag = (path) => '--under' + (path.startsWith('-') ? '=' : ' ') + shellArgument(path);
const label = (row) => '  ' + row.label + '  ' + indent(row.detail ?? '');
const title = (r, text) => [r.title, text].filter(Boolean).join(' · ');

export function directoryLines(r, invocation, browse, selector) {
  const cli = invocation + (r.selection?.area ? ' --area=' + shellArgument(r.selection.area) : '');
  const view = cli + ' view';
  if (r.tree) return [title(r, 'Theory views'),
    ...r.branches.map((b) => '  '.repeat(b.path.split('/').length - 1) + b.path + ' · ' + b.count)];
  const children = Map.groupBy(r.branches, (b) => b.parent);
  const roots = children.get('') ?? [];
  const branch = r.branches.find((b) => b.path === r.under);
  const next = children.get(r.under) ?? [];
  if (browse === 'views' && roots.length > 1) {
    return [title(r, 'Views'), ...roots.flatMap((b) => {
      const group = children.get(b.path) ?? [];
      const preview = group.slice(0, 3).map((child) => child.name);
      if (group.length > preview.length) preview.push('…');
      return ['', b.name, ...preview.map((name) => '  ' + name), '  ' + view + ' ' + flag(b.path)];
    }), '', 'All paths · ' + view + ' --tree'];
  }
  if (browse && next.length) {
    const here = new Set(r.here);
    const local = r.groups.flatMap((g) => g.items.filter((item) => here.has(item.id)));
    return [title(r, r.under) + ' · ' + amount(branch.count), '',
      ...next.map((b) => '  ' + flag(b.path) + ' · ' + amount(b.count)),
      ...(local.length ? ['', 'Directly here', ...local.map(label)] : []),
      '', 'Open a branch · ' + view + ' ' + flag(next[0].path),
      'List this selection · ' + view + ' theories ' + flag(r.under),
      ...(branch.parent ? ['Up · ' + view + ' ' + flag(branch.parent)] :
        roots.length > 1 ? ['Views · ' + view] : []),
    ];
  }
  const first = r.groups[0]?.items[0];
  return [title(r, r.page[0].toUpperCase() + r.page.slice(1)), 'In ' + r.under,
    ...(next.length ? ['Branches · ' + view + ' ' + flag(r.under)] : []),
    ...r.groups.flatMap((g) => ['', g.name + ' · ' + g.items.length, ...g.items.flatMap((v) => [
      label(v) + (['theories', 'review'].includes(r.page) || !v.theories.length ? '' : ' · ' + v.theories.map(theoryLabel).join(', ')),
      ...(v.matchedModels ?? []).map((m) => '    ' + m.role + ' · ' + m.id + ' · ' + m.path.slice(v.id.length + 1)),
    ])]),
    ...(!first ? ['No matching entries.'] : []),
    ...(browse && first ? ['', 'Read · ' + cli + ' read ' + selector(first.id)] : []),
    ...(browse && branch.parent ? ['Up · ' + view + ' ' + flag(branch.parent)] : [])];
}
