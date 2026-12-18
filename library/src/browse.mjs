// Pure operations shared by terminal, live reader and offline export.
// Display labels never replace stored addresses, commands or citations.
export const theoryLabel = (key) => key.replace(/(^|\/)forma\/(?:theories\/)?(?=[^/]+$)/, '$1');

// Address of the theory owning a declaration. A cross-area experiment
// can refer to a declaration outside the selected reading.
export function theoryOf(path) {
  const parts = path.split('/');
  const at = parts.indexOf('forma');
  if (at < 0 || parts.length <= at + 2) return;
  if (parts[at + 1] === 'components') return;
  const end = at + (parts[at + 1] === 'theories' ? 3 : 2);
  if (parts.length > end) return parts.slice(0, end).join('/');
}

export function matches(filter, ...terms) {
  const words = filter.trim().toLowerCase().split(/\s+/);
  const haystack = terms.join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
}

export function selectGroups(groups, { group, theory, keys, filter = '' } = {}) {
  return groups.filter((g) => !group || g.name === group).map((g) => ({
    ...g,
    items: g.items.filter((item) => (!theory || item.theories.includes(theory)) &&
      (!keys || item.theories.some((key) => keys.has(key))) &&
      matches(filter, g.name, item.id, item.label, item.detail, item.search)),
  })).filter((g) => g.items.length);
}

// A branch count always includes every member. Only use child headings
// when they partition the parent. Otherwise the routes carry the counts
// and the parent lists each theory once.
export function branchGroups(groups, branches, path) {
  const branch = branches.find((b) => b.path === path);
  if (!branch) return [];
  const rows = new Map(groups.flatMap((group) => group.items.map((item) => [item.id, item])));
  const children = branches.filter((b) => b.parent === path);
  const members = children.flatMap((b) => b.theories);
  const split = members.length === branch.theories.length && new Set(members).size === members.length;
  return (split ? children : [branch]).map((b) => ({
    name: b.name, items: b.theories.map((key) => rows.get(key)).filter(Boolean),
  })).filter((g) => g.items.length);
}
