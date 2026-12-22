// A favourable answer can hide a weak argument. What weakens it stands
// beside it on every page that shows the answer.
import { exportReading } from '../server/harness.ts';
import type { Draft } from '../server/fixtures.ts';
import * as Effect from 'effect/Effect';
import { readProject } from '@forma/library';
import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { otherForm } from '../../../../library/src/wording.mjs';
import { snapshotOf } from '../../src/server/snapshot.ts';

const cli = fileURLToPath(new URL('../../../cli/src/cli.mjs', import.meta.url));
let root: string, project: string, reading: string;
const forma = (dir: string, ...args: string[]) => execFileSync(process.execPath, [cli, '--project', dir, ...args]);
function write(dir: string, path: string, body: string | object) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), typeof body === 'string' ? body : JSON.stringify(body));
}
const read = (dir: string, path: string) => JSON.parse(readFileSync(join(dir, path), 'utf8'));
async function exported(dir: string) {
  return pathToFileURL(await exportReading({ project: dir, destination: dir + '-page' })).href;
}
const at = (view: string, rest = '', theory = 'forma/delivery') => '#theory=' + encodeURIComponent(theory) + '&view=' + view + rest;
const experiment = (id: string, theory?: string) => at('experiments', '&experiment=' + id, theory);
const property = (id: string) => '#view=system&part=server&property=' + id;
const expand = (page: Page, name: string) => page.locator('main').getByRole('button', { name, exact: true }).first().press('Enter');

const local = 'forma/delivery/', server = 'forma/components/server/', client = 'shop/forma/client/';
// A component states a promise in words, and the example checks it.
function example(name: string, promise: object = {}) {
  const dir = join(root, name);
  mkdirSync(dir);
  forma(dir, 'init', 'delivery', '--example');
  write(dir, 'forma/system.json', { format: 1, participants: [{ kind: 'component', id: 'server', name: 'Server' }, { kind: 'component', id: 'client', name: 'Client' }] });
  write(dir, server + 'behaviours/change.json', { title: 'One change for one request', description: 'A request that arrives again changes nothing.' });
  write(dir, server + 'properties/one-change.json', { title: 'One change per request', behaviours: ['change'], statement: 'Every request changes the server at most once.', ...promise });
  const { subjects: [change, ...others] } = read(dir, local + 'vocabulary.json');
  write(dir, local + 'vocabulary.json', { subjects: [{ ...change, refersTo: 'server/one-change' }, ...others] });
  return dir;
}
const support = ['--supports', 'server/one-change', '--conclusion', 'The key must outlive every retry.',
  '--because', 'Nothing else recognises a retry.', '--reopen', 'A second key.'];

