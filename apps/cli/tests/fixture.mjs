import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { command } from '../src/commands.mjs';
import { assemble, experimentFile } from '../../../library/src/layout.mjs';
import { jsonText } from '../../../library/src/record/json.mjs';

// Somebody can have turned the index off for their own work. The tests are
// about both, and the ones that want it off say so.
delete process.env.FORMA_INDEX;

export const native = { skip: !process.env.FORMA_SPOCK && 'Set FORMA_SPOCK to test the installed engine.' };
export const starter = assemble(fileURLToPath(new URL('../../../base/starter/', import.meta.url)));
export const request = (id, operation, other = {}) => ({
  id, operation, model: 'main', target: 'count', statement: 'The counter never exceeds two.', scope: 'Two increments.',
  limits: ['One counter.'], ...other,
});
export const counter = `struct State { v: Nat, }
impl State {
    action init() -> State { State { v: 0 } }
    action inc(self) -> State { require self.v < 2; Self { ..self, v: self.v + 1 } }
    fn safe(self) -> Bool { self.v <= 2 }
}
model count {
    init = State::init;
    next = State::inc;
    invariants = [State::safe];
    deadlock = false;
}
`;
export function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'forma-project-'))), closed = new Set();
  // Nobody can remove a folder that is still closed.
  const open = (path) => { if (closed.delete(path) && existsSync(join(root, path))) chmodSync(join(root, path), 0o755); };
  const close = (path, mode = 0) => { chmodSync(join(root, path), mode); closed.add(path); };
  t.after(() => { closed.forEach(open); rmSync(root, { force: true, recursive: true }); });
  const write = (path, value) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof value === 'string' ? value : jsonText(value));
  };
  const read = (path) => readFileSync(join(root, path), 'utf8');
  const run = (args) => command(['--project', root, ...args], root);
  const doIt = async (...args) => (await run(args)).result;
  const save = (name, { subjects, transitions, experiments = [], ...theory }) => {
    write(name + '/theory.json', theory);
    if (subjects || transitions) write(name + '/vocabulary.json', { subjects, transitions });
    for (const q of experiments) {
      const { id, ...declaration } = q;
      write(name + '/' + experimentFile(q), declaration);
    }
  };
  const define = (name, experiments, code = counter, file = 'implementations/count.spock') => {
    const doc = { format: 4, title: 'The upper bound on the counter', models: [{ id: 'main', file, meaning: 'A counter.' }], experiments };
    save(name, doc);
    write(name + '/' + file, code);
    return doc;
  };
  return { root, run, doIt, write, read, save, define, close, open };
}

export function repository(root) {
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Forma test', '-c', 'user.email=forma-test',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], {
    cwd: root, encoding: 'utf8', stdio: 'pipe', env: { PATH: process.env.PATH, HOME: root, GIT_CONFIG_NOSYSTEM: '1' },
  }).trim();
  git('init', '--quiet', '--initial-branch=first');
  return git;
}
