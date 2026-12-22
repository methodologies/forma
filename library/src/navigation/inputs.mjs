// Re-discover paths from the files. An index can never tell us which
// project files to open, even after switching branches or moving a root.
import { existsSync } from 'node:fs';
import { declared, loadTheory, localInputs } from '../inputs.mjs';
import { system } from '../system.mjs';
import { capture } from '../intent.mjs';
import { strays } from '../layout.mjs';
import { bytes, entries, inAnotherRoot, inside, records } from '../project.mjs';
import { fingerprint, sha256, sortedBy } from '../record/json.mjs';
import { FORMA_VERSION } from '../version.mjs';

export function inputs(project) {
  const files = new Map(), contexts = [], theories = [];
  const include = (path, limit) => {
    if (path && !files.has(path)) files.set(path, sha256(bytes(project.root, path, limit)));
  };
  try {
    const { entries: declarations, accounts, issues } = system(project);
    // A changed or unreviewed Intent reference still has a complete
    // snapshot below. Only unreadable declarations prevent safe reuse.
    if (issues.some((issue) => issue.state !== 'review')) return null;
    for (const area of project.systemAreas) include(area + '/system.json', 1024 * 1024);
    // Context is navigable. Only a watch or a Check dependence makes
    // content relevant. The live title and location still affect lookup.
    contexts.push([...declarations.values()], [...accounts.values()]);
    for (const theory of project.selection) {
      const { data } = loadTheory(theory);
      const { key } = theory;
      // assemble checks the complete directory membership, experiment
      // locations and all definitions, including an absent vocabulary.
      theories.push([key, data, strays(theory.folder)]);
      localInputs(theory, (path) => {
        if (!inAnotherRoot(project, path)) include(path);
        return path;
      });
      // Its files are in the list already. A declaration that leads nowhere
      // must not be answered from an older index.
      for (const q of data.experiments) declared(project, theory, q);
      for (const kind of ['runs', 'contrasts', 'reviews', 'findings', 'links']) {
        const dir = inside(theory.folder, kind);
        if (!existsSync(dir)) continue;
        for (const item of entries(dir)) {
          if (item.name.endsWith('.json')) include(key + '/' + kind + '/' + item.name, 128 * 1024 * 1024);
        }
      }
      for (const link of records(theory, 'links')) {
        contexts.push(capture(project, link.root, link.check, link.relies));
      }
    }
    return fingerprint({ build: FORMA_VERSION, owner: project.root, view: JSON.stringify(project.view), nested: project.nested,
      closed: project.closed, theories, files: sortedBy(files, ([path]) => path), contexts });
  } catch {
    // A broken address still has callers. The full reader supplies
    // diagnostics and partial navigation. Never reuse that partial index.
    return null;
  }
}