// It is also checked in a search that stops early, with constants that
// rule it out and in another theory.
function extend(dir: string) {
  for (const name of ['src', 'tests', 'intent']) cpSync(new URL('../../../../examples/reminders/' + name, import.meta.url), join(dir, name), { recursive: true });
  write(dir, server + 'properties/two-tries.json', { title: 'Two tries', behaviours: ['change'], statement: 'A client asks at most twice.' });
  const source = local + 'designs/delivery.spock';
  write(dir, source, readFileSync(join(dir, source), 'utf8').replace('struct Server', 'fn kept() -> Bool { REMEMBER }\nstruct Server')
    .replace('    fn after_loss', `    fn untried(self) -> Bool { self.attempts < 1 }
    fn two_tries(self) -> Bool { self.attempts <= 2 }
    fn itself(self) -> Server { self }
    fn after_loss`) + `model capped { ..forget; constraints = [Server::untried]; }
model both { ..delivery; invariants = [Server::at_most_once, Server::two_tries]; }
model tries { ..delivery; invariants = [Server::two_tries]; }
model astray { ..retry; const REMEMBER = false; invariants = [Server::at_most_once, Server::untried]; }
model starved { ..forget; assumptions = [kept]; }
spec change { init = Server::start; next = Server::next; }
`);
  const { subjects: [change, retention] } = read(dir, local + 'vocabulary.json');
  change.bindings[0].experiments.push('retry', 'capped', 'both', 'astray', 'starved');
  write(dir, local + 'vocabulary.json', { subjects: [change, retention,
    { id: 'entity:key', meaning: 'A client sends one key with every attempt.' },
    { id: 'property:two-tries', meaning: 'Two attempts at most.', refersTo: 'server/two-tries',
      bindings: [{ file: 'designs/delivery.spock', term: 'fn two_tries(self) -> Bool', experiments: ['both'] }] }] });
  const once = read(dir, local + 'analysis/once.json');
  write(dir, local + 'analysis/once.json', { ...once, uses: ['entity:key'] });
  write(dir, local + 'analysis/retry.json', { ...read(dir, local + 'analysis/retry.json'), examines: ['one-change'] });
  for (const target of ['capped', 'starved']) write(dir, local + 'analysis/' + target + '.json', { ...once, target });
  write(dir, local + 'analysis/both.json', { ...once, target: 'both', examines: ['one-change', 'two-tries'] });
  write(dir, local + 'analysis/astray.json', { ...once, target: 'astray', assumes: undefined,
    control: { for: 'once', kind: 'fault', name: 'Server::at_most_once' } });
  // Another theory imports the same source, and keeps its fault in a file
  // of its own.
  const call = { statement: 'A caller sees at most one change.', operation: 'check', model: 'caller', scope: 'One request.', limits: ['One client.'] };
  const through = (name: string, remember: boolean, more = '') => write(dir, client + 'designs/' + name + '.spock', `use delivery { const REMEMBER = ${remember}; }
model ${name} {
    init = delivery::Server::start;
    next = delivery::Server::next;
    invariants = [delivery::Server::at_most_once];
    deadlock = false;
}
` + more);
  through('caller', true, `model compared { ..caller; invariants = []; constraints = [delivery::Server::untried];
    refines = [delivery::change via delivery::Server::itself]; }
`);
  through('loses', false);
  write(dir, client + 'theory.json', { format: 4, title: 'What a caller sees', models: ['caller', 'loses'].map((id) =>
    ({ id, file: 'designs/' + id + '.spock', meaning: 'A caller of the server.', imports: ['forma/delivery#service'] })) });
  write(dir, client + 'analysis/caller.json', { ...call, target: 'caller', examines: ['server/one-change'] });
  write(dir, client + 'analysis/loses.json', { ...call, model: 'loses', target: 'loses', examines: ['server/one-change'],
    control: { for: 'caller', kind: 'fault', name: 'delivery::Server::at_most_once' } });
  write(dir, client + 'refinements/compared.json', { ...call, operation: 'refine', target: 'compared',
    refinement: { against: 'forma/delivery#service', spec: 'change', via: 'delivery::Server::itself', preserves: 'Every field.', hides: 'Nothing.' } });
  write(dir, client + 'conformance/seen.json', { ...call, operation: 'trace', target: 'compared', trace: 'conformance/seen.ndjson', observes: ['changes'] });
  write(dir, client + 'conformance/seen.ndjson', '{"state":{"changes":0}}\n');
  write(dir, 'forma/draft/theory.json', { format: 4, title: 'A second key', examines: ['server/one-change'] });
}

// The model takes two things for granted, one through a component and one
// through an import.
function relying(name: string) {
  const dir = example(name, { assumes: ['one-server'] }), header = read(dir, local + 'theory.json');
  write(dir, server + 'assumptions/one-server.json', { title: 'One server', statement: 'One server answers every request.', failsWhen: 'A second server starts.' });
  write(dir, 'forma/lib/theory.json', { format: 4, title: 'A clock', models: [{ id: 'clock', file: 'designs/clock.spock', meaning: 'A clock.', assumes: ['steady'] }] });
  write(dir, 'forma/lib/vocabulary.json', { subjects: [{ id: 'assumption:steady', meaning: 'The clock never stops.' }] });
  write(dir, 'forma/lib/designs/clock.spock', 'model clock { }\n');
  Object.assign(header.models[0], { imports: ['forma/lib#clock'], assumes: ['server/one-server'] });
  write(dir, local + 'theory.json', header);
  return dir;
}

test.beforeAll(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'forma-argument-')));
  project = example('project');
  extend(project);
  forma(project, 'run', 'delivery', '--name', 'first');
  forma(project, 'run', 'client', 'caller', 'loses', 'compared', '--name', 'first');
  forma(project, 'find', 'delivery', 'keep', '--on', 'once,astray', ...support);
  forma(project, 'link', 'delivery', 'behavior:reminder-fires-time-once-even:fires-once-after-restart', '--on', 'capped',
    '--because', 'A retry follows a restart.', '--limits', 'One request.');
  reading = await exported(project);
});
test.afterAll(() => { if (root) rmSync(root, { force: true, recursive: true }); });

