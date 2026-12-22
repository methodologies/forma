import { serve, exportReading } from '../server/harness.ts';
import { test, expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

let root: string, reminders: string;
function copy(name: string) {
  const folder = join(root, name);
  cpSync(new URL('../../../../examples/reminders/', import.meta.url), folder, { recursive: true });
  return folder;
}
function write(folder: string, file: string, document: object) {
  mkdirSync(join(folder, 'forma'), { recursive: true });
  writeFileSync(join(folder, 'forma', file + '.json'), JSON.stringify({ format: 1, ...document }));
}
async function exported(project: string) {
  return pathToFileURL(await exportReading({ project, destination: project + '-page' })).href;
}
const project = (page: Page) => page.getByRole('navigation', { name: 'Project', exact: true });
const related = (page: Page) => page.getByRole('navigation', { name: 'Browse the system' });
const checkWidth = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

test.beforeAll(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'forma-system-')));
  reminders = await exported(copy('reminders'));
});
test.afterAll(() => { if (root) rmSync(root, { recursive: true, force: true }); });

test('the system opens on the software and Back preserves the unqualified first visit', async ({ page }) => {
  await page.goto(reminders);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Reminders');
  await expect(page.getByRole('list', { name: 'Inside Reminders app' }).getByRole('link'))
    .toHaveText(['Notifier', 'Persistent queue', 'Scheduler']);
  await expect(page.getByRole('list', { name: 'Inside Receipt prototype' }).getByRole('link'))
    .toHaveText(['Delivery worker', 'Receipt provider']);
  await expect(page.locator('main')).not.toContainText(/run |findings|experiments|forma\//i);
  await expect(page.locator('main').getByRole('searchbox')).toHaveCount(0);
  await project(page).getByText('Theories').click();
  await expect(page.locator('.projectEntry')).toHaveCount(2);
  await page.goBack();
  await expect(page).toHaveURL(reminders);
  await expect(related(page)).toBeVisible();
  await page.goForward();
  await expect(page.locator('.projectEntry')).toHaveCount(2);
});

test('a finding names the declaration, the recorded program and the exact saved evidence', async ({ page }) => {
  await page.goto(reminders);
  const notifier = page.getByRole('link', { name: 'Notifier', exact: true });
  await notifier.press('Enter');
  await expect(page).toHaveURL(/view=system&part=notifier/);
  await expect(page.locator('.related .margin').first()).toContainText('source of the recording');
  const claim = page.getByRole('link', { name: /The notifier cannot distinguish/ });
  await claim.press('Enter');
  await expect(page.locator('.localLinks')).not.toContainText('Findings');
  await expect(page.locator('.localLinks [aria-current]')).toHaveText('Map');
  await expect(page.locator('.finding .reopen')).toContainText('another observable distinction');
  await expect(page.locator('.finding')).toContainText('No review pending');
  const citation = page.getByRole('button', { name: /after-stop · run same-requests/ });
  await expect(citation).toContainText('Saved recording · Notifier');
  await citation.press('Enter');
  const evidence = page.getByRole('region', { name: 'Cited answer' });
  await expect(evidence).toBeFocused();
  await expect(evidence).toContainText('without running the software');
  await expect(evidence.getByRole('button', { name: /Run same-requests/ })).toContainText('same execution inputs');
  await evidence.getByRole('slider').press('End');
  await expect(evidence.locator('.inferred')).toContainText('Unobserved fields at this step');
  await expect(evidence.locator('.inferred')).toContainText('occurrence');
  await expect(evidence.getByRole('table', { name: 'Recorded · line 2' })).not.toContainText('occurrence');
  await evidence.getByRole('button', { name: 'Reworded since this run' }).click();
  await expect(evidence).toContainText('Meaning as run');
  await expect(evidence).toContainText('known only to this model');
  await expect(evidence).toContainText('The model adds an occurrence number the notifier never receives');
  const where = page.url();
  await page.reload();
  await expect(page).toHaveURL(where);
  await expect(evidence.locator('.stepCount')).toHaveText('2 / 2');
  await page.keyboard.press('Escape');
  await expect(citation).toBeFocused();
  await page.goBack();
  await expect(claim).toBeFocused();
  await page.goBack();
  await expect(notifier).toBeFocused();
});

test('a focused map shows just the selected material and a model identifies its alternative target', async ({ page }) => {
  await page.goto(reminders + '#theory=forma%2Fattempts');
  await expect(page.locator('main')).toContainText('Expected to fail · duplicate · counterexample as expected');
  await expect(page.locator('main')).toContainText('Expected to fail · diverges as expected');
  await expect(page.locator('main')).not.toContainText('duplicate · duplicate');
  await expect(page.locator('main')).toContainText('Model requests · target requests');
  await page.getByRole('button', { name: /^Findings 2/ }).click();
  await expect(page.locator('.bookends')).toContainText('The notifier cannot distinguish');
  await expect(page.locator('.bookends')).not.toContainText('Intent Checks');
  await page.getByRole('button', { name: /^Intent Checks 2/ }).click();
  await expect(page.locator('.bookends')).toContainText('A snoozed reminder');
  await expect(page.locator('.bookends')).not.toContainText('Findings');
  await page.getByRole('button', { name: /^Models and analysis/ }).click();
  await page.getByRole('link', { name: 'implementations/queue.spock', exact: true }).click();
  const model = page.locator('.fileSource');
  await expect(model).toContainText('Model · Existing behaviour');
  await expect(model).toContainText('Target just_once · Alternative');
  await model.getByRole('link', { name: 'The scheduler requests a notification' }).click();
  await expect(page.locator('.partHead .direction a')).toHaveText(['Scheduler', 'Notifier']);
  await page.goBack();
  await expect(model).toContainText('Target just_once · Alternative');
});

test('directed interactions and source locations remain distinct from execution', async ({ page }) => {
  await page.goto(reminders + '#view=system&part=scheduler');
  await related(page).getByText('Interactions').click();
  const request = page.locator('.exchange').filter({ hasText: 'requests a notification' });
  await expect(request.locator('.direction a')).toHaveText(['Scheduler', 'Notifier']);
  await request.getByRole('heading').getByRole('link').click();
  await expect(page).toHaveURL(/view=system&part=send/);
  await expect(page.locator('.partHead .direction a')).toHaveText(['Scheduler', 'Notifier']);
  await expect(page.locator('.related')).toHaveCount(1);
  await expect(page.locator('.related')).toContainText('Retries and snoozes');
  await page.locator('.partHead').getByRole('link', { name: 'Scheduler', exact: true }).click();
  await related(page).getByText('Files and Intent').click();
  await expect(page.locator('main')).toContainText('Intent records');
  await page.getByRole('link', { name: 'src/scheduler/scheduler.js', exact: true }).click();
  await expect(page.locator('.preface')).toContainText('src/scheduler/scheduler.js');
  await page.goBack();
  await expect(related(page).getByText('Files and Intent')).toHaveAttribute('aria-current', 'page');
});

test('equal replies can settle two different predictions, even after selecting another seed', async ({ page }) => {
  const pair = reminders + '#theory=forma%2Fattempts&view=compare&experiment=driver&right=one-call';
  await page.goto(pair);
  const comparison = page.getByRole('region', { name: 'History comparison' });
  await expect(page.getByRole('region', { name: 'Left', exact: true })).toContainText('target measured');
  await expect(page.getByRole('region', { name: 'Right', exact: true })).toContainText('target just_once');
  await expect(comparison).toContainText('Both histories have the same requests');
  await expect(comparison).toContainText('No differing step');
  await expect(comparison).toContainText('The experiments reached different results');
  await expect(page.locator('.compareAnswer').last()).toContainText('Expected to fail · Alternative · Model queue · target just_once');
  await expect(page.locator('.compareAnswer').last()).toContainText('diverges as expected');
  await page.getByRole('slider').press('End');
  await expect(comparison.getByRole('row', { name: 'calls 2 2' })).toBeVisible();
  await page.setViewportSize({ width: 344, height: 790 });
  await checkWidth(page);
  // Seed 2 repeats the actions and replies but changes the reset request.
  await page.goto(pair + '&path=3&rightPath=1');
  await expect(comparison).toContainText('Driver episode 3 · seed 2');
  await expect(comparison).toContainText('Driver episode 1 · seed 0');
  await expect(comparison).toContainText('requests differ at step 1');
  await expect(comparison).toContainText('Left history 1 starts with every request');
  await expect(comparison).toContainText('No differing step');
  await expect(page).toHaveURL(/path=3&.*rightPath=1(?:&|$)/);
  await checkWidth(page);
  await page.goto(reminders + '#theory=forma%2Fattempts&view=experiments&experiment=one-call&path=2');
  await expect(page.locator('.history')).toContainText('reduction attempt');
  await expect(page.locator('.experiment')).toContainText('original failure in episode 1');
  await expect(page.locator('.experiment')).toContainText('The selected episode has a separate history.');
});

test('the return from a repeated interruption stays distinct from the last displayed step', async ({ page }) => {
  const pair = reminders + '#theory=forma%2Foccurrences&view=compare&experiment=interrupted&right=';
  const comparison = page.getByRole('region', { name: 'History comparison' });
  await page.goto(pair + 'expired');
  await expect(comparison).toContainText('The loops differ. Left · Loop to step 2 via Service::send. Right · No loop.');
  await page.goto(pair + 'interrupted');
  await expect(comparison).toContainText('Loop to step 2 via Service::send on both sides.');
  await expect(comparison).toContainText('No differing step');
  await expect(comparison).not.toContainText('different results');
});

test('the drive and the model it contradicts keep distinct names through a filter change', async ({ page }) => {
  await page.goto(reminders + '#theory=forma%2Fattempts&view=experiments&experiment=one-call&run=retry-after-stop&path=1&step=2');
  await expect(page.locator('.experiment .eyeline').first()).toContainText('Expected to fail · Alternative · one-call');
  await expect(page.locator('.answer')).toContainText('Drive test · Scheduler · Alternative');
  await expect(page.locator('.answer')).toContainText('diverges');
  await page.getByRole('button', { name: /^Conformance/ }).click();
  await expect(page).toHaveURL(/run=retry-after-stop&path=1&step=2/);
  await expect(page.locator('.stepCount')).toHaveText('2 / 3');
  await page.goto(reminders + '#view=system&part=worker');
  await expect(page.locator('.related')).toHaveCount(1);
  await expect(page.locator('.related')).toContainText('A separate prototype');
  await expect(page.locator('.related')).not.toContainText('Retries and snoozes at the notifier');
});

test('changed system names reopen findings but leave the saved interpretation readable', async ({ page }) => {
  const folder = copy('changed');
  const path = join(folder, 'forma/system.json');
  writeFileSync(path, readFileSync(path, 'utf8').replace('"Notifier"', '"Notification service"'));
  await page.goto(await exported(folder) + '#view=system&part=notifier');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Notification service');
  await expect(page.locator('.related .margin').first()).toContainText('Notification service');
  await expect(page.locator('.related .writing').first()).toContainText('reopen');
  await page.getByRole('link', { name: /The notifier cannot distinguish/ }).click();
  await expect(page.locator('.finding')).toContainText('Previously confirmed');
  await expect(page.locator('.finding')).not.toContainText('No review pending');
  const pin = page.getByRole('button', { name: /after-stop · run same-requests/ });
  await expect(pin).toContainText('Saved recording · Notifier');
  await pin.click();
  const evidence = page.getByRole('region', { name: 'Cited answer' });
  await expect(evidence).toContainText('Current experiment · review');
  await expect(evidence.locator('.basisLabel')).toContainText('Notifier');
  await expect(evidence.locator('.basisLabel')).not.toContainText('Notification service');
});

test('a declaration without theories stays reachable, including in a large project with a separate child', async ({ page }) => {
  const folder = join(root, 'warehouse');
  const child = join(folder, 'customer');
  write(folder, 'view', { title: 'Warehouse' });
  write(folder, 'system', { participants: [
    { id: 'root', kind: 'component', name: 'Warehouse' },
    ...Array.from({ length: 15 }, (_, i) => ({ id: 'unit-' + (99 - i), kind: 'component', within: 'root',
      name: 'Unit ' + String(i + 1).padStart(2, '0') })),
    { id: 'deep', kind: 'component', within: 'unit-99', name: 'Conveyor' },
    { id: 'pilot', kind: 'actor', name: 'Pilot' },
    { id: 'provider', kind: 'external', name: 'Billing' },
  ], interactions: [{ id: 'operate', from: 'pilot', to: 'deep', title: 'The pilot starts the conveyor' }] });
  write(child, 'view', { title: 'Customer' });
  write(child, 'system', { participants: [{ id: 'pilot', kind: 'actor', name: 'Guest' }] });
  await page.goto(await exported(folder));
  await expect(page.getByRole('link', { name: 'Warehouse', exact: true })).toHaveCount(1);
  await expect(page.locator('.participants > li')).toHaveCount(12);
  await page.getByRole('link', { name: 'Next', exact: true }).first().click();
  await expect(page.locator('.participants > li')).toHaveCount(3);
  await page.goBack();
  await page.getByText('Conveyor', { exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'System path' })).toContainText('Unit 01');
  await expect(page.locator('main')).toContainText('No theory refers to this part');
  await related(page).getByText('Interactions').click();
  await page.locator('.direction').getByText('Pilot').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pilot');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('searchbox').fill('Guest');
  await expect(page.getByRole('dialog')).toContainText('No matching entries');
  await page.goto(await exported(child));
  await expect(page.locator('main')).toContainText('Guest');
  await expect(page.locator('main')).not.toContainText('Warehouse');
});

