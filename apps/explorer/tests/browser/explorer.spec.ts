import { serve, exportReading } from '../server/harness.ts';
import { test, expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const cli = fileURLToPath(new URL('../../../cli/src/cli.mjs', import.meta.url));
let root: string, project: string, url: string, reminders: string;
const run = (...args: string[]) => execFileSync(process.execPath, [cli, '--project', project, ...args]);
const fileGroups = (page: Page) => page.locator('.groupPick').getByRole('button');
async function selectFileGroup(page: Page, name: string) {
  await fileGroups(page).click();
  await page.getByRole('option', { name, exact: true }).click();
}
const sections = (p: Page) => p.getByRole('navigation', { name: 'Theory sections' });

test.beforeAll(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'forma-e2e-')));
  project = join(root, 'project');
  mkdirSync(project);
  for (const name of ['src', 'tests', 'intent']) cpSync(new URL('../../../../examples/reminders/' + name, import.meta.url), join(project, name), { recursive: true });
  run('init', 'delivery', '--example');
  run('init', 'delivery', '--area', 'worker/forma', '--example');
  run('run', 'forma/delivery', '--name', 'lost-reply');
  run('find', 'forma/delivery', 'remember', '--on', 'once,retry,forget',
    '--conclusion', 'A lost reply must leave the key intact.', '--because', 'The fault applies the change twice.\nThe key stops the second change.',
    '--reopen', 'The key can expire.');
  run('link', 'forma/delivery', 'behavior:reminder-fires-time-once-even:fires-once-after-restart',
    '--on', 'once', '--because', 'A missing reply can trigger a retry.', '--limits', 'Delivery to a person is outside this model.');
  reminders = pathToFileURL(await exportReading({
    project: fileURLToPath(new URL('../../../../examples/reminders/', import.meta.url)), destination: join(root, 'reminders'),
  })).href;
  url = pathToFileURL(await exportReading({ project, destination: join(root, 'export') })).href;
});
test.afterAll(() => { if (root) rmSync(root, { force: true, recursive: true }); });

test('offline findings open exact evidence, history controls and a paired counterexample', async ({ page }) => {
  const requests: string[] = [], errors: string[] = [];
  page.on('request', (req) => { if (!req.url().startsWith('file:')) requests.push(req.url()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url + '#theory=forma%2Fdelivery');
  await expect(sections(page).getByText('Map')).toHaveAttribute('aria-current', 'page');
  await expect(sections(page).getByText('Findings')).toHaveCount(0);
  await page.getByRole('link', { name: /lost reply must leave/ }).click();
  await expect(page.getByRole('heading', { name: /lost reply must leave/ })).toBeVisible();
  // A page keeps the lines of its author.
  await expect(page.locator('.finding .writing').first()).toHaveText(/change twice\.\nThe key stops/, { useInnerText: true });
  await page.locator('.evidenceList button').filter({ hasText: 'retry · run' }).click();
  await expect(page.getByRole('button', { name: /Run lost-reply ·/ })).toBeVisible();
  await expect(page).toHaveURL(/run=lost-reply/);
  await expect(page.getByText('Witness · Server::after_loss')).toBeVisible();
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.locator('.state .action')).toHaveText('Server::apply');
  await expect(page.locator('tr.changed').filter({ hasText: 'seen' })).toHaveCount(1);
  await page.getByRole('slider').press('End');
  await expect(page.locator('.stepCount')).toHaveText('4 / 4');
  await page.getByRole('link', { name: 'Compare run' }).click();
  await expect(page.getByText('First difference · step 2')).toBeVisible();
  const limits = page.getByRole('button', { name: 'Scope and limits' });
  for (const side of [0, 1]) await limits.nth(side).press('Enter');
  await expect(page.locator('.compareAnswer')).toContainText([/Fails when A retry can arrive after the key expires/, /No assumption is named here\./]);
  await page.getByRole('checkbox', { name: 'Link steps' }).press('Space');
  await expect(page.getByRole('slider')).toHaveCount(2);
  await page.getByRole('slider', { name: 'Right step' }).press('End');
  await expect(page.locator('tr.changed').filter({ hasText: 'changes' })).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('.experiment h2').first()).toContainText('receive the same request');
  await expect(page.locator('.stepCount')).toHaveText('4 / 4');
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

test('an answer puts the exact property under the author’s words, with its values and the fault that broke it', async ({ page }) => {
  await page.goto(url + '#theory=forma%2Fdelivery&view=experiments&experiment=once');
  const main = page.locator('.experiment'), exact = main.locator('.exact');
  await expect(main.locator('.eyeline').first()).toContainText('Under test · Proposal · once');
  await expect(exact).toHaveCount(1);
  await expect(exact).toContainText('invariant · Server::at_most_once');
  await expect(exact).toContainText('One request changes the server at most once');
  await expect(exact.locator('pre')).toHaveText('fn at_most_once(self) -> Bool { self.changes <= 1 }');
  const label = (name: string) => main.locator('.labelled').filter({ has: page.locator('dt', { hasText: name }) });
  await expect(label('Values')).toContainText('REMEMBER = true');
  await expect(label('Assumes')).toContainText('Fails when A retry can arrive after the key expires');
  await expect(main.locator('.control .caption')).toHaveText([/^Witness · retry reaches Server::after_loss at step \d$/, 'Fault · forget breaks Server::at_most_once at step 4']);
  await exact.getByRole('link', { name: 'forget' }).click();
  await expect(main.locator('.eyeline').first()).toContainText('Expected to fail · Deliberate fault · forget');
  await expect(label('Values')).toContainText('REMEMBER = false');
  // The fault takes the protection away, so it rests on nothing.
  await expect(label('Assumes')).toContainText('No assumption is named here.');
  // A step moves through the history alone. It has no source to search.
  await page.evaluate(() => {
    const { matchAll } = String.prototype;
    String.prototype.matchAll = function (pattern) {
      document.body.dataset.searched = 'yes';
      return matchAll.call(this, pattern);
    };
  });
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.locator('.stepCount')).toHaveText('2 / 4');
  await expect(page.locator('body')).not.toHaveAttribute('data-searched');
});

test('a narrowed search, an open question and an edited expectation stay in front of the answer', async ({ page }) => {
  const dir = join(root, 'narrowed'), folder = join(dir, 'forma/delivery');
  mkdirSync(dir);
  const forma = (...args: string[]) => execFileSync(process.execPath, [cli, '--project', dir, ...args]);
  forma('init', 'delivery', '--example');
  const source = join(folder, 'designs/delivery.spock');
  writeFileSync(source, readFileSync(source, 'utf8').replace('    fn after_loss', '    fn untried(self) -> Bool { self.attempts < 1 }\n    fn after_loss') +
    'model capped {\n    ..forget;\n    constraints = [Server::untried];\n}\nmodel aimed {\n    ..delivery;\n    invariants = [Server::untried];\n    constraints = [Server::at_most_once];\n}\n');
  const once = JSON.parse(readFileSync(join(folder, 'analysis/once.json'), 'utf8'));
  writeFileSync(join(folder, 'analysis/capped.json'), JSON.stringify({ ...once, target: 'capped', examines: undefined, assumes: undefined }));
  writeFileSync(join(folder, 'analysis/aimed.json'), JSON.stringify({ ...once, target: 'aimed', examines: undefined, assumes: undefined,
    control: { for: 'once', kind: 'fault', name: 'Server::untried' } }));
  const fault = join(folder, 'analysis/forget.json');
  const { control, ...ordinary } = JSON.parse(readFileSync(fault, 'utf8'));
  writeFileSync(fault, JSON.stringify(ordinary));
  const vocabulary = join(folder, 'vocabulary.json');
  writeFileSync(vocabulary, readFileSync(vocabulary, 'utf8').replace(/"failsWhen": .*/, ''));
  forma('run', 'delivery', 'capped', '--name', 'capped');
  forma('find', 'delivery', 'narrow', '--on', 'capped', '--conclusion', 'The server changes once.', '--because', 'Nothing broke it.', '--reopen', 'A second key.');
  const at = '#theory=forma%2Fdelivery&view=';
  const read = async (out: string, experiment: string) => page.goto(pathToFileURL(await exportReading({ project: dir, destination: join(root, out) })).href +
    at + 'experiments&experiment=' + experiment);
  await read('capped-page', 'capped');
  const answer = page.locator('.answer'), main = page.locator('.experiment');
  await expect(answer).toContainText('no counterexample');
  await expect(answer).toContainText('Where Server::untried is false, the search goes no further');
  await expect(main).toContainText('Nothing here breaks Server::at_most_once today');
  await expect(main.locator('.labelled').filter({ hasText: 'state constraint' }).locator('pre')).toContainText('self.attempts < 1');
  // The conclusion says both, for a reader who never opens the experiment.
  const cited = page.locator('.finding .pin');
  await page.goto(page.url().split('#')[0] + at + 'findings');
  await expect(cited).toContainText('Where Server::untried is false, the search goes no further');
  await expect(cited).toContainText('Nothing here breaks Server::at_most_once today');
  // A fault aimed at another property is no support, and the page says so.
  forma('run', 'delivery', 'once', 'aimed', '--name', 'aimed');
  await read('aimed-page', 'once');
  const aimed = main.locator('.control').filter({ hasText: 'aimed breaks Server::untried' });
  await expect(aimed.locator('.asideText')).toHaveText('This fault is meant to break Server::untried, which once does not check.');
  await expect(aimed.locator('.citation')).toContainText('counterexamplerestricted by Server::at_most_once');
  // An assumption that nothing could end is as open as a promise that
  // nothing has broken.
  await page.goto(page.url().split('#')[0] + at + 'models&subject=assumption:retention');
  await expect(page.getByRole('main')).toContainText('Nothing says what would make this assumption false. Add failsWhen.');
  await page.goto(page.url().split('#')[0] + '#view=review');
  await expect(page.locator('h3').filter({ hasText: /^(Results|Assumptions|Faults)/ }))
    .toHaveText(['Results nothing has broken', 'Faults aimed at another property', 'Assumptions that nothing could end']);
  forma('run', 'delivery', 'forget', '--name', 'refuted');
  writeFileSync(fault, JSON.stringify({ ...ordinary, expect: 'counterexample' }));
  forma('run', 'delivery', 'forget', '--name', 'accepted');
  await read('expected-page', 'forget');
  await page.goto(page.url().split('#')[0] + at + 'findings');
  await expect(cited).toContainText('the search goes no further');
  await expect(cited).not.toContainText('Nothing here breaks');
  await page.goto(page.url().split('#')[0] + at + 'experiments&experiment=forget');
  await expect(answer).toContainText('as expected at recording');
  await expect(main.locator('.notice')).toContainText('The expectation changed. Run refuted expected no-counterexample and found counterexample Server::at_most_once.');
  await main.locator('.notice').getByRole('link', { name: 'Run refuted' }).click();
  await expect(answer).toContainText('expected no-counterexample at recording');
  expect(control.name).toBe('Server::at_most_once');
});

test('a finding offers its complete draft for each Intent layer without updating the collection', async ({ page }) => {
  await page.goto(url + '#theory=forma%2Fdelivery&view=findings');
  await page.getByText('Prepare an Intent proposal').click();
  const layer = page.getByRole('button', { name: /Intent layer/ });
  const draft = page.getByRole('textbox', { name: 'Intent proposal' });
  for (const name of ['behavior', 'assurance', 'blueprint', 'description', 'discipline']) {
    await layer.click();
    await page.getByRole('option', { name, exact: true }).click();
    // Both areas contain delivery. The copied command must name the root one.
    const expected = execFileSync(process.execPath, [cli, '--project', project, 'propose', '--layer', name,
      './delivery', 'remember'], { encoding: 'utf8' });
    await expect(draft).toHaveValue(expected);
    await expect(page.locator('.finding pre.source')).toHaveText(`forma --project . propose --layer ${name} ./delivery remember`);
  }
  await page.getByRole('button', { name: 'Select draft' }).click();
  await expect(draft).toBeFocused();
  expect(await draft.evaluate((el: HTMLTextAreaElement) =>
    el.readOnly && el.selectionStart === 0 && el.selectionEnd === el.value.length)).toBe(true);
});

test('source bindings and Check scope remain visible across areas and text search', async ({ page }) => {
  await page.goto(url + '#theory=forma%2Fdelivery');
  await sections(page).getByText('Intent').click();
  await expect(page.getByText(/Delivery to a person/)).toBeVisible();
  await expect(page.getByText(/restart.test.js/)).toBeVisible();
  // The editor of a Markdown file wrapped these lines, not their author.
  await expect(page.getByRole('main')).toHaveText(/If the app is closed at that time/, { useInnerText: true });
  await sections(page).getByText('Models').click();
  await expect(page.locator('.source .bound')).toContainText('fn at_most_once(self)');
  await expect(page.getByText('Meanings elsewhere')).toBeVisible();
  await page.getByRole('link', { name: 'worker/delivery' }).click();
  await expect(page.locator('.breadcrumb')).toHaveText('worker/delivery');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('searchbox', { name: 'Search project' }).fill('lost reply must');
  await expect(page.getByRole('dialog').getByRole('link', { name: 'A lost reply must leave the key intact.' })).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: /Project review/ }).click();
  await expect(page.getByText('Changes to review')).toBeVisible();
});