test('a property page gives every exact version with what cut it short, its line and what broke it', async ({ page }) => {
  await page.goto(reading + property('one-change'));
  const main = page.locator('main'), exact = main.locator('.exact');
  // What breaks a version in one theory can leave another one standing.
  await expect(exact.locator('h3')).toHaveText(['delivery · Checked as · invariant · Server::at_most_once', 'delivery · Checked as · invariant · Server::at_most_once',
    'delivery · Not decided · invariant · Server::at_most_once', 'delivery · Not decided · invariant · Server::at_most_once', 'shop/client · Checked as · invariant · delivery::Server::at_most_once']);
  const cut = 'Where Server::untried is false, the search goes no further';
  await expect(exact.first()).not.toContainText(cut);
  await expect(exact.nth(1)).toContainText(cut);
  await expect(exact.nth(3)).toContainText('The constants do not satisfy kept, so nothing was checked');
  // Beside each stand the experiments it comes from and those that broke it.
  // The last name stands below the second heading.
  await expect(exact.first().locator('h4:text-is("In") ~ p')).toHaveText(['both', 'once', 'retry', 'forget', 'forget']);
  await expect(exact.last().locator('h4:text-is("Broken by") ~ p')).toHaveText(['loses']);
  // An experiment says the same below its result, and a control what it
  // reached.
  const tested = main.locator('.subjectTest');
  await expand(page, 'In the model');
  await expect(tested.filter({ hasText: 'Under test · capped' })).toContainText(cut);
  await expand(page, 'Controls');
  await expect(tested).toContainText([/Control for once · reaches Server::after_loss at step 4/, /Expected to fail · astray .*breaks Server::untried at step 2, not Server::at_most_once/,
    /Control for once · breaks Server::at_most_once at step 4/]);
  await expect(main).toContainText('A second keyNo experiment from this theory examines it yet.');
  // The line belongs to the theory that holds it.
  await exact.last().getByRole('link', { name: 'delivery/designs/delivery.spock · line 26' }).click();
  await expect(page).toHaveURL(/theory=forma%2Fdelivery&view=models&model=service&line=26/);
  await expect(page.locator('.numbered [data-destination]')).toContainText('fn at_most_once(self)');
  await page.goto(reading + property('two-tries'));
  await expect(exact.locator('h3')).toHaveText('Checked as · invariant · Server::two_tries');
  await expect(exact).toContainText('Nothing here breaks it today.');
});

test('every list that shows a favourable result names what cut its search short', async ({ page }) => {
  const cut = 'restricted by Server::untried', full = 'Where Server::untried is false, the search goes no further';
  await page.goto(reading + at('experiments'));
  await expect(page.locator('.experimentRef').filter({ hasText: /^capped/ })).toHaveText('capped' + 'check · no counterexample · ' + cut);
  await page.goto(reading + at('findings'));
  await expect(page.locator('.passage').filter({ hasText: 'capped · current' })).toContainText('no counterexample · ' + cut);
  const citation = page.locator('.citation').filter({ hasText: /^capped/ });
  await page.goto(reading + at('models', '&subject=property:one-change'));
  await expect(citation).toContainText(cut);
  await page.goto(reading + at('intent'));
  await expect(citation).toContainText(cut);
  await page.goto(reading + at('map', '', 'shop/forma/client'));
  await expect(page.locator('.citation')).toContainText('restricted by delivery::Server::untried');
  // Two other pages have room for the sentence itself.
  await page.goto(reading + at('map'));
  await expect(page.locator('.statement').filter({ hasText: 'Under test · capped' })).toContainText(full);
  await page.goto(reading + at('compare', '&experiment=capped&right=once'));
  await expect(page.locator('.compareAnswer').first()).toContainText(full);
  await expect(page.locator('.compareAnswer').last()).not.toContainText(full);
});

test('every list says of a fault that it is expected to fail', async ({ page }) => {
  await page.goto(reading + at('findings'));
  await expect(page.locator('.passage .caption').filter({ hasText: 'forget · current' })).toHaveText('Expected to fail · forget · current · counterexample');
  await page.goto(reading + '#view=files&file=' + encodeURIComponent(local + 'designs/delivery.spock'));
  await expect(page.locator('.passage').filter({ hasText: 'delivery · forget' })).toContainText('Expected to fail · source · check · forget');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('searchbox', { name: 'Search project' }).fill('even when it never records the key');
  await expect(page.getByRole('dialog').locator('.searchHit')).toContainText('delivery · Expected to fail · The server applies the change');
});

test('a fault counts from a file of its own, and only against the property it broke', async ({ page }) => {
  const main = page.locator('.experiment'), exact = main.locator('.exact');
  await page.goto(reading + experiment('caller', 'shop/forma/client'));
  await expect(exact).toContainText('Broken by loses');
  await expect(main).not.toContainText('Nothing here breaks');
  await page.goto(reading + experiment('both'));
  await expect(exact.filter({ hasText: 'Server::at_most_once' })).toContainText('Broken by forget');
  await expect(exact.filter({ hasText: 'Server::two_tries' })).not.toContainText('Broken by');
  // The page names the entries this answer is about.
  await expect(main).toContainText('Examines Server · One change per request');
  await expect(main).toContainText('Examines Server · Two tries');
});

test('a property that the result leaves open is marked where it stands', async ({ page }) => {
  const exact = page.locator('.exact h3');
  await page.goto(reading + experiment('starved'));
  await expect(page.locator('.answer')).toContainText('The constants do not satisfy kept, so nothing was checked');
  await expect(exact).toHaveText('Not decided · invariant · Server::at_most_once');
  await expect(page.locator('.experimentRef').filter({ hasText: /^starved/ })).not.toContainText('restricted by');
  // A violation ends the search as well, for every property but its own.
  await page.goto(reading + experiment('astray'));
  await expect(exact).toHaveText(['Not decided · invariant · Server::at_most_once', 'invariant · Server::untried', 'Not decided · reachability · Server::after_loss']);
});