test('shared participant and interaction names disambiguate the addresses in search and in place', async ({ page }) => {
  const folder = join(root, 'parallel');
  write(folder, 'view', { title: 'Dispatch' });
  write(folder, 'system', {
    participants: [{ id: 'sender', kind: 'actor', name: 'Sender' },
      ...['west', 'east'].map((id) => ({ id, kind: 'component', name: 'Receiver' }))],
    interactions: ['west', 'east'].map((to) => ({ id: 'send-' + to, from: 'sender', to, title: 'A parcel arrives' })),
  });
  await page.goto(await exported(folder));
  await expect(page.locator('.participants a')).toHaveText(['Receiver · east', 'Receiver · west']);
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('searchbox').fill('parcel');
  await page.getByRole('dialog').getByRole('link', { name: 'A parcel arrives · send-west' }).click();
  await expect(page.locator('h1')).toHaveText('A parcel arrives · send-west');
  await expect(page.locator('.direction a')).toHaveText(['Sender', 'Receiver · west']);
});

test('System lists follow the files and an open participant holds its generation', async ({ page }) => {
  const folder = join(root, 'editing');
  write(folder, 'view', { title: 'Parcel delivery' });
  const sender = { id: 'sender', kind: 'actor', name: 'Sender' };
  const courier = { id: 'courier', kind: 'actor', name: 'Courier' };
  write(folder, 'system', { participants: [sender] });
  const instance = await serve({ project: folder, everyMs: 200 });
  try {
    await instance.ready;
    await page.goto(instance.url);
    await expect(page.getByText('Sender', { exact: true })).toBeVisible();
    write(folder, 'system', { participants: [sender, courier] });
    await page.getByRole('link', { name: 'Courier', exact: true }).click({ timeout: 11000 });
    write(folder, 'system', { participants: [sender] });
    const refresh = page.getByRole('button', { name: 'Load new reading' });
    await expect(refresh).toBeVisible({ timeout: 11000 });
    await expect(page.locator('h1')).toHaveText('Courier');
    await refresh.click();
    await expect(page.locator('main')).toContainText('System entry unavailable');
    await expect(page).toHaveURL(/part=courier/);
    await page.locator('main').getByText('Return to the system').click();
    await expect(page.locator('main')).not.toContainText('Courier');
  } finally { await instance.close(); }
});

