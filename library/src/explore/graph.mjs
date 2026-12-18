// This is also the boundary used by the Explorer worker. No tool lookup,
// native subprocesses, driver execution or evidence writes on this path.
import { boundary, discover } from '../project.mjs';
import { proposalOptions } from '../proposals.mjs';
import { directory } from '../navigation/index.mjs';
import { runChoices } from '../reading.mjs';
import { runCache } from '../record/history.mjs';
import { fingerprint } from '../record/json.mjs';
import { FORMA_VERSION } from '../version.mjs';

function graph(root, area, decode, live, kept) {
  const project = discover(boundary(process.cwd(), root), area);
  const previous = live?.root === project.root && kept.includes(live.generation) ? live : undefined;
  const result = directory(project, decode, previous);
  if (result.generation) return result;
  const { stamp, map, ...reading } = result;
  const data = { format: 1, build: FORMA_VERSION, ...reading };
  for (const t of data.theories) {
    const experiments = new Set(t.runs.flatMap((r) => r.answers.map((a) => a.id)));
    t.runChoices = [...experiments].map((id) => ({ id, names: runChoices(t, id) }));
    for (const f of t.findings) f.proposal = proposalOptions(t, f, project.namesInAreas);
  }
  // A verified seal covers the complete run. Avoid serialising the
  // largest part of a reading again just to name its generation.
  const theories = data.theories.map(({ runs, ...t }) => ({ ...t, runs: runs.map((r) => r.digest) }));
  const generation = fingerprint({ ...data, theories, map });
  if (live) Object.assign(live, { root: project.root, generation, stamp });
  return { generation, ...data, map };
}

export function buildGraph(root, area) {
  return graph(root, area);
}

export function projectReader() {
  const begin = runCache();
  const live = {};
  return (root, area, kept = []) => graph(root, area, begin, live, kept);
}