test('an unexpected outcome names the property it is about and the one that was asked for', async ({ page }) => {
  const words = 'counterexample Server::untried · expected counterexample Server::at_most_once';
  await page.goto(reading + experiment('astray'));
  await expect(page.locator('.answer')).toContainText(words + ' at recording');
  await page.goto(reading + at('findings'));
  await expect(page.locator('.pin').filter({ hasText: 'astray' })).toContainText('astray · run first · ' + words);
  await page.goto(reading + at('compare', '&experiment=once&right=astray'));
  await expect(page.locator('.compareAnswer').last()).toContainText(words + ' · unexpected');
});

test('a component names a finding about its own property in a theory that never names the component', async ({ page }) => {
  await page.goto(reading + '#view=system&part=server&group=theories');
  const related = page.locator('.related').filter({ hasText: 'Theory · delivery' });
  await expect(related).toContainText('The key must outlive every retry.');
  await expect(related).toContainText('The experiment examines Server · One change per request.');
  await expect(related).not.toContainText('No finding cites');
});

test('today’s gaps stay with today’s answer', async ({ page }) => {
  const dir = join(root, 'later'), branch = join(root, 'branch');
  cpSync(project, dir, { recursive: true });
  const once = local + 'analysis/once.json', forget = read(dir, local + 'analysis/forget.json');
  const { subjects: [change, ...others] } = read(dir, local + 'vocabulary.json');
  write(dir, once, { ...read(dir, once), target: 'tries', examines: ['two-tries'] });
  change.bindings[0].experiments = change.bindings[0].experiments.filter((id: string) => id !== 'once');
  write(dir, local + 'vocabulary.json', { subjects: [change, ...others] });
  write(dir, local + 'analysis/early.json', { ...forget, examines: undefined });
  write(dir, local + 'analysis/again.json', { ...forget, examines: ['two-tries'], control: { ...forget.control, name: 'Server::two_tries' } });
  const source = (name: string) => readFileSync(join(dir, client, 'designs', name), 'utf8');
  write(dir, client + 'designs/caller.spock', source('caller.spock').replace('Server::at_most_once]', 'Server::two_tries]'));
  cpSync(dir, branch, { recursive: true });
  const main = page.locator('.experiment'), answer = page.locator('.answer');
  const control = (name: string) => main.locator('.control').filter({ hasText: 'Fault · ' + name + ' ' }).locator('.asideText');
  // The last answer to the edited experiment checked something else. One of
  // its faults misses that answer.
  await page.goto(await exported(branch) + experiment('once'));
  await expect(answer).toContainText('as expected at recording · previous');
  await expect(control('forget')).toHaveCount(0);
  await expect(control('again')).toHaveText('This experiment does not check Server::two_tries.');
  forma(dir, 'run', 'client', 'caller', '--name', 'second');
  for (const [folder, name] of [[dir, 'second'], [branch, 'third']] as const) forma(folder, 'run', 'delivery', 'once', '--name', name);
  cpSync(join(branch, local, 'runs/third.json'), join(dir, local, 'runs/third.json'));
  write(dir, client + 'designs/loses.spock', source('loses.spock') + '\n');
  const later = await exported(dir);
  const open = 'Nothing here breaks Server::two_tries today', aim = 'This fault is meant to break Server::at_most_once, which once does not check.';
  // Two branches answered today's question. It stays open beside each of
  // them, and before the reader has chosen one.
  for (const run of ['', '&run=second', '&run=third']) {
    await page.goto(later + experiment('once') + run);
    await expect(main).toContainText(open);
    await expect(control('forget')).toHaveText(aim);
    await expect(control('again')).toHaveCount(0);
  }
  await expect(answer).toContainText('as expected at recording · parallel');
  await page.goto(later + experiment('once') + '&run=first');
  await expect(answer).toContainText('as expected at recording · historical');
  await expect(main.locator('.exact')).toContainText('Broken by forget');
  await expect(control('forget')).toHaveCount(0);
  await expect(control('again')).toHaveText('This experiment does not check Server::two_tries.');
  await expect(main).not.toContainText(open);
  // An edit leaves an answer behind. What was open beside it still is.
  const missed = 'This fault is meant to break delivery::Server::at_most_once, which caller does not check.';
  await page.goto(later + experiment('loses', 'shop/forma/client'));
  await expect(answer).toContainText('as expected at recording · previous');
  await expect(main).toContainText('for caller' + missed);
  await page.goto(later + experiment('caller', 'shop/forma/client'));
  await expect(control('loses')).toHaveText(missed);
  await page.goto(later + at('findings'));
  await expect(page.locator('.pin').filter({ hasText: 'once · run first' })).toContainText('no counterexample');
  await expect(page.locator('.finding')).not.toContainText(open);
  // The Map shows today's answers alone.
  const row = (id: string) => page.locator('.statement').filter({ hasText: ' · ' + id + ' · ' });
  await page.goto(later + at('map'));
  await expect(row('once')).toContainText(open);
  await expect(row('forget')).toContainText(aim);
  // The author can still correct a fault that has not run.
  await page.goto(later + '#view=review');
  const aimed = page.locator('.passage').filter({ hasText: 'Faults aimed at another property' });
  await expect(aimed.locator('h4')).toHaveText('Experiments');
  await aimed.getByRole('link', { name: 'delivery · early' }).click();
  await expect(page).toHaveURL(/view=experiments&experiment=early/);
  await expect(main).toContainText('Named fault Server::at_most_once for once' + aim);
  // An experiment without a run names the entries it is about as well.
  await page.goto(later + experiment('again'));
  await expect(main).toContainText('Examines Server · Two tries');
});