test('review keeps intentional gaps apart from work and follows them to the right theory', async ({ page }) => {
  await page.goto(reminders + '#view=review');
  await expect(page.getByRole('heading', { name: 'No outstanding review' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Comparisons that end at another' })).toHaveCount(1);
  // Only the whole project can say that nothing examines an assumption.
  await expect(page.locator('main')).toContainText('No experiment or finding in the project examines it.');
  await expect(page.getByRole('heading', { name: 'Stated and not examined' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Persistent queue · Saved entries survive a stop' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Scheduler · The queue remembers what it saved' })).toBeVisible();
  await page.getByRole('link', { name: 'occurrences · worker' }).click();
  const boundary = page.locator('.boundary');
  await expect(boundary).toContainText('Compare their initial states');
  // An edited model leaves the answer behind. The comparison still ends where
  // it did.
  const dir = join(root, 'edited-worker'), worker = join(dir, 'forma/occurrences/implementations/worker.spock');
  cpSync(new URL('../../../../examples/reminders/', import.meta.url), dir, { recursive: true });
  writeFileSync(worker, readFileSync(worker, 'utf8') + '// An edit.\n');
  await page.goto(pathToFileURL(await exportReading({ project: dir, destination: join(root, 'edited-worker-page') })).href + '#view=review');
  await page.getByRole('link', { name: 'occurrences · worker' }).first().click();
  await expect(page.locator('.answer')).toContainText('as expected at recording · previous');
  await expect(boundary).toContainText('Compare their initial states');
  await page.goto(reminders + '#theory=forma%2Foccurrences');
  await sections(page).getByText('Review').click();
  await expect(page.getByRole('link', { name: 'occurrences · volatile-key' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Taken for granted');
  await page.setViewportSize({ width: 320, height: 730 });
  await page.goto(url + '#view=review');
  await expect(page.getByText('Changes to review')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Gaps in the argument' })).toBeVisible();
  await page.getByRole('button', { name: /All groups/ }).click();
  await page.getByRole('option', { name: /Gaps in the argument/ }).click();
  await expect(page.getByRole('link', { name: 'worker/delivery · service' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Changes to review');
  await page.getByRole('link', { name: 'worker/delivery · service' }).click();
  await expect(page.locator('.breadcrumb')).toHaveText('worker/delivery');
  await expect(page).toHaveURL(/view=models&model=service/);
  await page.goBack();
  await expect(page.getByRole('button', { name: /Gaps in the argument/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('a Check without current evidence and a model without observations lead to different records', async ({ page }) => {
  const dir = join(root, 'missing-connections');
  cpSync(project, dir, { recursive: true });
  const folder = join(dir, 'forma/delivery');
  const source = join(folder, 'designs/delivery.spock');
  const definition = join(folder, 'theory.json');
  const theory = JSON.parse(readFileSync(definition, 'utf8'));
  theory.models.push({ id: 'sender', file: 'implementations/sender.spock', meaning: 'The sending process retries a request.' });
  writeFileSync(definition, JSON.stringify(theory));
  mkdirSync(join(folder, 'implementations'), { recursive: true });
  cpSync(source, join(folder, 'implementations/sender.spock'));
  writeFileSync(source, readFileSync(source, 'utf8').replace('const REMEMBER = true', 'const REMEMBER = false'));
  const path = await exportReading({ project: dir, destination: join(root, 'missing-reading') });
  await page.goto(pathToFileURL(path).href + '#view=review');
  await expect(page.getByRole('heading', { name: 'Linked Checks without a result' })).toBeVisible();
  await page.getByRole('link', { name: /^delivery · behavior:.*:fires-once-after-restart/ }).click();
  await expect(page).toHaveURL(/view=intent&link=/);
  await expect(page.getByRole('main')).toContainText('A missing reply can trigger a retry.');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Models nobody observed' })).toBeVisible();
  await page.getByRole('link', { name: 'delivery · sender' }).click();
  await expect(page).toHaveURL(/view=models&model=sender/);
  await expect(page.getByRole('main')).toContainText('The sending process retries a request.');
});

test('a new answer in a different run with the same name has no incoming citation', async ({ page }) => {
  const dir = join(root, 'other-evidence');
  cpSync(project, dir, { recursive: true });
  const runs = join(dir, 'forma/delivery/runs');
  const [record] = readdirSync(runs);
  rmSync(join(runs, record!));
  // Produce another valid run in a sibling area without editing a seal.
  execFileSync(process.execPath, [cli, '--project', dir, 'run', 'worker/forma/delivery', 'once', '--name', 'lost-reply']);
  const parallel = join(dir, 'worker/forma/delivery/runs');
  cpSync(parallel, runs, { recursive: true });
  const path = await exportReading({ project: dir, destination: join(root, 'other-evidence-reading') });
  const href = pathToFileURL(path).href + '#theory=forma%2Fdelivery';
  await page.goto(href + '&view=findings');
  const main = page.getByRole('main');
  await expect(main).toContainText(/once · cited run lost-reply missing or changed/);
  await expect(main).toContainText('Other experiments');
  await page.goto(href + '&view=experiments&experiment=once&run=lost-reply');
  await expect(main).toContainText('Recorded ');
  await expect(main).not.toContainText('Findings that cite this answer');
  await page.goto(href + '&view=findings&inset=remember&experiment=once&run=' + record!.slice(0, -5));
  await expect(main).toContainText('Citation unavailable');
});

test('Compare and the CLI restore the matching run after a revert and require a choice after a merge', async ({ page }) => {
  const dir = join(root, 'reverted');
  const sibling = join(root, 'parallel');
  const cliAt = (dir: string, ...args: string[]) => JSON.parse(
    execFileSync(process.execPath, [cli, '--project', dir, ...args, '--json'], { encoding: 'utf8' }));
  const branch = (folder: string, note: string) => {
    cpSync(project, folder, { recursive: true });
    const file = join(folder, 'forma/delivery/designs/delivery.spock');
    const original = readFileSync(file);
    writeFileSync(file, original + '// ' + note + '\n');
    const result = cliAt(folder, 'run', 'forma/delivery', 'retry',
      '--name', note.toLowerCase().replace(' ', '-'), '--keep', 'The variant supplies a comparison after a revert.');
    writeFileSync(file, original);
    return result.id as string;
  };
  const run = branch(dir, 'New design');
  const other = branch(sibling, 'Separate design');
  const pair = ['compare', 'forma/delivery', 'retry', 'forma/delivery', 'forget'];
  const latest = cliAt(dir, ...pair);
  const original = latest.right.run;
  expect(original).toBe('lost-reply');
  expect(latest.left.run).toBe(original);
  expect(cliAt(dir, ...pair, '--left-run', run).left.run).toBe(run);
  const href = async (out: string) => pathToFileURL(await exportReading({
    project: dir, destination: join(root, out),
  })).href + '#theory=forma%2Fdelivery&view=';
  const first = await href('reverted-reading');
  await page.goto(first + 'experiments&experiment=retry');
  await expect(page).toHaveURL(new RegExp('run=' + original));
  await page.getByRole('link', { name: 'Compare run' }).click();
  await expect(page).toHaveURL(new RegExp('run=' + original));
  const comparison = 'compare&experiment=retry&right=forget';
  await page.goto(first + comparison);
  await expect(page).toHaveURL(new RegExp('run=' + original + '.*rightRun=' + original));
  await page.goto(first + comparison + '&run=' + run);
  await expect(page).toHaveURL(new RegExp('run=' + run + '.*rightRun=' + original));
  await expect(page.getByText('Run lost-reply matches the current execution inputs.')).toBeVisible();
  const runs = 'forma/delivery/runs/';
  // Two branches can also answer the very same inputs. Both runs count.
  for (const [folder, name] of [[dir, 'here'], [sibling, 'there']] as const) cliAt(folder, 'run', 'forma/delivery', 'once', '--name', name);
  cpSync(join(sibling, runs, 'there.json'), join(dir, runs, 'there.json'));
  const answer = page.locator('.answer'), named = (name: string) => page.locator('.experiment').getByRole('button', { name: new RegExp('Run ' + name + ' ·') });
  const same = await href('same-inputs');
  for (const name of ['here', 'there']) {
    await page.goto(same + 'experiments&experiment=once&run=' + name);
    await expect(answer).toContainText('as expected at recording · parallel');
    await expect(named(name)).toContainText('same execution inputs');
  }
  await page.goto(same + 'compare&experiment=once&run=here&right=once&rightRun=there');
  await expect(page.locator('.compareAnswer .caption')).toHaveText(['no counterexample as expected · parallel', 'no counterexample as expected · parallel']);
  await expect(page.getByRole('main')).not.toContainText('matches the current execution inputs');
  cpSync(join(sibling, runs, other + '.json'), join(dir, runs, other + '.json'));
  // The restored source still matches. A third change leaves two
  // independent histories and no current execution to choose between.
  expect(cliAt(dir, ...pair).left.run).toBe(original);
  const changed = join(dir, 'forma/delivery/designs/delivery.spock');
  writeFileSync(changed, readFileSync(changed, 'utf8') + '// Third design\n');
  const refused = spawnSync(process.execPath, [cli, '--project', dir, ...pair, '--json'], { encoding: 'utf8' });
  expect(refused.status).toBe(1);
  expect(JSON.parse(refused.stdout).error).toMatch(/Parallel runs/);
  const merged = await href('parallel-reading');
  await page.goto(merged + 'experiments&experiment=retry&run=' + other);
  await expect(answer).toContainText('as expected at recording · parallel');
  await expect(named(other)).not.toContainText('same execution inputs');
  await page.goto(merged + comparison + '&run=2');
  await expect(page.getByRole('region', { name: 'History comparison' })).toHaveCount(0);
  await page.goto(merged + comparison);
  await expect(page.getByText('Parallel runs answer this experiment.', { exact: false })).toBeVisible();
  await expect(page.getByRole('region', { name: 'History comparison' })).toHaveCount(0);
  await page.getByRole('button', { name: /Left run$/ }).click();
  await page.getByRole('option', { name: new RegExp(other) }).click();
  await expect(page).toHaveURL(new RegExp('run=' + other + '.*rightRun=' + original));
  await expect(page.getByRole('region', { name: 'History comparison' })).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp('Run ' + other) })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: new RegExp('Run ' + other) })).toBeVisible();
  expect(cliAt(dir, ...pair, '--left-run', other).left.run).toBe(other);
});

test('a changed Intent paragraph leaves the saved section and its test reachable', async ({ page }) => {
  const dir = join(root, 'changed-intent');
  cpSync(fileURLToPath(new URL('../../../../examples/reminders/', import.meta.url)), dir, { recursive: true });
  const record = join(dir, 'intent/behavior/snoozed-reminder-comes-back-once.md');
  const original = readFileSync(record, 'utf8');
  const changed = original.replace('marked as late', 'with the original due time');
  expect(changed).not.toEqual(original);
  writeFileSync(record, changed);
  const path = await exportReading({ project: dir, destination: join(root, 'changed-intent-reading') });
  await page.goto(pathToFileURL(path).href + '#theory=forma%2Foccurrences&view=intent');
  const main = page.getByRole('main');
  await expect(main).toContainText('Changed section');
  // The sentence that changed stands there twice, as it was and as it is.
  const notice = main.locator('.notice');
  await expect(notice).toContainText('marked as late');
  await expect(notice).toContainText('with the original due time');
  await expect(notice).not.toContainText('Snoozing dismisses');
  // The file wrapped this sentence, not its author.
  await expect(notice).toContainText(/arrives when the app next starts, marked as late/, { useInnerText: true });
  await page.getByRole('button', { name: 'Check at the time of linking' }).click();
  await expect(page.getByRole('group', { name: 'Check at the time of linking' })).toContainText('marked as late');
  await main.getByRole('link', { name: 'tests/reminders/snooze.test.js' }).first().click();
  await expect(main).toContainText('tied test');
  await page.goBack();
  await expect(main).toContainText('marked as late');
  await expect(main).toContainText('with the original due time');
});

test('unanswered experiments use the quoted command from review and blocked inputs need repair', async ({ page }) => {
  const dir = join(root, 'unanswered');
  mkdirSync(dir);
  const area = 'worker pool/forma';
  execFileSync(process.execPath, [cli, '--project', dir, 'init', 'delivery', '--example', '--area', area]);
  const open = async (out: string, hash: string) =>
    page.goto(pathToFileURL(await exportReading({ project: dir, destination: join(root, out) })).href + hash);
  const select = async (out: string) => {
    await open(out, '#theory=' + encodeURIComponent(area + '/delivery') + '&view=experiments');
    await expect(page.locator('.breadcrumb')).toHaveText('worker pool/delivery');
  };
  await select('pending');
  await expect(page.locator('.experiment pre.source')).toHaveText("forma --project . trial 'worker pool/delivery' once");
  rmSync(join(dir, area, 'delivery/designs/delivery.spock'));
  await select('blocked');
  await expect(page.locator('.experiment')).toContainText('Restore the input or repair its declaration.');
  await expect(page.locator('.experiment')).toContainText('worker pool/forma/delivery/theory.json · service · file');
  await expect(page.locator('.experiment')).toContainText('vocabulary.json · assumption:retention · bindings[].file');
  await expect(page.locator('.experiment pre.source')).toHaveCount(0);
  // The declaration still says what it takes for granted.
  await expect(page.locator('.experiment').getByRole('link', { name: 'retention', exact: true })).toBeVisible();
  // An unreadable part can hold the one experiment that a list lacks.
  const review = page.url().split('#')[0] + '#view=review', main = page.getByRole('main');
  await page.goto(review);
  await expect(main).toContainText('Part of this project cannot be read. Repair it to see what nobody examined.');
  writeFileSync(join(dir, area, 'delivery/theory.json'), '{');
  await open('damaged', '#view=review');
  await expect(main).toContainText('Part of this project cannot be read.');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('searchbox', { name: 'Search project' }).fill('worker pool/delivery');
  const hit = page.getByRole('dialog').locator('.searchHit');
  await expect(hit).toHaveCount(1);
  await expect(hit).toContainText('worker pool/delivery · blocked');
  await hit.getByRole('link').press('Enter');
  await expect(page).toHaveURL(/view=review$/);
});

test('the original failing reply can contain an action outside the coverage reported by Spock', async ({ page }) => {
  await page.goto(reminders + '#theory=forma%2Fattempts&view=experiments&experiment=one-call');
  await expect(page.locator('.state .action')).toContainText('Queue::start_late');
  await expect(page.locator('.history')).toContainText('Last reply in the original failing episode');
  await expect(page.locator('.labelled').filter({ hasText: 'Replay settings' })).toContainText('js · arguments []');
  const source = page.getByRole('button', { name: /Source as run/ });
  await source.click();
  await expect(page.locator('.caption').filter({ hasText: 'Driver SHA-256' })).toHaveText(
    /forma\/attempts\/conformance\/driver\.mjs · [a-f0-9]{64}/);
  await source.click();
  await expect(page.locator('.labelled').filter({ hasText: 'Requested without agreement' })).toContainText('Queue::start_late');
  await expect(page.locator('.labelled').filter({ hasText: 'No recorded request' })).toContainText('Queue::snooze');
  await page.getByRole('slider').press('Home');
  await expect(page.locator('.state .action')).toHaveText('reset');
  await expect(page.locator('.history')).not.toContainText('Last reply');
  await page.getByRole('button', { name: /Driver episode .* History/ }).click();
  await page.getByRole('option', { name: /Driver episode 2 / }).click();
  await expect(page.locator('.state .action')).toHaveText('reset');
});

test('small screens keep every section reachable without page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(url + '#theory=forma%2Fdelivery');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('searchbox', { name: 'Search project' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('searchbox', { name: 'Search project' })).toBeHidden();
  await page.getByRole('link', { name: 'Findings', exact: true }).click();
  await expect(page.locator('.finding')).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(360);
  for (const name of ['Map', 'Experiments', 'Models', 'Intent', 'Review', 'Compare']) {
    const button = sections(page).getByText(name, { exact: true });
    await expect(button).toBeInViewport();
    await button.click();
    if (name === 'Experiments') {
      await page.getByRole('button', { name: /Browse experiments/ }).click();
      await page.getByRole('option', { name: 'retry', exact: true }).click();
    }
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(360);
  }
});

test('the primary reading and timeline have no serious accessibility violations', async ({ page }) => {
  await page.goto(url + '#theory=forma%2Fdelivery');
  for (const label of ['Map', 'Findings', 'Experiments', 'Compare', 'Models']) {
    if (label === 'Findings') await page.getByRole('link', { name: label, exact: true }).click();
    else await sections(page).getByText(label, { exact: true }).click();
    if (label === 'Experiments') await page.locator('.experimentList a').filter({ hasText: 'retry' }).click();
    const scan = await new AxeBuilder({ page }).analyze();
    const problems = scan.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
      .map((v) => [v.id, ...v.nodes.map((n) => n.target.join(' '))]);
    expect(problems, label).toEqual([]);
  }
});

test('a failed detail can be retried within one generation and history loads on demand', async ({ page }) => {
  const instance = await serve({ project });
  const scripts: string[] = [];
  page.on('request', (req) => {
    if (req.resourceType() === 'script') scripts.push(new URL(req.url()).pathname);
  });
  try {
    await instance.ready;
    await page.route('**/api/theory?*', (route) => route.fulfill({
      status: 503, json: { error: 'The detail is temporarily unavailable.' },
    }), { times: 1 });
    await page.goto(instance.url + '&theory=forma%2Fdelivery');
    await expect(page.getByRole('alert')).toContainText('temporarily unavailable');
    await page.getByRole('button', { name: 'Refresh' }).click();
    await expect(page.locator('h1')).toContainText('Duplicate changes after a lost reply');
    await expect(page.getByRole('alert')).toHaveCount(0);
    const loaded = (name: string) => scripts.some((path) => path.startsWith('/chunks/' + name + '-'));
    expect(loaded('Findings')).toBe(false);
    expect(loaded('Experiments')).toBe(false);
    await page.getByRole('link', { name: /lost reply must leave/ }).click();
    await expect(page.getByRole('heading', { name: /lost reply must leave/ })).toBeVisible();
    expect(loaded('Findings')).toBe(true);
    expect(loaded('Experiments')).toBe(true);
  } finally { await instance.close(); }
});

test('an open page outlives every reading the server has let go, and asks for its theory once', async ({ page }) => {
  const live = join(root, 'open');
  cpSync(project, live, { recursive: true });
  const instance = await serve({ project: live, everyMs: 200 });
  const asked: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/theory')) asked.push(r.url()); });
  try {
    await instance.ready;
    await page.goto(instance.url + '&theory=forma%2Fdelivery');
    await expect(page.locator('h1')).toContainText('Duplicate changes after a lost reply');
    const devtools = await page.context().newCDPSession(page);
    const file = join(live, 'forma/delivery/theory.json');
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    let last = new URL(asked[0]!).searchParams.get('generation');
    // The server holds two readings. A third one leaves this page behind.
    for (const title of ['One', 'Two', 'Three']) {
      writeFileSync(file, JSON.stringify({ ...doc, title }));
      const news = await page.waitForResponse(async (r) => r.url().endsWith('/api/status') && (await r.json()).generation !== last, { timeout: 12000 });
      last = (await news.json()).generation;
      // The browser may drop whatever no page keeps, at any moment.
      await devtools.send('HeapProfiler.collectGarbage');
    }
    await page.waitForResponse((r) => r.url().endsWith('/api/status'), { timeout: 12000 });
    await expect(page.locator('h1')).toContainText('Duplicate changes after a lost reply');
    expect(asked.length).toBe(1);
    await page.getByRole('button', { name: 'Load new reading' }).click();
    await expect(page.locator('h1')).toContainText('Three');
  } finally { await instance.close(); }
});

test('live mode keeps the selected generation until the reader chooses to refresh', async ({ page }) => {
  const live = join(root, 'live');
  cpSync(project, live, { recursive: true });
  const instance = await serve({ project: live, everyMs: 200 });
  try {
    await instance.ready;
    await page.goto(instance.url + '&theory=forma%2Fdelivery');
    await expect(page.locator('h1')).toContainText('Duplicate changes after a lost reply');
    expect(page.url()).not.toContain(instance.token);
    const file = join(live, 'forma/delivery/theory.json');
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({ ...doc, title: 'Duplicate effects on retry' }));
    const update = page.getByRole('button', { name: 'Load new reading' });
    await expect(update).toBeVisible({ timeout: 12000 });
    await expect(page.locator('h1')).toContainText('Duplicate changes after a lost reply');
    await update.click();
    await expect(page.locator('h1')).toContainText('Duplicate effects on retry');
  } finally { await instance.close(); }
});
test('a detour keeps the observer separate from the explanation, and returns to the exact cited step', async ({ page, context }) => {
  await context.setOffline(true);
  await page.goto(reminders);
  await page.getByRole('link', { name: 'Notifier', exact: true }).click();
  await page.getByRole('link', { name: /The notifier cannot distinguish/ }).click();
  const opener = page.getByRole('button', { name: /after-stop · run/ });
  await opener.press('Enter');
  const panel = page.getByRole('region', { name: 'Cited answer' });
  await expect(panel).toBeFocused();
  // A change to an assumption leaves the recorded words alone. Today's
  // words wait beside the judgement that compared them.
  await expect(panel.locator('.reviewNote')).toContainText('subject forma/attempts#assumption:observer');
  await expect(panel.locator('.reviewed')).not.toContainText('Current statement');
  await expect(panel).toContainText('Fails when The notifier receives a stable identity for each scheduled occurrence.');
  await expect(panel).not.toContainText('A request adds, drops or changes a field');
  await expect(panel.getByRole('button', { name: 'Current scope and inputs' })).toHaveCount(1);
  await expect(panel.locator('.answer')).toBeInViewport();
  const visits = await page.evaluate(() => history.length);
  await panel.getByRole('slider').press('End');
  await expect(panel.getByRole('table', { name: 'Recorded · line 2' })).toContainText('553');
  await expect(panel.getByRole('table', { name: 'Recorded · line 2' })).not.toContainText('occurrence');
  const inferred = panel.getByRole('table', { name: 'Inferred by Spock' });
  await expect(inferred).toHaveCount(0);
  await expect(panel).toContainText('The observer did not record occurrence');
  await panel.getByRole('button', { name: 'One possible explanation' }).press('Enter');
  await expect(inferred).toContainText('occurrence');
  await expect(page).toHaveURL(/run=same-requests&path=1&step=2&inset=same-requests/);
  expect(await page.evaluate(() => history.length)).toBe(visits);
  const original = page.url();
  const copy = await context.newPage();
  await copy.goto(original);
  await expect(copy.locator('.stepCount')).toHaveText('2 / 2');
  await copy.close();
  const origin = panel.getByRole('link', { name: 'Compare run' });
  await origin.focus();
  const y = await page.evaluate(() => scrollY);
  await origin.press('Enter');
  await expect(page.getByText('No differing step')).toBeVisible();
  await expect(page.locator('.commonRun')).toContainText('One run');
  await page.getByRole('checkbox').press('Space');
  await page.getByRole('slider', { name: 'Right step' }).press('End');
  await expect(page).toHaveURL(/rightPath=1&rightStep=2&align=free/);
  const pair = page.url();
  await page.goBack();
  await expect(page).toHaveURL(original);
  await expect(origin).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
  await expect(page.locator('.stepCount')).toHaveText('2 / 2');
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(panel).toHaveCount(0);
  await page.goto(pair);
  await expect(page.locator('.stepCount')).toHaveText(['1 / 2', '2 / 2']);
});

test('a long citation opens at the beginning on a phone and closes to its passage', async ({ page, context }) => {
  const viewport = { width: 390, height: 844 };
  await page.setViewportSize(viewport);
  await page.goto(reminders);
  await page.getByRole('link', { name: 'Delivery worker', exact: true }).click();
  await page.getByRole('link', { name: 'A safe retry can still loop forever without completing the queue entry.' }).click();
  const interrupted = page.getByRole('button', { name: /interrupted · run/ });
  await interrupted.click();
  const panel = page.getByRole('region', { name: 'Cited answer' });
  await expect(panel.getByRole('button', { name: 'Close', exact: true })).toBeInViewport();
  await expect(panel.getByRole('button', { name: 'Next step' })).toBeInViewport();
  await expect(panel.locator('.stepCount')).toBeInViewport();
  const direct = await context.newPage();
  await direct.setViewportSize(viewport);
  await direct.goto(page.url());
  await expect(direct.getByRole('button', { name: 'Next step' })).toBeInViewport();
  await direct.keyboard.press('Escape');
  await expect(direct.getByRole('button', { name: /interrupted · run/ })).toBeFocused();
  await direct.close();

  const visits = await page.evaluate(() => history.length);
  await page.getByRole('button', { name: /progress · run/ }).click();
  await expect(panel.getByRole('button', { name: 'Close', exact: true })).toBeInViewport();
  expect(await page.evaluate(() => history.length)).toBe(visits);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(interrupted).toBeFocused();
  await expect(interrupted).toBeInViewport();
});

test('the project map keeps model roles, mapping limits and two readings of the same Check', async ({ page }) => {
  await page.goto(reminders);
  await page.getByRole('link', { name: 'Theories', exact: true }).click();
  const project = page.locator('.projectEntry').last();
  await expect(project.locator('.modelName')).toHaveText([/specification.*promise/i, /design.*provider/i, /implementation.*worker/i]);
  await project.getByRole('link', { name: 'Theory map' }).click();
  const lower = page.locator('.mapping').filter({ hasText: 'Splitting a send' });
  await expect(lower).toContainText('Worker::service');
  await expect(lower).toContainText('Check the boundary');
  await expect(lower).toContainText('other targets in the same file');
  await expect(lower).toContainText('stable (conforms)');
  await expect(page.getByText('Same model and target')).toHaveCount(2);
  await page.getByRole('link', { name: 'Checks', exact: true }).click();
  await page.getByRole('link', { name: /once-after-ten-minutes/ }).click();
  await expect(page.locator('.passage')).toHaveCount(2);
  await expect(page.getByText(/This checks a late start only/)).toBeVisible();
  await expect(page.getByText(/One snooze and a separate prototype/)).toBeVisible();
  await page.getByRole('link', { name: 'occurrences', exact: true }).click();
  await expect(page.locator('.breadcrumb')).toHaveText('occurrences');
  await expect(page.locator('main')).toContainText('ten-minute interval');
});

test('review distinguishes a repeated Check by its saved Intent owner and goes to that connection', async ({ page }) => {
  const dir = join(root, 'two-owners');
  cpSync(project, dir, { recursive: true });
  const id = 'behavior:reminder-fires-time-once-even:fires-once-after-restart';
  const owner = 'worker app';
  for (const name of ['intent', 'src', 'tests']) cpSync(join(project, name), join(dir, owner, name), { recursive: true });
  execFileSync(process.execPath, [cli, '--project', dir, 'link', 'forma/delivery', id, '--intent-root', owner,
    '--on', 'once', '--because', 'The worker can restart too.', '--limits', 'Only one worker.']);
  for (const name of ['.', owner]) {
    const file = join(dir, name, 'intent/behavior/reminder-fires-time-once-even.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('notifies exactly', 'notifies promptly and exactly'));
  }
  const output = await exportReading({ project: dir, destination: join(root, 'two-checks') });
  await page.goto(pathToFileURL(output).href + '#view=review');
  await expect(page.getByRole('link', { name: 'link · ' + id })).toBeVisible();
  const other = page.getByRole('link', { name: 'link · ' + owner + ' · ' + id });
  await expect(page.getByText("forma --project . handoff --intent-root 'worker app' '" + id + "'", { exact: true })).toBeVisible();
  await other.click();
  await expect(page.locator('main .passage')).toHaveCount(1);
  await expect(page.locator('main')).toContainText('The worker can restart too.');
  await expect(page.locator('main')).not.toContainText('A missing reply can trigger a retry.');
});

test('a confirmed interpretation leaves the saved statement and the reason for review visible', async ({ page }) => {
  const copy = join(root, 'reviewed');
  cpSync(project, copy, { recursive: true });
  const forma = (...args: string[]) => execFileSync(process.execPath, [cli, '--project', copy, ...args]);
  const file = join(copy, 'forma/delivery/analysis/once.json');
  const original = JSON.parse(readFileSync(file, 'utf8'));
  const statement = 'Two attempts by one client make at most one change.';
  const limit = 'No other client can send a request in this experiment.';
  writeFileSync(file, JSON.stringify({ ...original, statement, limits: [limit] }));
  // Before anybody judges it, the review shows both sentences.
  await page.goto(pathToFileURL(await exportReading({ project: copy, destination: join(root, 'open-page') })).href + '#view=review');
  const item = page.locator('main section').filter({ hasText: 'experiment · limits, statement' }).first();
  await expect(item.locator('.labelled').filter({ hasText: 'Statement as run' }).first()).toContainText(original.statement);
  await expect(item.locator('.labelled').filter({ hasText: 'Statement now' }).first()).toContainText(statement);
  for (const [kind, id] of [['experiment', 'once'], ['finding', 'remember']])
    forma('confirm', 'forma/delivery', kind!, id!, '--because', 'The retry already belongs to one client.', '--by', 'Sam');
  const saved = await exportReading({ project: copy, destination: join(root, 'reviewed-page') });
  await page.goto(pathToFileURL(saved).href + '#theory=forma%2Fdelivery&view=findings');
  await expect(page.locator('.finding .reviewNote').first()).toContainText('Confirmed by Sam');
  await page.getByRole('button', { name: /once · run lost-reply/ }).click();
  await expect(page.locator('.inset .experiment h2').first()).toHaveText(original.statement);
  await expect(page.locator('.inset .reviewed')).toContainText(statement);
  await page.getByRole('button', { name: 'Current scope and inputs' }).click();
  await expect(page.locator('.inset .reviewed')).toContainText(limit);
  await expect(page.locator('.inset .experiment')).toContainText(original.limits[0]);
  await expect(page.locator('.inset .reviewed')).toContainText('The retry already belongs to one client.');
  // A second edit opens the scope and a binding. What the review settled is
  // named, and its two versions stay within reach.
  const scope = 'One request and at most two attempts.', vocabulary = join(copy, 'forma/delivery/vocabulary.json');
  writeFileSync(file, JSON.stringify({ ...original, statement, scope, limits: [limit] }));
  writeFileSync(vocabulary, readFileSync(vocabulary, 'utf8').replace('at_most_once(self) -> Bool', 'at_most_once(self)'));
  const edited = pathToFileURL(await exportReading({ project: copy, destination: join(root, 'edited-page') })).href;
  await page.goto(edited + '#theory=forma%2Fdelivery&view=experiments&experiment=once');
  const notice = page.locator('.experiment .notice').first();
  await expect(notice).toContainText('Scope now' + scope);
  await expect(notice).toContainText('subject forma/delivery#property:one-changeBindings changed');
  await expect(notice).toContainText(/Settled on [-0-9]+ UTC by Sam · experiment · limits, statement · The retry already belongs to one client\./);
  await expect(notice).not.toContainText(statement);
  await page.getByRole('button', { name: 'Reworded since this run' }).click();
  const reworded = page.getByRole('group', { name: 'Reworded since this run' });
  await expect(reworded).toContainText('Statement now' + statement);
  // The next run is made under these words, and they change again.
  forma('run', 'forma/delivery', 'once', '--name', 'second');
  const newer = { ...original, statement: 'One client and two attempts make at most one change.', limits: [limit] };
  writeFileSync(file, JSON.stringify({ ...newer, scope }));
  forma('confirm', 'forma/delivery', 'experiment', 'once', '--because', 'The sentence still says the same.');
  writeFileSync(file, JSON.stringify({ ...newer, scope: 'One request.' }));
  const twice = pathToFileURL(await exportReading({ project: copy, destination: join(root, 'twice-edited-page') })).href +
    '#theory=forma%2Fdelivery&view=experiments&experiment=once';
  const main = page.locator('.experiment'), command = main.locator('pre.source').filter({ hasText: 'forma --project' });
  await page.goto(twice);
  await expect(notice).toContainText('Scope as run' + scope);
  await expect(main).toContainText('Current experiment · review');
  await expect(command).toHaveCount(1);
  await page.getByRole('button', { name: 'Reworded since this run' }).click();
  await expect(reworded).toContainText('Statement as run' + statement);
  // The first run was made under other words. Its page quotes none from the
  // second one, and it asks for nothing.
  await page.goto(twice + '&run=lost-reply');
  await expect(page.locator('.answer')).toContainText('as expected at recording · historical');
  await expect(notice).toContainText('experiment · scope');
  await expect(notice).not.toContainText('as run');
  await expect(main).not.toContainText('Current experiment ·');
  await expect(command).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Reworded since this run' })).toHaveCount(0);
});

test('a link opens the named run of an experiment with a distinct statement and result', async ({ page }) => {
  await page.goto(reminders + '#theory=forma%2Fattempts&view=experiments&experiment=duplicate&run=retry-after-stop');
  await expect(page.locator('.experiment .eyeline').first()).toContainText('Expected to fail · Existing behaviour · duplicate');
  await expect(page.locator('.experiment h2').first()).toHaveText('The scheduler sends at most one request per occurrence.');
  await expect(page.locator('.experiment .answer')).toContainText('counterexample');
  await page.getByRole('link', { name: 'Compare run' }).click();
  await expect(page).toHaveURL(/experiment=duplicate/);
});

test('a loop, two witnesses and the exact source of a bound term are independently reachable', async ({ page }) => {
  await page.goto(reminders + '#theory=forma%2Foccurrences&view=experiments&experiment=interrupted&step=3');
  await expect(page.locator('.state .action')).toHaveText('Service::interrupt');
  await expect(page.locator('.history')).toContainText('returns to step 2');
  await page.locator('.loop').press('Enter');
  await expect(page.locator('.stepCount')).toHaveText('2 / 3');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('searchbox', { name: 'Search project' }).fill('requests.spock');
  await page.getByRole('dialog').getByRole('link', { name: 'implementations/requests.spock', exact: true }).click();
  await expect(page.locator('.bound')).toContainText('occurrence: number');
  await page.locator('.margin').getByRole('link', { name: 'possibilities' }).click();
  await page.getByRole('link', { name: 'Compare run' }).click();
  await expect(page.locator('.commonRun')).toContainText('both sides use the same answer');
  await expect(page).toHaveURL(/path=1.*rightPath=2/);
  await expect(page.locator('tr.changed').filter({ hasText: 'occurrence' })).toHaveCount(1);
  await page.getByRole('button', { name: /Right theory$/ }).click();
  await page.getByRole('option', { name: 'occurrences' }).click();
  await expect(page).toHaveURL(/other=forma%2Foccurrences/);
  await expect(page.locator('.commonRun')).toHaveCount(0);
});

test('a long history counts the steps its list leaves out and ends with the loop', async ({ page }) => {
  const dir = join(root, 'ring'), folder = join(dir, 'forma/ring');
  for (const name of ['designs', 'analysis']) mkdirSync(join(folder, name), { recursive: true });
  writeFileSync(join(folder, 'theory.json'), JSON.stringify({ format: 4, title: 'A ring',
    models: [{ id: 'ring', file: 'designs/ring.spock', meaning: 'A counter goes up and falls back.' }] }));
  writeFileSync(join(folder, 'designs/ring.spock'), `struct Ring { n: Nat }
impl Ring {
    action start() -> Ring { Ring { n: 1 } }
    action tick(self) -> Ring { require self.n < 71; Self { n: self.n + 1 } }
    action back(self) -> Ring { require self.n == 71; Self { n: 66 } }
    action next(self) -> Ring { any { self.tick(), self.back() } }
    fn finishes() -> Temporal { eventually(fn(s: Ring) { s.n > 71 }) }
}
model ring {
    init = Ring::start;
    next = Ring::next;
    fairness = [weakly_fair(Ring::next)];
    properties = [Ring::finishes];
    deadlock = false;
}
`);
  writeFileSync(join(folder, 'analysis/ends.json'), JSON.stringify({ statement: 'The counter finishes.', operation: 'check',
    model: 'ring', target: 'ring', expect: 'counterexample', scope: 'One counter.', limits: ['No clock.'] }));
  execFileSync(process.execPath, [cli, '--project', dir, 'run', 'ring', '--name', 'first']);
  const where = pathToFileURL(await exportReading({ project: dir, destination: join(root, 'ring-page') })).href +
    '#theory=forma%2Fring&view=experiments&experiment=ends';
  const rail = page.getByRole('group', { name: 'History steps' }), fair = 'Assumes weak fairness · Ring::next';
  await page.goto(where);
  await expect(page.locator('.labelled').filter({ hasText: /^Fairness/ })).toContainText(fair);
  await expect(rail.locator('.caption')).toHaveText('31 later steps');
  await expect(rail.getByRole('button').last()).toHaveText('40Ring::tick');
  await page.goto(where + '&run=first&path=1&step=22');
  await expect(rail.locator('.caption')).toHaveText(['1 earlier step', '10 later steps']);
  await page.getByRole('slider').press('End');
  await expect(rail.locator('.caption')).toHaveText('50 earlier steps');
  await expect(rail.getByRole('button').last()).toHaveText('↰Ring::back to step 66');
  await page.getByRole('link', { name: 'Compare run' }).click();
  await page.getByRole('button', { name: 'Scope and limits' }).first().press('Enter');
  await expect(page.locator('.compareAnswer').first()).toContainText(fair);
});

test('a shared subject preserves distinct meanings in different folders', async ({ page }) => {
  const project = fileURLToPath(new URL('../../../../examples/todos/', import.meta.url));
  const file = await exportReading({ project, destination: join(root, 'todos') });
  await page.goto(pathToFileURL(file).href);
  await page.getByRole('link', { name: 'Subjects' }).click();
  await page.getByRole('link', { name: 'property:never-reappears' }).click();
  await expect(page.locator('.passage')).toHaveCount(2);
  await expect(page.locator('.passage').first()).toContainText('visible again on that device');
  await expect(page.locator('.passage').last()).toContainText('live again on the server');
  await page.getByRole('link', { name: 'device/offline-deletion' }).click();
  await expect(page.locator('.breadcrumb')).toHaveText('device/offline-deletion');
  await page.goBack();
  await expect(page.locator('.passage')).toHaveCount(2);
  await page.goto(url + '#view=subjects&subject=assumption:retention');
  await expect(page.locator('.passage')).toContainText([/Fails when A retry can arrive/, /Fails when A retry can arrive/]);
});

test('a missing address cannot silently select a different theory, answer or step', async ({ page }) => {
  const q = 'theory=forma%2Fattempts&view=experiments&experiment=after-stop';
  const cases = [
    ['theory=deleted', 'Theory'], ['theory=forma%2Fattempts&view=invalid', 'Reading'],
    [q + '-missing', 'Experiment'], [q + '&run=999999', 'Run'], [q + '&step=3', 'Step'], [q + '&path=4', 'History'],
    ['theory=forma%2Fattempts&view=models&model=gone', 'Model'],
    ['theory=forma%2Fattempts&view=compare&other=gone', 'Theory'],
  ] as const;
  for (const [hash, what] of cases) {
    await page.goto(reminders + '#' + hash);
    await expect(page.getByRole('heading', { name: what + ' unavailable' })).toBeVisible();
    await expect(page.locator('.stepCount')).toHaveCount(0);
    await expect(page.locator('main .empty a')).toBeVisible();
  }
});

test('a changed source leads from the historical result to the first different line', async ({ page }) => {
  const edited = join(root, 'todos');
  cpSync(new URL('../../../../examples/todos/', import.meta.url), edited, { recursive: true });
  const path = 'device/forma/offline-deletion/designs/device.spock';
  const source = readFileSync(join(edited, path), 'utf8');
  writeFileSync(join(edited, path), source.replace('FILTER_DELETED && self.local_deleted',
    'FILTER_DELETED && self.local_deleted && !self.committed'));
  const where = pathToFileURL(await exportReading({ project: edited, destination: join(root, 'edited') })).href;
  await page.goto(where + '#view=review');
  await page.getByRole('button', { name: /^Experiments \d/ }).click();
  await expect(page.locator('main .passage')).toHaveCount(3);
  await page.getByRole('link', { name: 'experiment · filter-list' }).click();
  await expect(page.locator('.answer')).toContainText('as expected at recording · previous');
  await expect(page.locator('.experiment')).toContainText('Current experiment · stale');
  await expect(page.locator('.experiment pre.source').first()).toHaveText('forma --project . trial device/offline-deletion filter-list');
  const first = page.locator('.firstChange');
  await expect(first).toContainText('since run delayed-list');
  await expect(first.locator('dd').first()).not.toContainText('!self.committed');
  await expect(first.locator('dd').last()).toContainText('!self.committed');
  await first.getByRole('link', { name: path + ' · line 41' }).click();
  await expect(page.locator('.numbered [data-destination]')).toBeInViewport();
  await expect(page.locator('.numbered [data-destination]')).toContainText('!self.committed');
  await page.goBack();
  await expect(first).toBeInViewport();
  await page.goBack();
  await expect(page.getByRole('button', { name: /^Experiments \d/ })).toHaveAttribute('aria-pressed', 'true');
});

test('Files separates direct Check links and provisional effects and restores the filtered result', async ({ page, context }) => {
  await context.setOffline(true);
  await page.goto(reminders);
  await page.getByRole('link', { name: 'Files', exact: true }).click();
  const scheduler = 'src/scheduler/scheduler.js';
  await selectFileGroup(page, 'Watched files · 11');
  const row = page.getByRole('row', { name: /scheduler\.js/ });
  await expect(row.getByRole('cell')).toHaveText(['2', '5', '4', '·'], { useInnerText: true });
  await row.getByRole('link').press('Enter');
  await expect(page.getByRole('heading', { name: 'Rerun if this changes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Review the interpretation if this changes' })).toBeVisible();
  const declarations = page.getByRole('button', { name: 'Declared in Forma' });
  await declarations.press('Enter');
  const list = page.getByRole('group', { name: 'Declared in Forma' });
  await expect(list.locator('code')).toHaveCount(7);
  await expect(list).toContainText('forma/components/scheduler/behaviours/retry.json');
  await expect(list).toContainText('forma/system.json');
  await expect(list).toContainText('forma/attempts/conformance/after-stop.json');
  await expect(list).toContainText('assumption:after-send · watch, assumption:observer · watch');
  await declarations.press('Enter');
  await expect(page.locator('main .passage')).toHaveCount(9);
  await expect(page.getByRole('heading', { name: 'Findings that depend on the result' })).toBeVisible();
  await expect(page.getByText('attempts#same-requests', { exact: true })).toBeVisible();
  await page.locator('main .writing h3 a').first().click();
  await expect(page).toHaveURL(/view=experiments&experiment=driver&run=retry-after-stop/);
  await page.goBack();
  await expect(page.locator('.preface code')).toHaveText(scheduler);
  await page.goBack();
  await expect(fileGroups(page)).toContainText('Watched files · 11');
  await expect(row.getByRole('link')).toBeFocused();
  await selectFileGroup(page, 'Tied tests · 2');
  await page.getByRole('link', { name: 'tests/reminders/snooze.test.js' }).click();
  await expect(page.locator('main .passage')).toHaveCount(2);
  await expect(page.locator('main')).toContainText('tied test');
  await page.locator('main h3 a').last().click();
  await expect(page).toHaveURL(/view=intent&link=/);
  await expect(page.locator('main')).toContainText('Left open');
  await page.goto(reminders + '#view=files&file=gone');
  await expect(page.getByRole('heading', { name: 'File unavailable' })).toBeVisible();
});

test('a reader can follow the reason for a proposal to the actual app and return', async ({ page }) => {
  await page.goto(reminders + '#view=files&file=src%2Fscheduler%2Fscheduler.js');
  const finding = page.getByRole('link', { name: /receipt key must survive/ });
  await finding.click();
  await expect(page).toHaveURL(/finding=key-lifetime/);
  const earlier = page.getByRole('link', { name: /attempts · same-requests/ });
  await earlier.click();
  await expect(page).toHaveURL(/finding=same-requests/);
  await page.getByRole('button', { name: /after-stop · run same-requests/ }).click();
  await expect(page.getByRole('region', { name: 'Cited answer' })).toContainText('Up to 2 model states fit the same step');
  await page.goBack();
  await page.goBack();
  await expect(earlier).toBeFocused();
  await page.goBack();
  await expect(finding).toBeFocused();
});

test('files fit narrow screens and retain accessible tables and links', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 790 });
  await page.goto(reminders + '#view=files');
  const scheduler = page.getByRole('link', { name: 'src/scheduler/scheduler.js' });
  expect(await scheduler.evaluate((a) => a.clientHeight)).toBeLessThan(51);
  await expect(page.getByRole('row', { name: /scheduler\.js/ })).toContainText('Findings 4');
  await page.setViewportSize({ width: 360, height: 790 });
  for (const label of ['directory', 'file']) {
    if (label === 'file') {
      await page.getByRole('link', { name: 'src/scheduler/scheduler.js' }).click();
      await page.getByRole('button', { name: 'Declared in Forma' }).click();
    }
    await expect(page.locator('main h1')).toHaveText('Files');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    const scan = await new AxeBuilder({ page }).analyze();
    expect(scan.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
      .map((v) => [v.id, ...v.nodes.map((n) => n.target.join(' '))]), label).toEqual([]);
  }
});

test('skip to reading keeps the address and each tab identifies the owner', async ({ page }) => {
  await page.goto(reminders);
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /^data:image\/svg\+xml/);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('button', { name: 'Skip to reading' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await skip.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  expect(page.url()).toEqual(reminders);
  await page.getByRole('link', { name: 'Notifier', exact: true }).click();
  await page.getByRole('link', { name: /The notifier cannot distinguish/ }).click();
  const opener = page.getByRole('button', { name: /after-stop · run/ });
  await opener.press('Enter');
  await expect(page).toHaveTitle(/after-stop · Run same-requests · Findings · attempts · (?:Reminders · )?Forma/);
  const panel = page.getByRole('region', { name: 'Cited answer' });
  await expect(panel).toBeFocused();
  await expect(opener).toHaveAttribute('aria-controls', (await panel.getAttribute('id'))!);
  const origin = page.url();
  await skip.focus();
  await skip.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  expect(page.url()).toEqual(origin);
});

test('project search returns focus on dismissal and finds a driver by its watched source', async ({ page }) => {
  await page.goto(reminders);
  const control = page.getByRole('button', { name: 'Search' });
  await control.press('Enter');
  await expect(page.getByRole('searchbox', { name: 'Search project' })).toBeFocused();
  await page.getByRole('searchbox', { name: 'Search project' }).fill('prototype/delivery.mjs');
  await expect(page.getByRole('dialog').getByRole('link', { name: 'drive', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(control).toBeFocused();
  // A component has terms of its own.
  await control.press('Enter');
  const meaning = 'One occasion on which a reminder is due';
  await page.getByRole('searchbox', { name: 'Search project' }).fill(meaning);
  const needs = page.getByRole('checkbox', { name: 'Only theories needing review' });
  await needs.press('Space');
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('No matching entries.');
  await needs.press('Space');
  await page.getByRole('dialog').getByRole('link', { name: 'Occurrence', exact: true }).press('Enter');
  await expect(page).toHaveURL(/view=system&part=scheduler/);
  await page.getByRole('button', { name: 'Vocabulary' }).press('Enter');
  await expect(page.getByRole('main')).toContainText(meaning);
  await page.getByRole('button', { name: 'Help' }).press('Enter');
  await expect(page.getByRole('dialog')).toContainText('Drive tests');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Help' })).toBeFocused();
});

test('the bound line is addressable and unavailable readings keep their saved meaning', async ({ page }) => {
  await page.goto(reminders + '#theory=forma%2Fattempts&view=models&subject=entity%3Aoccurrence');
  await page.getByRole('link', { name: /^line [0-9]+/ }).click();
  await expect(page).toHaveURL(/line=15/);
  await expect(page.locator('.bound')).toBeFocused();
  await expect(page.locator('.bound')).toBeInViewport();
  await page.goto(page.url().replace('line=15', 'line=16'));
  await expect(page.getByText('Source line unavailable')).toBeVisible();

  const dir = join(root, 'missing-intent');
  cpSync(project, dir, { recursive: true });
  rmSync(join(dir, 'intent'), { recursive: true });
  const source = join(dir, 'forma/delivery/designs/delivery.spock');
  writeFileSync(source, readFileSync(source, 'utf8') + '\n// local edit\n');
  const newUrl = pathToFileURL(await exportReading({ project: dir, destination: join(root, 'old-run') })).href;
  await page.goto(newUrl + '#theory=forma%2Fdelivery&view=intent');
  await expect(page.getByText(/This is the saved wording/)).toBeVisible();
  await expect(page.locator('.writing')).toContainText('restart.test.js');
  await page.goto(newUrl + '#theory=forma%2Fdelivery&view=experiments&experiment=retry&run=lost-reply');
  await expect(page.getByText('previous', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Source as run/ }).click();
  await expect(page.locator('.source').first()).not.toContainText('local edit');
  await page.getByRole('link', { name: 'Current model' }).click();
  await expect(page.locator('.numbered')).toContainText('local edit');
  await page.goBack();
  await expect(page.getByRole('button', { name: /Source as run/ })).toHaveAttribute('aria-expanded', 'true');
});

test('long addresses, comparisons and insets fit narrow and enlarged readings', async ({ page }) => {
  const a = '#theory=forma%2Fattempts';
  for (const viewport of [{ width: 320, height: 720 }, { width: 980, height: 900 }]) {
    await page.setViewportSize(viewport);
    for (const hash of ['', '#view=checks', '#view=subjects', a + '&view=experiments&experiment=after-stop&step=2',
      a + '&view=findings&experiment=after-stop&run=same-requests&inset=same-requests', a + '&view=models',
      a + '&view=compare&experiment=after-stop&right=after-snooze&align=free', '#theory=forma%2Foccurrences&view=map']) {
      await page.goto(reminders + hash);
      await expect(page.locator('main')).toBeVisible();
      await page.evaluate(async (large) => {
        document.documentElement.style.fontSize = large ? '200%' : '';
        await document.fonts.ready;
      }, viewport.width > 900);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), hash).toBeLessThanOrEqual(viewport.width);
    }
  }
});

test('every project and theory list starts with a filter, even in an empty theory', async ({ page }) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 820 });
    for (const view of ['project', 'checks', 'subjects', 'files', 'review']) {
      await page.goto(reminders + '#view=' + view);
      await expect(page.locator('main .filters')).toBeInViewport();
      await expect(page.locator('main').getByRole('searchbox')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    for (const view of ['findings', 'intent', 'map', 'models', 'experiments', 'review', 'compare']) {
      await page.goto(reminders + '#theory=forma%2Foccurrences&view=' + view);
      await expect(page.locator('main .filters')).toBeInViewport();
      await expect(page.locator('main').getByRole('searchbox')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  }
  const blank = join(root, 'empty-theory');
  mkdirSync(blank);
  execFileSync(process.execPath, [cli, '--project', blank, 'init', 'cart']);
  const where = pathToFileURL(await exportReading({ project: blank, destination: join(root, 'blank') })).href;
  for (const view of ['findings', 'intent', 'map', 'models', 'experiments', 'review', 'compare']) {
    await page.goto(where + '#theory=forma%2Fcart&view=' + view);
    await expect(page.locator('main .filters')).toBeInViewport();
    await expect(page.locator('main').getByRole('searchbox')).toHaveCount(0);
    await expect(page.locator('main')).toContainText('No ');
  }
});

test('theory scope persists between directories and an item keeps its complete relationships', async ({ page }) => {
  await page.goto(reminders + '#view=project');
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.locator('.summaryRow')).toHaveCount(2);
  await expect(page.getByRole('button', { name: /Filter by theory/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'Filter by occurrences', exact: true }).click();
  await expect(page.locator('.summaryRow')).toHaveCount(1);
  await expect(page).toHaveURL(/scope=forma%2Foccurrences/);
  const nav = page.getByRole('navigation', { name: 'Project', exact: true });
  await nav.getByText('Checks').click();
  await expect(page.locator('.term')).toHaveCount(1);
  await expect(page.locator('.term .passage')).toHaveCount(2);
  await expect(page.locator('.term')).not.toContainText('forma/');
  await nav.getByText('Files').click();
  await selectFileGroup(page, 'Models · 5');
  await expect(page.getByRole('table')).toHaveCount(1);
  await expect(page.locator('.files tbody tr')).toHaveCount(5);
  const link = page.getByRole('link', { name: 'occurrences/implementations/worker.spock', exact: true });
  await link.click();
  await expect(page.locator('.preface code')).toHaveText('forma/occurrences/implementations/worker.spock');
  await page.goBack();
  await expect(fileGroups(page)).toContainText('Models · 5');
  await expect(link).toBeFocused();
  await page.reload();
  await expect(link).toBeVisible();
  await nav.getByText('Subjects').click();
  await expect(page).toHaveURL(/scope=forma%2Foccurrences/);
  await expect(page.locator('main')).not.toContainText('assumption:after-send');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('.terms').first()).toContainText('property:one-request');
  await expect(page.locator('main')).toContainText('assumption:after-send');
  await expect(page).not.toHaveURL(/scope=/);
});

test('a narrow reading changes groups, selects a result and reports a disappeared group', async ({ page }) => {
  await page.setViewportSize({ width: 355, height: 830 });
  await page.goto(reminders + '#view=files');
  await page.getByRole('button', { name: /All groups/ }).click();
  await page.getByRole('option', { name: 'Tied tests · 2' }).click();
  await expect(page.locator('.files tbody tr')).toHaveCount(2);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('.files tbody tr')).toHaveCount(12);
  await page.goto(reminders + '#view=files&group=Old+name');
  await expect(page.locator('.filters')).toContainText('Old name');
  await expect(page.locator('.files tbody tr')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('.files tbody tr')).toHaveCount(12);
});

test('filtering local pages preserves the chosen answer, the source line and the finding on return', async ({ page }) => {
  const where = reminders + '#theory=forma%2Foccurrences';
  await page.goto(where + '&view=experiments');
  await page.getByRole('button', { name: /^Conformance/ }).click();
  await expect(page.locator('.experimentRef')).toHaveCount(2);
  await page.getByRole('button', { name: /Browse experiments/ }).click();
  await page.getByRole('option', { name: 'drive', exact: true }).click();
  await expect(page.locator('.experiment .eyeline').first()).toContainText('drive');
  await page.reload();
  await expect(page).toHaveURL(/experiment=drive/);
  await page.goto(where + '&view=models');
  await page.getByRole('button', { name: /Browse models and subjects/ }).click();
  await page.getByRole('option', { name: 'worker', exact: true }).click();
  await expect(page.locator('.fileSource h3')).toContainText('worker.spock');
  await page.goto(where + '&view=findings');
  await page.getByRole('button', { name: /Browse findings/ }).click();
  await page.getByRole('option', { name: 'progress-needs-an-opening' }).click();
  await expect(page.locator('.finding')).toHaveCount(1);
  await page.locator('.evidenceList button.turn').first().click();
  await expect(page.getByRole('region', { name: 'Cited answer' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/finding=progress-needs-an-opening/);
  await expect(page.locator('.finding')).toHaveCount(1);
  await page.goto(where + '&view=compare');
  await page.getByRole('button', { name: /^Scheduler \d/ }).click();
  await page.getByRole('link', { name: 'Use on right' }).first().click();
  await expect(page).toHaveURL(/other=forma%2Fattempts/);
});

test('live directories refresh on edits without losing the filter or admitting a separate root', async ({ page }) => {
  test.setTimeout(35000);
  const dir = join(root, 'live-directory');
  cpSync(project, dir, { recursive: true });
  const child = join(dir, 'worker');
  const instance = await serve({ project: dir, everyMs: 250 });
  try {
    await instance.ready;
    await page.goto(instance.url);
    await page.getByRole('button', { name: 'Areas', exact: true }).click();
    await page.getByRole('button', { name: /^worker 1/ }).click();
    await expect(page.locator('.projectEntry')).toHaveCount(1);
    execFileSync(process.execPath, [cli, '--project', child, 'root', 'Separate program']);
    await expect(page.locator('.filters')).toContainText('The branch “Areas/worker” is unavailable', { timeout: 12000 });
    await expect(page.locator('.projectEntry')).toHaveCount(0);
    await expect(page).toHaveURL(/under=Areas%2Fworker/);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.locator('.projectEntry')).toHaveCount(1);
    execFileSync(process.execPath, [cli, '--project', dir, 'init', 'third', '--topic', 'Delivery']);
    await expect(page.locator('.projectEntry')).toHaveCount(2, { timeout: 12000 });
    await expect(page.locator('main')).not.toContainText('worker/delivery');
    await expect(page.locator('main')).toContainText('Delivery');
    rmSync(join(dir, 'forma/third/theory.json'));
    await expect(page.locator('.projectEntry')).toHaveCount(1, { timeout: 12000 });
  } finally { await instance.close(); }
});

test('a live step without session storage needs the launch URL again on reload', async ({ page }) => {
  const instance = await serve({ project });
  try {
    await instance.ready;
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('Storage blocked', 'SecurityError'); },
      });
    });
    await page.goto(instance.url);
    await page.getByRole('link', { name: 'Duplicate changes after a lost reply' }).first().click();
    await sections(page).getByText('Experiments', { exact: true }).click();
    await page.locator('.experimentList a').filter({ hasText: /^retry/ }).click();
    await page.getByRole('button', { name: 'Next step', exact: true }).click();
    await expect(page.locator('.stepCount')).toHaveText('2 / 4');
    const step = page.url();
    expect(step).not.toContain('token=');
    await page.reload();
    await expect(page.getByText(/Open the launch URL/)).toBeVisible();
    await page.goto(instance.url);
    await expect(page.getByRole('link', { name: 'Duplicate changes after a lost reply' }).first()).toBeVisible();
    expect(page.url()).not.toContain('token=');
    await page.goto(step);
    await expect(page.locator('.stepCount')).toHaveText('2 / 4');
    await expect(page.locator('.action')).toHaveText('Server::apply');
  } finally { await instance.close(); }
});

test('a shared step opens in a separately authorised tab without sharing launch credentials', async ({ page, context }) => {
  const instance = await serve({ project });
  try {
    await instance.ready;
    await page.goto(instance.url);
    await expect(page.getByRole('link', { name: 'Duplicate changes after a lost reply' }).first()).toBeVisible();
    const other = await context.newPage();
    try {
      await other.goto(url);
      await other.getByRole('link', { name: 'Duplicate changes after a lost reply' }).first().click();
      await sections(other).getByText('Experiments', { exact: true }).click();
      await other.locator('.experimentList a').filter({ hasText: /^retry/ }).click();
      await other.getByRole('button', { name: 'Next step', exact: true }).click();
      await expect(other.locator('.stepCount')).toHaveText('2 / 4');
      const step = new URL(other.url()).hash;
      expect(step).toMatch(/run=lost-reply.*path=1&step=2/);
      expect(step).not.toContain('token=');
      const target = new URL(step, page.url()).href;
      expect(target).not.toContain('token=');
      await other.goto(target);
      await expect(other.getByText(/Open the launch URL/)).toBeVisible();
      await page.goto(target);
      await expect(page.locator('.stepCount')).toHaveText('2 / 4');
      await expect(page.locator('.action')).toHaveText('Server::apply');
    } finally { await other.close(); }
  } finally { await instance.close(); }
});

test('a renamed model and a regrouping keep the open historical step and identify a lost branch', async ({ page }) => {
  test.setTimeout(35000);
  const dir = join(root, 'moved-source');
  cpSync(project, dir, { recursive: true });
  const view = join(dir, 'forma/view.json');
  const classify = (name: string) => writeFileSync(view, JSON.stringify({ format: 1,
    views: { Teams: { groups: { [name]: ['delivery'], Worker: ['worker/delivery'] } } } }));
  classify('Service');
  const instance = await serve({ project: dir, everyMs: 200 });
  try {
    await instance.ready;
    await page.goto(instance.url + '&under=Teams%2FService&layout=list');
    await page.getByRole('link', { name: 'Duplicate changes after a lost reply' }).click();
    await sections(page).getByText('Experiments', { exact: true }).click();
    await page.locator('.experimentList a').filter({ hasText: /^retry/ }).click();
    await page.getByRole('button', { name: 'Next step', exact: true }).click();
    await expect(page.locator('.stepCount')).toHaveText('2 / 4');
    await expect(page).toHaveURL(/run=lost-reply.*path=1&step=2/);
    const address = page.url();

    const folder = join(dir, 'forma/delivery');
    const old = 'designs/delivery.spock', next = 'designs/server.spock';
    renameSync(join(folder, old), join(folder, next));
    for (const name of ['theory.json', 'vocabulary.json']) {
      const file = join(folder, name);
      writeFileSync(file, readFileSync(file, 'utf8').replaceAll(old, next));
    }
    classify('Requests');
    const refresh = page.getByRole('button', { name: 'Load new reading' });
    await expect(refresh).toBeVisible({ timeout: 12000 });
    await page.getByRole('button', { name: 'Theory paths' }).click();
    await expect(page.getByRole('navigation', { name: 'Theory paths' })).toContainText('Teams / Service');
    await refresh.click();
    await expect(page.getByRole('navigation', { name: 'Theory paths' })).toContainText('Teams / Requests');
    await expect(page).toHaveURL(address);
    await expect(page.locator('.stepCount')).toHaveText('2 / 4');
    await page.reload();
    await expect(page).toHaveURL(address);
    await expect(page.locator('.state .action')).toHaveText('Server::apply');
    await page.getByRole('button', { name: /Source as run/ }).click();
    await expect(page.getByRole('heading', { name: /designs\/delivery\.spock/ })).toBeVisible();
    await page.getByRole('link', { name: 'Current model' }).click();
    await expect(page.locator('.fileSource h3')).toHaveText(next);
    await page.goBack();
    await expect(page).toHaveURL(address);
    await expect(page.locator('.stepCount')).toHaveText('2 / 4');
    // Return through the first experiment and the finding to the saved branch.
    await page.goBack();
    await page.goBack();
    await page.goBack();
    await expect(page).toHaveURL(/under=Teams%2FService/);
    await expect(page.locator('.filters')).toContainText('The branch “Teams/Service” is unavailable');
    await expect(page.locator('.summaryRow')).toHaveCount(0);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.locator('.summaryRow')).toHaveCount(2);
    await page.getByRole('button', { name: /^Requests 1/ }).click();
    await page.getByRole('link', { name: 'Files', exact: true }).click();
    await expect(page.getByRole('table', { name: 'Models' })).toContainText(next);
  } finally { await instance.close(); }
});

test('an existing theory outside the selected branch stays reachable after a regrouping', async ({ page }) => {
  await page.goto(reminders + '#view=files&under=Domains%2FDelivery%2FProgress&scope=forma%2Fattempts');
  await expect(page.locator('.filters')).toContainText('“attempts” is outside “Domains/Delivery/Progress”');
  await expect(page.locator('.files tbody tr')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('No declared file');
  await expect(page.locator('.groupTabs, .groupPick, .filterMeta [role="status"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Show attempts across the project' }).click();
  await expect(page).toHaveURL(/scope=forma%2Fattempts/);
  await expect(page).not.toHaveURL(/under=/);
  await selectFileGroup(page, 'Models · 2');
  await expect(page.getByRole('link', { name: 'attempts/implementations/requests.spock' })).toBeVisible();

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(reminders + '#view=review&under=Domains%2FOld&scope=forma%2Fattempts');
  await expect(page.locator('.filters')).toContainText('The branch “Domains/Old” is unavailable');
  await expect(page.getByRole('heading', { name: 'No outstanding review' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Theories', exact: true }).click();
  await expect(page.locator('.filters')).toContainText('The branch “Domains/Old” is unavailable');
  await page.getByRole('link', { name: 'Show attempts across the project' }).click();
  await expect(page.locator('.projectEntry')).toHaveCount(1);
  await expect(page.locator('.projectEntry')).toContainText('Retries and snoozes at the notifier');
});

test('a lost branch hides list counts while direct items still open', async ({ page }) => {
  for (const [view, field, back] of [
    ['checks', 'link', 'All linked Checks'], ['subjects', 'subject', 'All subjects'], ['files', 'file', 'All files'],
  ] as const) {
    await page.goto(reminders + '#view=' + view);
    const item = await page.locator('main a[href^="#view=' + view + '&' + field + '="]').first().getAttribute('href');
    expect(item).toBeTruthy();
    await page.goto(reminders + item + '&under=Areas%2FFormer');
    await expect(page.locator('.filters')).toContainText('The branch “Areas/Former” is unavailable');
    await expect(page.locator('.filterMeta [role="status"]')).toHaveCount(0);
    await expect(page.locator('main .empty')).toHaveCount(0);
    await page.getByRole('link', { name: back, exact: true }).click();
    await expect(page).toHaveURL(/under=Areas%2FFormer/);
    await expect(page.locator('main .empty, .groupTabs, .groupPick')).toHaveCount(0);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.locator('.filterMeta [role="status"]')).toBeVisible();
  }
});

test('the component route reaches the notifier and the domain route explains a cited source', async ({ page, context }) => {
  await context.setOffline(true);
  await page.goto(reminders + '#view=project');
  await page.getByRole('button', { name: /^Scheduler 1/ }).click();
  await page.getByRole('link', { name: 'Files', exact: true }).click();
  await selectFileGroup(page, 'Models · 2');
  const source = page.getByRole('link', { name: 'attempts/implementations/requests.spock', exact: true });
  await source.click();
  await page.getByRole('button', { name: 'Declared in Forma' }).click();
  await page.locator('.inputLocations').getByRole('link', { name: 'requests', exact: true }).click();
  await expect(page).toHaveURL(/model=requests/);
  await expect(page.locator('.fileSource')).toContainText('The notifier receives the reminder ID');
  await expect(page.locator('.fileSource')).toContainText('an occurrence number the notifier never receives');
  await expect(page.locator('.fileSource').getByRole('link', { name: 'observer', exact: true })).toBeVisible();
  await page.getByRole('navigation', { name: 'Subjects' }).getByRole('link', { name: 'assumption:observer' }).click();
  await expect(page.locator('main')).toContainText('The notifier receives the reminder ID');
  await expect(page.locator('.fileSource h3')).toHaveText('implementations/requests.spock');
  await page.reload();
  await expect(page.locator('.fileSource h3')).toHaveText('implementations/requests.spock');
  await page.goto(reminders + '#view=project');
  await page.getByRole('button', { name: 'Domains', exact: true }).click();
  await page.getByRole('button', { name: /^Delivery 2/ }).click();
  await page.getByRole('button', { name: /^Progress 1/ }).click();
  await page.getByRole('link', { name: 'Files', exact: true }).click();
  await selectFileGroup(page, 'Models · 5');
  await source.click();
  await expect(page.locator('main')).toContainText('Cites attempts#same-requests');
  await expect(page.getByRole('link', { name: 'The receipt key must survive retries and change on snooze.' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'attempts/implementations/queue.spock', exact: true }).click();
  await expect(page.locator('main')).toContainText('Cites attempts#retry-window');
  await expect(page.getByRole('link', { name: /The prototype keeps one receipt across a restart/ })).toBeVisible();
});

test('a subject with several model uses keeps its source binding and refuses a lost connection', async ({ page }) => {
  const dir = join(root, 'shared-meaning');
  const folder = join(dir, 'forma/history');
  mkdirSync(join(folder, 'designs'), { recursive: true });
  const subject = 'entity:receipt';
  const models = ['prior', 'current', 'other'].map((id) => {
    const file = 'designs/' + id + '.spock';
    writeFileSync(join(folder, file), '// One receipt per occurrence');
    return { id, file, meaning: 'A receipt per occurrence.', uses: id === 'other' ? [] : [subject] };
  });
  writeFileSync(join(folder, 'theory.json'), JSON.stringify({ format: 4, title: 'Receipts', models }));
  mkdirSync(join(folder, 'analysis'));
  writeFileSync(join(folder, 'analysis/retry.json'), JSON.stringify({
    statement: 'A retry keeps its receipt.', scope: 'One retry.', limits: ['No simultaneous requests.'],
    model: 'current', target: 'current', operation: 'check',
  }));
  writeFileSync(join(folder, 'vocabulary.json'), JSON.stringify({ subjects: [{
    id: subject, meaning: 'A retry keeps its receipt.',
    bindings: [{ file: 'designs/current.spock', term: 'One receipt', experiments: ['retry'] }],
  }] }));
  const url = pathToFileURL(await exportReading({ project: dir, destination: join(root, 'use-links') })).href;
  const where = url + '#theory=forma%2Fhistory&view=models&subject=entity%3Areceipt';
  await page.goto(where);
  await expect(page.locator('.fileSource h3')).toHaveText('designs/current.spock');
  await page.getByRole('link', { name: 'prior', exact: true }).click();
  await expect(page.locator('.fileSource h3')).toHaveText('designs/prior.spock');
  await expect(page.locator('.bound')).toHaveCount(0);
  await page.goto(where + '&model=other');
  await expect(page.getByText('Model connection unavailable')).toBeVisible();
  await page.getByRole('link', { name: 'Read ' + subject }).click();
  await expect(page.locator('.fileSource h3')).toHaveText('designs/current.spock');
});

test('a declared file leads to its assumption and model before the first experiment', async ({ page }) => {
  const dir = join(root, 'unconsumed');
  const folder = join(dir, 'forma/refunds');
  mkdirSync(join(folder, 'designs'), { recursive: true });
  writeFileSync(join(dir, 'policy.md'), 'One refund per occurrence.');
  writeFileSync(join(folder, 'theory.json'), JSON.stringify({ format: 4, title: 'Refunds',
    models: [{ id: 'ledger', file: 'designs/fees.spock', meaning: 'A complaint opens one entry.' }] }));
  writeFileSync(join(folder, 'designs/fees.spock'), '// Ledger entries');
  writeFileSync(join(folder, 'vocabulary.json'), JSON.stringify({
    subjects: [{ id: 'assumption:duplicate', meaning: 'Each complaint names a charge.', watch: ['policy.md'] }],
  }));
  const url = pathToFileURL(await exportReading({ project: dir, destination: join(root, 'definitions') })).href;
  await page.goto(url + '#view=files');
  await page.getByRole('link', { name: 'policy.md' }).click();
  await expect(page.locator('main')).toContainText('No experiments are linked');
  await page.getByRole('link', { name: 'assumption:duplicate' }).click();
  await expect(page.locator('main')).toContainText('Each complaint names a charge.');
  await expect(page.locator('.fileSource')).toHaveCount(0);
  await page.getByRole('link', { name: 'Browse the theory’s models' }).click();
  await expect(page.locator('.fileSource')).toContainText('Ledger entries');
  await page.goto(url + '#view=files');
  await page.getByRole('link', { name: 'refunds/designs/fees.spock' }).click();
  await page.getByRole('link', { name: 'ledger' }).click();
  await expect(page.locator('main')).toContainText('Ledger entries');
});

test('view mistakes explain the missing route and keep the theories available offline', async ({ page }) => {
  const dir = join(root, 'typo');
  cpSync(project, dir, { recursive: true });
  const file = join(dir, 'forma/view.json');
  const views = { Teams: { groups: { Delivery: ['forma/delivery', 'worker/forma/deliver'] } } };
  writeFileSync(file, JSON.stringify({ format: 1, views }));
  const read = async (name: string) => page.goto(pathToFileURL(await exportReading({
    project: dir, destination: join(root, name),
  })).href);
  await read('missing-label');
  const warning = page.getByRole('complementary', { name: 'View warnings' });
  await expect(warning).toContainText('Teams/Delivery');
  await expect(warning).toContainText('worker/forma/deliver');
  await expect(page.locator('.projectEntry')).toHaveCount(2);
  writeFileSync(file, '{');
  await read('invalid-view');
  await expect(warning).toContainText('Showing the default views');
  await expect(page.locator('.projectEntry')).toHaveCount(2);
  await page.locator('.projectEntry .indexTitle a').first().click();
  await expect(sections(page)).toBeVisible();
});

test('overlapping routes count their members independently and show one entry per theory', async ({ page }) => {
  await page.goto(reminders + '#view=project');
  await page.getByRole('button', { name: 'Models', exact: true }).click();
  const branches = page.getByRole('group', { name: 'Branches' });
  await expect(branches).toContainText('Specifications1');
  await expect(branches).toContainText('Design models1');
  await expect(branches).toContainText('Implementation models2');
  await expect(page.locator('.groupTitle')).toHaveText('Models2');
  await expect(page.locator('.projectEntry')).toHaveCount(2);
  await branches.getByRole('button', { name: /^Design models 1/ }).click();
  await expect(page.locator('.projectEntry')).toHaveCount(1);
  await expect(page.locator('.projectEntry')).toContainText('A durable receipt');
});

test('named branches scope all five directories and offer siblings at the bottom', async ({ page }) => {
  await page.goto(reminders + '#view=project');
  const choose = (name: RegExp) => page.locator('.branchPath').getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Domains', exact: true }).click();
  await choose(/^Delivery 2/);
  await choose(/^Progress 1/);
  const nav = page.getByRole('navigation', { name: 'Project', exact: true });
  const branch = /under=Domains%2FDelivery%2FProgress/;
  await expect(page).toHaveURL(branch);
  await expect(page.locator('.projectEntry')).toHaveCount(1);
  for (const name of ['Checks', 'Review', 'Subjects', 'Files']) {
    await nav.getByText(name).click();
    await expect(page).toHaveURL(branch);
    await expect(page.locator('.branchPath')).toContainText('Progress');
    if (name === 'Checks') await expect(page.locator('.term')).toHaveCount(1);
    if (name === 'Subjects') {
      await expect(page.locator('main')).toContainText('assumption:receipt');
      await expect(page.locator('main')).not.toContainText('assumption:observer');
    }
  }
  await page.reload();
  await selectFileGroup(page, 'Models · 5');
  await expect(page.locator('.files tbody tr')).toHaveCount(5);
  await choose(/^Retries 2/);
  await expect(page).toHaveURL(/under=Domains%2FDelivery%2FRetries/);
  await expect(page).not.toHaveURL(/group=/);
  await page.goBack();
  await expect(page).toHaveURL(branch);
  await expect(fileGroups(page)).toContainText('Models · 5');
  await page.getByRole('button', { name: 'Components', exact: true }).click();
  await expect(page.locator('.branchPath')).toContainText('Receipt prototype');
  await expect(page.locator('.branchPath')).not.toContainText('Progress');
});

test('large lists keep a bounded page and restore it after inspecting a file', async ({ page }) => {
  await page.goto(reminders + '#view=files');
  const rows = page.locator('.files tbody tr');
  const pager = page.locator('.pager').first();
  await expect(rows).toHaveCount(12);
  await expect(pager).toContainText('1–12 of 78');
  await pager.getByRole('link', { name: 'Next' }).click();
  await expect(pager).toContainText('13–24 of 78');
  const first = rows.first().getByRole('link');
  const text = await first.innerText();
  await first.click();
  await expect(page.locator('.preface code')).toBeVisible();
  await page.goBack();
  await expect(first).toBeFocused();
  await expect(first).toHaveText(text);
  await page.reload();
  await expect(pager).toContainText('13–24 of 78');
  await pager.getByRole('link', { name: 'Previous' }).click();
  await expect(pager).toContainText('1–12 of 78');
});

test('header search reaches another branch and the original project file on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 342, height: 740 });
  await page.goto(reminders + '#view=files&under=Domains%2FDelivery%2FProgress');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const box = dialog.getByRole('searchbox');
  await box.fill('durable receipt');
  await expect(dialog.locator('.hits h3').first()).toContainText('Theories');
  const clear = dialog.getByRole('button', { name: 'Clear search' });
  expect(await clear.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await box.fill('observation');
  await expect(dialog.getByRole('link', { name: 'Domains/Observation', exact: true })).toBeVisible();
  await box.fill('scheduler.js');
  await expect(dialog.locator('.searchHit p').filter({ hasText: 'Via src/scheduler/scheduler.js' }).first()).toBeVisible();
  await dialog.getByRole('link', { name: 'src/scheduler/scheduler.js', exact: true }).click();
  await expect(page.locator('.preface code')).toHaveText('src/scheduler/scheduler.js');
  await page.goBack();
  await expect(page).toHaveURL(/under=Domains%2FDelivery%2FProgress/);
  await expect(page.locator('main').getByRole('searchbox')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(342);
});

test('a direct theory address leads back to all the groups that contain it', async ({ page }) => {
  await page.goto(reminders + '#theory=forma%2Foccurrences');
  await page.getByRole('button', { name: 'Theory paths' }).click();
  const paths = page.getByRole('navigation', { name: 'Theory paths' });
  await expect(paths.getByRole('heading', { level: 2 })).toHaveText(['System', 'Related theories']);
  await expect(paths.getByText('Components / Receipt prototype')).toBeVisible();
  await expect(paths.getByText('Domains / Delivery / Progress')).toBeVisible();
  await paths.getByText('Domains / Delivery / Retries').click();
  await expect(page.locator('.projectEntry')).toHaveCount(2);
  await page.goBack();
  await expect(paths.getByText('Domains / Delivery / Retries')).toBeFocused();
});

test('a large project starts with branches and opens a single theory without guessing a name', async ({ page }) => {
  const big = join(root, 'many');
  mkdirSync(big);
  const names = Array.from({ length: 19 }, (_, i) => 'job-' + i);
  for (const name of names) cpSync(join(project, 'worker/forma/delivery'), join(big, 'forma', name), { recursive: true });
  writeFileSync(join(big, 'forma/view.json'), JSON.stringify({ format: 1, views: {
    Services: { groups: { Delivery: { Receipt: names.slice(0, 5), Restart: names.slice(5, 14) }, Scheduler: names.slice(14) } },
    Areas: { by: ['area'] },
    Teams: { groups: Object.fromEntries(names.map((name, i) => ['Team ' + (i + 1), [name]])) },
  } }));
  await page.goto(pathToFileURL(await exportReading({ project: big, destination: join(root, 'large') })).href);
  await expect(page.locator('.summaryRow')).toHaveCount(12);
  await expect(page.getByRole('button', { name: /Filter by theory/ })).toHaveCount(0);
  await page.locator('.summaryRow').first().getByRole('link', { name: 'Filter by job-0', exact: true }).click();
  await expect(page.locator('.summaryRow')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear theory filter job-0' }).click();
  await expect(page.locator('.summaryRow')).toHaveCount(12);

  await page.setViewportSize({ width: 351, height: 792 });
  await page.getByRole('button', { name: 'Teams', exact: true }).click();
  const branches = page.getByRole('group', { name: 'Branches', exact: true });
  await expect(branches.getByRole('button', { name: 'Team 1 1', exact: true })).toBeVisible();
  await branches.getByRole('button', { name: /15 more branches/ }).click();
  await page.getByRole('option', { name: 'Team 19 · 1', exact: true }).click();
  await expect(branches.getByRole('button', { name: 'Team 19 1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.summaryRow')).toHaveCount(1);
  await expect(page.locator('.summaryRow')).toContainText('job-18');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(351);
  await branches.getByRole('button', { name: /15 more branches/ }).click();
  await expect(page.getByRole('option', { name: 'Team 4 · 1', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Services', exact: true }).click();
  await page.locator('.branchPath').getByRole('button', { name: /Delivery/ }).click();
  await page.locator('.branchPath').getByRole('button', { name: /Restart/ }).click();
  await expect(page.locator('.summaryRow')).toHaveCount(9);
  await page.locator('.summaryRow').first().getByRole('link', { name: 'Filter by job-5', exact: true }).click();
  await expect(page.locator('.summaryRow')).toHaveCount(1);
  await page.getByRole('navigation', { name: 'Project', exact: true }).getByText('Subjects').click();
  await expect(page).toHaveURL(/scope=forma%2Fjob-5.*under=Services%2FDelivery%2FRestart/);
  await expect(page.locator('.terms').first()).toBeVisible();
});
