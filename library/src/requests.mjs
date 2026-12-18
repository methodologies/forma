// JSON objects can arrive with different member order from two adapters.
// Compare the recorded values, including ordered lists and exact integer tags.
export function equal(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => equal(v, b[i]));
  if (Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) =>
    Object.hasOwn(b, k) && equal(a[k], b[k]));
}

function commonRequests(x, y) {
  let i = 0;
  while (i < x.length && i < y.length && equal(x[i].request, y[i].request)) i++;
  return i;
}

function alternatives(choices, selected) {
  if (!selected || selected.length < 2) return [];
  return choices.flatMap((v, i) => commonRequests(v, selected) === selected.length ? [i + 1] : []);
}

// Compare full requests including reset. Equal steps can hide different
// requests, and equal replies can disagree with one of the predictions.
export function requestComparison(left, a, right, b) {
  const first = left[a - 1], second = right[b - 1];
  const shared = commonRequests(first, second);
  const result = { shared, left: first.length, right: second.length };
  if (shared === Math.min(first.length, second.length)) return result;
  return { ...result, leftPaths: alternatives(left, second), rightPaths: alternatives(right, first) };
}

// With one failure and no explicit path, start at the same input on
// both sides if the complete failing sequence identifies a single peer.
export function pairedPaths(left, right, options) {
  if (options.leftPath || options.rightPath || !left.episodes || !right.episodes ||
      !!left.failureEpisode === !!right.failureEpisode) return options;
  const [failed, other, aligned] = left.failureEpisode ? [left, right, 'right'] : [right, left, 'left'];
  const candidates = alternatives(other.episodes, failed.episodes[failed.failureEpisode - 1]);
  if (candidates.length !== 1 || candidates[0] === 1) return options;
  return { ...options, [aligned + 'Path']: candidates[0], aligned };
}