test('a circle of reasons is shown although nothing else is open', async ({ page }) => {
  // Each entry rests on the other, and a finding supports one of them. A
  // specification needs no comparison, so the review has nothing to list.
  const dir = example('circle', { assumes: ['client/safe-retry'] });
  write(dir, 'forma/components/client/assumptions/safe-retry.json', { title: 'A retry is safe', statement: 'A second attempt changes nothing.',
    failsWhen: 'The server forgets the key.', properties: ['server/one-change'] });
  mkdirSync(join(dir, local, 'specifications'));
  renameSync(join(dir, local, 'designs/delivery.spock'), join(dir, local, 'specifications/delivery.spock'));
  for (const name of ['theory.json', 'vocabulary.json'])
    write(dir, local + name, readFileSync(join(dir, local, name), 'utf8').replaceAll('designs/', 'specifications/'));
  forma(dir, 'run', 'delivery', '--name', 'first');
  forma(dir, 'find', 'delivery', 'keep', '--on', 'once', ...support);
  await page.goto(await exported(dir) + '#view=review');
  const main = page.locator('main');
  await expect(main).toContainText('No outstanding review');
  await expect(main).not.toContainText('Gaps in the argument');
  await expect(main).toContainText('Each of these rests on the nextClient · A retry is safeServer · One change per requestClient · A retry is safe');
});

test('what is built into a model stands on its page, and a gap leads to whoever can close it', async ({ page }) => {
  const dir = relying('relying'), main = page.locator('main'), whole = await exported(dir);
  await page.goto(whole + at('models', '&model=service'));
  const built = main.locator('.fileSource');
  await expect(built).toContainText('Built into the modelThe clock never stops.lib · steady');
  await expect(built).toContainText('One server answers every request.Fails when A second server starts.Server · One server');
  // The theory that states the assumption is the one to correct.
  await page.goto(whole + '#view=review');
  await main.getByRole('link', { name: 'delivery · assumption:steady' }).click();
  await expect(page).toHaveURL(/theory=forma%2Flib&view=models&subject=assumption%3Asteady/);
  await expect(main).toContainText('Nothing says what would make this assumption of lib false. Add failsWhen there.');
});