test('a deep classification keeps each level on its own line and Search reaches the entire system', async ({ page }) => {
  const folder = copy('deep');
  write(folder, 'view', { title: 'Reminders', views: { Decisions: { groups: {
    Delivery: { Processing: { Receipts: { Retries: ['occurrences'], Accounting: ['occurrences'] } } },
    Scheduler: ['attempts'],
  } } } });
  await page.goto(await exported(folder) + '#view=files&under=Decisions/Delivery/Processing/Receipts/Retries');
  const levels = page.locator('.branchLevel');
  await expect(levels).toHaveCount(4);
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const rows = await levels.evaluateAll((items) => items.map((el) => el.getBoundingClientRect().toJSON()));
    for (let i = 1; i < rows.length; i++) expect(rows[i].top).toBeGreaterThanOrEqual(rows[i - 1].bottom);
    await checkWidth(page);
  }
  await levels.last().getByRole('button', { name: /Accounting/ }).click();
  await expect(page).toHaveURL(/Receipts%2FAccounting/);
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('searchbox').fill('Notifier');
  await page.getByRole('dialog').getByRole('link', { name: 'Notifier', exact: true }).click();
  await expect(page).toHaveURL(/view=system&part=notifier/);
  await page.goBack();
  await expect(page).toHaveURL(/Receipts%2FAccounting/);
});

test('the system and a recorded step remain accessible on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 790 });
  for (const where of ['', '#view=system&part=notifier',
    '#theory=forma%2Fattempts&view=compare&experiment=driver&right=one-call',
    '#theory=forma%2Fattempts&view=compare&experiment=after-stop&right=after-snooze',
    '#theory=forma%2Fattempts&view=findings&part=notifier&finding=same-requests&experiment=after-stop&run=same-requests&path=1&step=2&inset=same-requests']) {
    await page.goto(reminders + where);
    await expect(page.locator('h1')).toBeVisible();
    await checkWidth(page);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '') || v.id === 'heading-order')
      .map((v) => v.id)).toEqual([]);
  }
});