test('what cannot be read leaves its address and a doubt, and a closed folder is named', async ({ page }) => {
  test.skip(process.getuid?.() === 0, 'root can open every folder');
  const dir = relying('damaged'), main = page.locator('main');
  rmSync(join(dir, server, 'assumptions/one-server.json'));
  write(dir, 'forma/lib/theory.json', '{');
  write(dir, 'data/db/page', 'The data of a service.');
  chmodSync(join(dir, 'data/db'), 0);
  let damaged: string;
  try { damaged = await exported(dir); } finally { chmodSync(join(dir, 'data/db'), 0o755); }
  const doubt = 'The declaration needs a repair, so something may be missing here.', unsearched = 'Not searched, because it cannot be opened · data/db';
  await page.goto(damaged + experiment('once'));
  const assumes = page.locator('.experiment .labelled').filter({ hasText: /^Assumes/ }).last();
  await expect(assumes).toContainText('server/one-server · Unavailable');
  await expect(assumes).toContainText('The server can recognise the request throughout the retry window.');
  await expect(assumes).toContainText(doubt);
  await page.goto(damaged + at('models', '&model=service'));
  await expect(main.locator('.fileSource')).toContainText('server/one-server · Unavailable' + doubt);
  for (const view of ['project', 'files', 'system']) {
    await page.goto(damaged + '#view=' + view);
    await expect(main, view).toContainText(unsearched);
  }
  // What an address led to can lie in the part that nobody could read.
  const lost = 'Some records could not be read. Connections may be missing.' + unsearched;
  for (const [address, item] of [['#theory=forma%2Flib', 'Theory'], ['#view=system&part=nobody', 'System entry'], [property('gone'), 'Property']] as const) {
    await page.goto(damaged + address);
    await expect(main, address).toContainText(lost + item + ' unavailable');
  }
  // A search is no more complete than the reading, with or without a hit.
  const search = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  for (const word of ['nothing of the kind', 'server']) {
    await search.getByRole('searchbox').fill(word);
    await expect(search, word).toContainText(lost);
  }
  await search.getByRole('link', { name: 'Some records could not be read.' }).click();
  await expect(search).toHaveCount(0);
  await expect(page).toHaveURL(/#view=review$/);
  // A narrowed review says what it leaves out.
  for (const address of [at('review'), '#view=review&scope=forma%2Fdelivery', '#view=review&filter=once']) {
    await page.goto(damaged + address);
    await expect(main, address).toContainText('What nobody examined shows only in the whole project.');
  }
  await page.goto(damaged + '#view=review');
  await expect(main).toContainText('Repair it to see what nobody examined.' + unsearched);
  // A blocked model has a page of its own, and a theory nobody can read has none.
  await expect(main).toContainText('Repair this theory. Other theories remain available.');
  await expect(main.getByRole('link', { name: /lib$/ })).toHaveCount(0);
  await main.getByRole('link', { name: 'model · service' }).click();
  await expect(page).toHaveURL(/theory=forma%2Fdelivery&view=models&model=service/);
});

test('a first page without a theory names the folder it could not open', async ({ page }) => {
  test.skip(process.getuid?.() === 0, 'root can open every folder');
  const dir = join(root, 'closed'), main = page.locator('main');
  mkdirSync(join(dir, 'shop/forma'), { recursive: true });
  chmodSync(join(dir, 'shop'), 0);
  let closed: string;
  try { closed = await exported(dir); } finally { chmodSync(join(dir, 'shop'), 0o755); }
  await page.goto(closed);
  await expect(main).toContainText('Not searched, because it cannot be opened · shopStart with an experiment');
});

test('a review whose run has gone is explained on the experiment, and a turned prediction says so', async ({ page }) => {
  const dir = example('orphan'), main = page.locator('.experiment'), once = local + 'analysis/once.json';
  forma(dir, 'run', 'delivery', '--name', 'first');
  write(dir, once, { ...read(dir, once), scope: 'One request, and two attempts.' });
  forma(dir, 'confirm', 'delivery', 'experiment', 'once', '--because', 'The scope was always meant so.');
  forma(dir, 'run', 'delivery', '--name', 'second');
  rmSync(join(dir, local, 'runs/first.json'));
  write(dir, once, { ...read(dir, once), statement: 'The server applies the change twice.', expect: 'counterexample' });
  await page.goto(await exported(dir) + '#view=review');
  await page.locator('main').getByRole('link', { name: 'review · once' }).click();
  await expect(page).toHaveURL(/view=experiments&experiment=once/);
  await expect(main).toContainText('reviews/once.json refers to a missing run first.');
  await expect(main).toContainText('Restore the matching run and review from Git.');
  await expand(page, 'Current statement and scope');
  await expect(main).toContainText('Expected to fail · The server applies the change twice.');
});

test('a moved theory leads from its saved answers to where it is today', async ({ page }) => {
  const dir = join(root, 'moved'), key = 'shop/forma/delivery';
  cpSync(project, dir, { recursive: true });
  rmSync(join(dir, 'shop/forma/client'), { recursive: true });
  renameSync(join(dir, 'forma/delivery'), join(dir, key));
  // Another theory has taken over the old address, with the same names.
  forma(dir, 'init', 'delivery', '--example');
  const moved = await exported(dir), main = page.locator('.experiment');
  const here = new RegExp('theory=' + encodeURIComponent(key) + '&view=models');
  for (const name of ['retention', 'property:one-change', 'Current meaning']) {
    await page.goto(moved + experiment('once', key));
    if (name === 'Current meaning') await expand(page, 'Vocabulary as run · 1 term');
    await main.getByRole('link', { name, exact: true }).click();
    await expect(page, name).toHaveURL(here);
  }
  await page.goto(moved + property('one-change'));
  await page.locator('.exact').first().getByRole('link', { name: 'designs/delivery.spock · line 26' }).click();
  await expect(page).toHaveURL(new RegExp(here.source + '.*line=26'));
});

test('a run of the same inputs with another outcome stays in front of the answer', async ({ page }) => {
  const dir = join(root, 'unsteady');
  write(dir, 'forma/count/theory.json', { format: 4, title: 'A counter',
    models: [{ id: 'count', file: 'implementations/count.spock', meaning: 'A counter goes up one at a time.' }] });
  write(dir, 'forma/count/implementations/count.spock', `struct Count { v: Nat }
impl Count {
    action start() -> Count { Count { v: 0 } }
    action tick(self) -> Count { require self.v < 2; Self { v: self.v + 1 } }
}
model count { init = Count::start; next = Count::tick; deadlock = false; }
test ticks {
    model = count;
    mode = drive;
    runtime = js;
    entry = "src/driver.mjs";
    strategy = coverage;
    seeds = 2;
    steps = 3;
    coverage = strict;
}
`);
  write(dir, 'forma/count/conformance/driver.json', { statement: 'The program counts one at a time.', operation: 'test', model: 'count', target: 'count',
    test: 'ticks', driver: 'src/driver.mjs', watch: ['src/count.mjs'], observes: ['v'], scope: 'Two seeds.', limits: ['One counter.'] });
  write(dir, 'src/driver.mjs', `import { createInterface } from 'node:readline';
import { next } from './count.mjs';
let v;
for await (const line of createInterface({ input: process.stdin })) {
  const { op } = JSON.parse(line);
  if (op === 'quit') break;
  v = op === 'reset' ? 0 : next(v);
  console.log(JSON.stringify({ state: { v } }));
}
`);
  // The program reads a file that nobody declared.
  write(dir, 'src/count.mjs', "import { readFileSync } from 'node:fs';\nexport const next = (v) => v + Number(readFileSync('amount', 'utf8'));\n");
  for (const [name, amount] of [['doubled', '2'], ['single', '1']] as const) {
    write(dir, 'amount', amount);
    forma(dir, 'run', 'count', '--name', name, '--allow-exec');
  }
  await page.goto(await exported(dir) + experiment('driver', 'forma/count'));
  const main = page.locator('.experiment');
  await expect(main.locator('.answer')).toContainText('matches · as expected');
  await expect(main.locator('.notice')).toHaveText('Run doubled found diverges for the same inputs.');
  await main.locator('.notice').getByRole('link', { name: 'Run doubled' }).click();
  await expect(main.locator('.answer')).toContainText('diverges · expected matches');
  const doubled = main.getByRole('button', { name: /Run doubled/ });
  await expect(doubled).toContainText('same execution inputs');
  await main.getByRole('link', { name: 'Compare run' }).click();
  await expect(page.locator('.compareAnswer .asideText').first()).toHaveText('Run doubled found diverges for the same inputs.');
  // The recorded paths are the ones from before a move.
  const moved = join(root, 'unsteady-moved');
  mkdirSync(moved);
  renameSync(dir, join(moved, 'shop'));
  await page.goto(await exported(moved) + experiment('driver', 'shop/forma/count') + '&run=doubled');
  await expect(doubled).toContainText('same execution inputs');
});

test('an expected failure on another property, an examined behaviour and an untested property are shown where a reader needs them', async ({ page }) => {
  const dir = example('elsewhere'), source = local + 'designs/delivery.spock';
  const text = readFileSync(join(dir, source), 'utf8').replace('    fn after_loss', '    fn once_only(self) -> Bool { self.attempts <= 1 }\n    fn after_loss');
  const target = (first: string) => write(dir, source, text + `model weak { ..forget; invariants = [Server::${first}]; }\n`);
  const { control: _, ...forget } = read(dir, local + 'analysis/forget.json');
  write(dir, local + 'analysis/weak.json', { ...forget, target: 'weak', expect: 'counterexample', examines: ['server/change'] });
  write(dir, local + 'vocabulary.json', { ...read(dir, local + 'vocabulary.json'),
    subjects: [...read(dir, local + 'vocabulary.json').subjects, { id: 'property:reply', meaning: 'The client hears from the server in the end.' }] });
  target('at_most_once');
  forma(dir, 'run', 'delivery', 'weak', '--name', 'first');
  forma(dir, 'find', 'delivery', 'kept', '--on', 'weak', '--conclusion', 'Two changes are possible.', '--because', 'The history shows them.', '--reopen', 'The key is kept.');
  target('once_only');
  forma(dir, 'run', 'delivery', 'weak', '--name', 'second');
  const url = await exported(dir), main = page.locator('main');
  await page.goto(url + experiment('weak'));
  const says = 'The failure moved. Run first failed on Server::at_most_once, and this answer fails on Server::once_only.';
  await expect(main.locator('.notice')).toHaveText([says]);
  await expect(main.locator('.asideText').first()).toHaveText('Examines Server · One change for one request');
  await main.getByRole('link', { name: 'Run first' }).click();
  await expect(page).toHaveURL(/experiment=weak&run=first/);
  await page.goto(url + at('review'));
  await expect(main).toContainText('weak fails on Server::once_only today, and failed on Server::at_most_once when it was cited');
  await expect(main.getByRole('heading', { name: 'Properties nobody examined' })).toBeVisible();
  await main.getByRole('link', { name: 'delivery · property:reply' }).click();
  await expect(main.locator('.asideText', { hasText: 'no experiment here examines it' })).toHaveText('This theory states the property, and no experiment here examines it.');
});

test('an answer from an earlier release says what it leaves open, wherever it is shown', async ({ page }) => {
  const project = fileURLToPath(new URL('../../../../examples/reminders/', import.meta.url)), graph = readProject(project) as Draft;
  const theory = 'forma/attempts', { experiments, runs, findings } = graph.theories.find((t) => t.key === theory)!, id = 'possibilities';
  // That release named an assumption in a field of its own, and kept no list
  // of what cut a search short.
  const answer = runs.flatMap((r) => r.answers).find((a) => a.id === id)!, { input } = answer, believes = ['The notifier can count calls.'];
  Object.assign(input.experiment, { believes });
  input.subjects = input.subjects.filter((s) => !s.id.startsWith('assumption:'));
  delete input.account;
  delete answer.restrictions;
  for (const pin of findings.flatMap((f) => f.pins)) if (pin.id === id) Object.assign(pin.review!, { assumptions: believes });
  const shown = async (name: string) => pathToFileURL(await exportReading({ project, destination: join(root, name) },
    { read: () => Effect.map(snapshotOf(graph), (snapshot) => ({ kind: 'computed', snapshot })) })).href;
  const early = await shown('early-page');
  const doubt = 'The saved answer does not say what it checked and what its search left out. Run it again.';
  await page.goto(early + experiment(id, theory));
  await expect(page.locator('.answer .notice')).toHaveText(doubt);
  await expect(page.locator('.labelled').filter({ hasText: /^Assumes/ })).toHaveText('Assumes' + otherForm);
  await page.goto(early + at('compare', '&experiment=' + id, theory));
  const side = page.locator('.compareAnswer').first();
  await expect(side.locator('.notice')).toHaveText(doubt);
  await side.getByRole('button', { name: 'Scope and limits' }).press('Enter');
  await expect(side).toContainText('Assumes' + otherForm);
  await page.goto(early + at('findings', '&finding=same-requests', theory));
  const pin = page.locator('.pin').filter({ hasText: id });
  await pin.getByRole('button', { name: 'Reviewed interpretation' }).press('Enter');
  await expect(pin).toContainText(otherForm);
  // As the latest answer it asks for a new run. Once is enough.
  Object.assign(experiments.find((q) => q.id === id)!, { state: 'stale', previous: 'same-requests', run: undefined, reasons: [doubt] });
  await page.goto(await shown('asking-page') + experiment(id, theory));
  await expect(page.locator('.answer')).toContainText('previous');
  await expect(page.getByText(doubt)).toHaveCount(1);
});

test('a missing witness reads like a missing case, and a failed proof shows its step apart from any history', async ({ page }) => {
  const dir = join(root, 'absent'), source = local + 'designs/delivery.spock';
  mkdirSync(dir);
  forma(dir, 'init', 'delivery', '--example');
  write(dir, source, readFileSync(join(dir, source), 'utf8').replace('self.attempts < 2', 'self.attempts < 1'));
  const prove = { statement: 'The count never reaches three.', operation: 'prove', model: 'main', target: 'odd', scope: 'Any number of steps.', limits: ['No reset.'] };
  if (process.env.FORMA_Z3) {
    write(dir, 'forma/count/theory.json', { format: 4, title: 'A count in twos', models: [{ id: 'main', file: 'designs/count.spock', meaning: 'It counts in twos.' }] });
    write(dir, 'forma/count/designs/count.spock', `struct S { v: Nat, }
impl S {
    action init() -> S { S { v: 0 } }
    action two(self) -> S { S { v: self.v + 2 } }
    fn not_three(self) -> Bool { self.v != 3 }
}
model odd { init = S::init; next = S::two; invariants = [S::not_three]; deadlock = false; }
`);
    write(dir, 'forma/count/analysis/odd.json', prove);
    forma(dir, 'run', 'count', '--name', 'open');
  }
  forma(dir, 'run', 'delivery', '--name', 'vacuous');
  const file = await exported(dir), main = page.locator('main');
  await page.goto(file + experiment('retry'));
  await expect(main.locator('.answer .row').first()).toContainText('counterexample · does not reach Server::after_loss at recording');
  await expect(main).toContainText('Expected witness Server::after_loss, and nothing reaches it');
  if (!process.env.FORMA_Z3) return;
  await page.goto(file + experiment('odd', 'forma/count'));
  const step = main.locator('.failedStep');
  await expect(step.getByRole('heading')).toHaveText('Failed · S::two preserves S::not_three');
  // A name keeps its case under a heading that is set in capitals.
  await expect(step.locator('.exactPath')).toHaveCSS('text-transform', 'none');
  await expect(step.getByRole('table', { name: 'Before the step' })).toContainText('1');
  await expect(step).toContainText('No history of up to 6 steps leads to this state. The system may never reach it.');
  await expect(step.getByRole('table', { name: 'After the step' }).locator('.changed')).toContainText('3');
  await expect(main.getByRole('region', { name: 'History' })).toHaveCount(0);
});
