import { serve, exportReading } from '../server/harness.ts';
import { test, expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

let root: string, local: string, reminders: string;
function write(path: string, body: object) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(body));
}
const behaviour = 'forma/components/desk/behaviours/admit.json';
const property = 'forma/components/desk/properties/room.json';
const assumption = 'forma/components/desk/assumptions/single-door.json';
const title = 'The reply at the door';
function desk(name: string) {
  const project = join(root, name);
  write(join(project, 'forma/view.json'), { format: 1, title: 'Front desk' });
  write(join(project, 'forma/system.json'), { format: 1, participants: [
    { kind: 'component', id: 'desk', name: 'Front desk' },
    { kind: 'component', id: 'reader', name: 'Card reader', within: 'desk' },
  ], interactions: [{ id: 'report', from: 'reader', to: 'desk', title: 'The reader reports a card' }] });
  write(join(project, 'forma/components/desk/component.json'), { responsibility: 'Admit guests.' });
  write(join(project, 'forma/components/desk/vocabulary.json'), { subjects: [
    { id: 'state:open', title: 'Ready', meaning: 'The desk can read a card.' },
    { id: 'state:full', title: 'Closed', meaning: 'The room is full.' },
    { id: 'state:late', title: 'Closed', meaning: 'The venue has closed.' },
    { id: 'action:read', title: 'Check a card', meaning: 'The reader checks a card.' },
    { id: 'action:close', title: 'End the evening', meaning: 'Close the venue.' },
  ] });
  write(join(project, behaviour), { title, description: 'The desk admits a guest with a valid card if there is room.',
    participants: ['reader'], transitions: [
      { from: 'state:open', action: 'action:read', when: 'Places remain.', to: 'state:open' },
      { from: 'state:open', action: 'action:read', when: 'The last place is taken.', to: 'state:full' },
      { from: 'state:open', action: 'action:close', to: 'state:late' },
      { from: 'state:full', action: 'action:close', to: 'state:late' },
    ] });
  write(join(project, property), { title: 'A seat for each guest', behaviours: ['admit'], assumes: ['single-door'],
    statement: 'Every guest admitted has a seat.' });
  write(join(project, assumption), { title: 'One way in', statement: 'Guests enter only past the desk.',
    failsWhen: 'Someone opens the side door during an event.', participants: ['reader'], interactions: ['report'] });
  return project;
}
async function exported(project: string) {
  return pathToFileURL(await exportReading({ project, destination: project + '-page' })).href;
}
const follow = (page: Page, name: string) => page.locator('main').getByRole('link', { name, exact: true }).first().press('Enter');
const expand = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).press('Enter');
async function accessible(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '') || v.id === 'heading-order')
    .map((v) => [v.id, v.nodes.map((n) => n.html)])).toEqual([]);
}
test.beforeAll(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'forma-account-')));
  local = await exported(desk('local'));
  reminders = await exported(copyReminders('original'));
});
test.afterAll(() => { if (root) rmSync(root, { recursive: true, force: true }); });

test('the enclosing component has a readable account before any theory or Intent collection', async ({ page }) => {
  const main = page.locator('main');
  await page.goto(local);
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Front desk');
  await expect(main).toContainText('Card reader');
  await expect(page.locator('body')).not.toContainText(/finding|theor(y|ies)|hypothesis|intent|experiment/i);
  await follow(page, 'Behaviours');
  await expect(main).toContainText('Admit guests.');
  await expect(main).not.toContainText(/Every guest|The last place/);
  await follow(page, title);
  await expect(page).toHaveTitle(/The reply at the door/);
  await expect(main).toContainText('A seat for each guest');
  await expect(main).toContainText('Hypothesis · no finding yet');
  await expect(main).not.toContainText(/Every guest|Closed|Intent/);
  await expand(page, 'Participants');
  await expect(main).toContainText('Card reader');
  await accessible(page);
  await follow(page, 'A seat for each guest');
  await expect(main).toContainText('Every guest admitted has a seat.');
  await expect(main).toContainText('No investigation is linked');
  await expect(main).not.toContainText(/Supported|Verified|Intent/);
  // The statement never appears without what it rests on.
  await expect(main.locator('.assumes')).toContainText('Guests enter only past the desk.');
  await expect(main.locator('.assumes')).toContainText('Fails when Someone opens the side door');
  await accessible(page);
  await follow(page, 'One way in');
  // The desk takes this for granted, so the reader alone can keep it.
  await expect(main.locator('.margin').first()).toContainText('Kept byCard readerInteractionsThe reader reports a cardAssumed by');
  await expect(main).toContainText('No experiment here examines this assumption.');
  await accessible(page);
  await page.goBack();
  await expect(main.getByRole('link', { name: 'One way in' })).toBeFocused();
  await page.goBack();
  await expect(main).toContainText('Card reader');
  await expect(main.getByRole('link', { name: 'A seat for each guest' })).toBeFocused();
  await page.goto(local);
  await follow(page, 'Assumptions');
  await expect(main).toContainText('Someone opens the side door');
  await page.goto(local);
  await follow(page, 'Properties');
  await expect(main).toContainText('A seat for each guest');
  await expand(page, 'Search');
  await page.getByRole('searchbox').fill('admitted');
  await page.getByRole('dialog').getByRole('link', { name: /A seat/ }).click();
  await expect(main.locator('h1')).toHaveText('A seat for each guest');
  // Nobody has started to examine it. The review says so, although it has
  // no other work to list.
  await page.goto(local + '#view=review');
  await expect(main).toContainText('No outstanding review');
  await expect(main.locator('.accountList li')).toHaveText(['Front desk · A seat for each guest',
    'Front desk · One way inFails when Someone opens the side door during an event.']);
});

test('a phone reader follows one behaviour, several outcomes, a loop, a join and an absent state', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 740 });
  await page.goto(local);
  await follow(page, 'Front desk');
  await follow(page, title);
  await expand(page, 'Vocabulary');
  await accessible(page);
  await follow(page, 'States and transitions');
  const chart = page.locator('.statechart');
  await expect(chart.locator('h2')).toBeFocused();
  await expect(chart.getByRole('heading', { name: 'Check a card' })).toHaveCount(1);
  await expect(chart).toContainText('Remains in Ready');
  await expect(chart).toContainText('No model runs');
  await expect(chart).not.toContainText('The venue has closed.');
  await accessible(page);
  await follow(page, 'Closed · state:full');
  await expect(chart).toContainText('The room is full.');
  await follow(page, 'Closed · state:late');
  await expect(page).toHaveURL(/state=state%3Alate/);
  await page.reload();
  await expect(chart).toContainText('no further step');
  await expect(chart.locator('.margin a')).toHaveText(['Ready', 'Closed · state:full']);
  await accessible(page);
  await page.goBack();
  await expect(chart.locator('h2')).toHaveText('Closed · state:full');
  await page.goto(page.url().replace('state%3Afull', 'state%3Aunknown'));
  await expect(page.locator('main')).toContainText('State unavailable');
  await follow(page, 'Return to the behaviour');
  await expect(page.locator('.chartFrom')).toHaveCount(0);
});

test('a live property holds its reading until refresh and a deletion never substitutes another property', async ({ page }) => {
  const folder = desk('edit');
  const instance = await serve({ project: folder, everyMs: 200 });
  try {
    await instance.ready;
    await page.goto(instance.url);
    await follow(page, 'Properties');
    await follow(page, 'A seat for each guest');
    const refresh = page.getByRole('button', { name: 'Load new reading' });
    write(join(folder, property), { title: 'Enough places', statement: 'All guests can enter.', behaviours: ['admit'] });
    await expect(refresh).toBeVisible({ timeout: 11000 });
    await expect(page.locator('h1')).toHaveText('A seat for each guest');
    await refresh.click();
    await expect(page.locator('h1')).toHaveText('Enough places');
    rmSync(join(folder, property));
    await refresh.click({ timeout: 11000 });
    await expect(page.locator('main')).toContainText('Property unavailable');
    await expect(page).toHaveURL(/property=room/);
    await follow(page, 'Return to the component');
    await expect(page.locator('main')).not.toContainText('Properties');
    await follow(page, title);
    await expect(page.locator('main')).not.toContainText(/Properties|findings|theories/i);
    // An address can hold one entry of one kind.
    await page.goto(page.url() + '&assumption=single-door');
    await expect(page.locator('main')).toContainText('Component account unavailable');
  } finally { await instance.close(); }
});

function copyReminders(name: string) {
  const folder = join(root, name);
  cpSync(new URL('../../../../examples/reminders/', import.meta.url), folder, {
    recursive: true, filter: (path) => !path.endsWith('/.index'),
  });
  return folder;
}

test('a disputed property leads to the relevant finding, invariant and experiment, with a way back', async ({ page }) => {
  await page.goto(reminders);
  const main = page.locator('main');
  await follow(page, 'Scheduler');
  await expect(main).not.toContainText(/hypothesis|Spock|counterexample|occurrences\/|retry-after-stop/);
  await follow(page, 'A retry after a stop');
  await expect(main).toContainText('The notifier cannot distinguish');
  await expect(main).not.toContainText('Challenges this property');
  await expect(main).toContainText('Hypothesis · challenged by 1 finding');
  // The owner takes part in what it does.
  await expand(page, 'Participants');
  await expect(main.getByRole('group', { name: 'Participants' })).toContainText('SchedulerPersistent queueNotifier');
  await follow(page, 'One request per occurrence');
  const result = main.locator('.position');
  await expect(result).toHaveCount(1);
  await expect(result).toContainText('Challenges this property');
  await expect(result).toContainText('Drive test · Scheduler');
  await expect(main).not.toContainText('Receipt prototype');
  // The words and the version that was checked share one page.
  const exact = main.locator('.exact');
  await expect(exact).toHaveCount(1);
  await expect(exact.locator('pre')).toContainText('self.due == 540 ==> self.calls <= 1');
  await expect(exact.locator('.margin')).toContainText('duplicate');
  await accessible(page);
  await result.getByRole('link').press('Enter');
  await expect(page).toHaveURL(/finding=retry-window/);
  await expect(main).toContainText('Challenges Scheduler · One request per occurrence');
  const citation = main.locator('[data-citation="retry-window#one-call"]');
  await expect(citation).toContainText('Expected to fail · After a stop');
  await expect(citation).toContainText('one-call · run retry-after-stop · diverges · as expected');
  await follow(page, 'Scheduler · One request per occurrence');
  await expand(page, 'In the model');
  await expect(main).toContainText('Queue::one_call_per_occurrence');
  await expect(main).toContainText('No operating system or person is observed.');
  await main.locator('.subjectTest').getByRole('link', { name: /^line / }).press('Enter');
  const source = page.locator('pre.source.numbered');
  await expect(source.locator('[data-destination]')).toContainText('fn one_call_per_occurrence(self) -> Bool');
  await expect(source.locator('[data-destination] i')).toHaveText('32');
  await expect(source.locator('span').nth(32)).toContainText('self.due == 540 ==> self.calls <= 1');
  await expect(main).toContainText('Stands for Scheduler · One request per occurrence');
  await page.goBack();
  await expect(main.getByRole('button', { name: 'In the model' })).toHaveAttribute('aria-expanded', 'true');
  await expand(page, 'Driven tests');
  await expect(main.locator('.subjectTest')).toHaveCount(2);
  await expect(main).not.toContainText('The queue model admits the scheduler');
  await main.getByRole('link', { name: /After a stop between sending/ }).press('Enter');
  await expect(page).toHaveURL(/experiment=one-call&run=retry-after-stop/);
  await expand(page, 'Component account');
  await expect(main).toContainText('Examines · Scheduler · One request per occurrence');
  await expect(main).toContainText('Assumes · Scheduler · The queue remembers what it saved');
  // The queue has promised this. No finding says whether it keeps the promise.
  await follow(page, 'Scheduler · The queue remembers what it saved');
  await expect(main.locator('.margin').first()).toContainText('Would follow fromPersistent queue · Saved entries survive a stopno finding yet');
  await page.goto(reminders + '#view=subjects&subject=property%3Aone-request');
  await expect(main).toContainText('A snooze moves the due time to 09:12 and ends this check.');
  await follow(page, 'Scheduler · One request per occurrence');
  await expect(main.locator('h1')).toHaveText('One request per occurrence');
});

test('the receipt prototype separates its own acceptance from the app, including the fault control', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(reminders);
  const main = page.locator('main');
  await follow(page, 'Receipt prototype');
  await expect(main).toContainText('The app scheduler still sends its original requests');
  await follow(page, 'A second submission after a lost reply');
  await follow(page, 'One acceptance per occurrence');
  await expect(main).toContainText('Supports this property');
  await expect(main).not.toContainText('Challenges this property');
  await expect(main.locator('.position .margin p')).toHaveText([
    'Refinement', 'Model check', 'Saved recording · Receipt prototype', 'Drive test · Receipt prototype',
  ]);
  await expand(page, 'Between models');
  await expect(main.locator('.subjectTest')).toHaveCount(2);
  await expand(page, 'Controls');
  await expect(main.locator('.subjectTest')).toHaveCount(4);
  await expect(main.locator('.subjectTest').nth(2)).toContainText('lost-key · counterexample as expected');
  await expect(main.locator('.subjectTest').last()).toContainText('volatile-key · counterexample as expected');
  await expect(main.locator('.exact h3')).toHaveText([/^Checked as · refinement · refines promise::delivery/,
    /^Checked for prototype\/one-worker, not for these words · refinement · refines receipt::provider/]);
  await expect(main.locator('.exact .margin')).toContainText(['lost-key', 'volatile-key']);
  await accessible(page);
});

test('a source and a Check both lead to the component, and changing the Check preserves both wordings', async ({ page }) => {
  const main = page.locator('main');
  await page.goto(reminders + '#view=files&file=src%2Fscheduler%2Fscheduler.js');
  await expand(page, 'Component accounts');
  await follow(page, 'Scheduler · A retry after a stop');
  await expect(page).toHaveURL(/part=scheduler&behaviour=retry/);
  await expect(main.locator('h1')).toHaveText('A retry after a stop');
  await follow(page, 'Behaviours');
  const second = 'A second request after a snooze';
  await follow(page, second);
  await expect(main).not.toContainText('Properties');
  await expand(page, 'Intent');
  await expect(main).toContainText('Contributes to');
  await follow(page, 'Evidence linked to this Check');
  await expect(main.locator('.checkTopics')).toContainText('Contributes to this Check');
  await follow(page, 'Scheduler · ' + second);
  await expect(main.locator('h1')).toHaveText(second);
  const address = new URL(page.url()).hash;
  const project = copyReminders('edit-intent');
  const file = join(project, 'intent/behavior/snoozed-reminder-comes-back-once.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace('notifies exactly', 'notifies promptly and exactly'));
  await page.setViewportSize({ width: 344, height: 730 });
  await page.goto(await exported(project) + address);
  await expand(page, 'Intent · Review needed');
  await expect(main).toContainText('Last reviewed');
  await expect(main).toContainText('notifies exactly');
  await expect(main).toContainText('Current wording');
  await expect(main).toContainText('notifies promptly and exactly');
  // The words have changed. Every record can still be read, so nothing is
  // missing here.
  await expect(main).not.toContainText('could not be read');
  await accessible(page);
  const absent = copyReminders('no-intent');
  rmSync(join(absent, 'intent'), { recursive: true });
  await page.goto(await exported(absent) + address);
  await expand(page, 'Intent · Review needed');
  await expect(main).toContainText('Unavailable');
  await expect(main).toContainText('notifies exactly');
  await expect(main).not.toContainText('Current wording');
  await expect(main).toContainText('Some records could not be read. Connections may be missing.');
  await expect(main).toContainText('The notifier cannot distinguish');
});

test('a participant reaches the owning component and sees what is expected of it', async ({ page }) => {
  await page.goto(local);
  await follow(page, 'Card reader');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Card reader');
  await expect(main).toContainText('Related behaviours');
  await expect(main).not.toContainText(/No theory|A seat for each guest/);
  await follow(page, 'Expected by others');
  await expect(main).toContainText('Front desk · One way in');
  await expect(main).toContainText('Someone opens the side door');
  await page.goBack();
  await follow(page, 'Front desk · The reply at the door');
  await expect(main).toContainText('A seat for each guest');
  await page.goBack();
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Card reader');
  await accessible(page);
});

test('review pages the entries that nobody examined, properties first', async ({ page }) => {
  const project = desk('unexamined');
  for (let i = 1; i <= 12; i++) {
    write(join(project, 'forma/components/desk/properties/rule-' + i + '.json'),
      { title: 'House rule ' + i, statement: 'Guests follow rule ' + i + '.', behaviours: ['admit'], assumes: ['reader/honest'] });
  }
  write(join(project, 'forma/components/reader/assumptions/honest.json'), { title: 'Guests are honest', statement: 'Guests show their own card.',
    failsWhen: 'A guest borrows a card.', properties: ['desk/rule-1'] });
  await page.goto(await exported(project) + '#view=review');
  const main = page.locator('main'), entries = main.locator('.accountList li');
  await expect(main.locator('.pager').first()).toContainText('1–12 of 15');
  await expect(entries).toHaveCount(12);
  await expect(main).not.toContainText('Taken for granted');
  await follow(page, 'Next');
  await expect(entries).toHaveText([/House rule/, /One way in/, /Guests are honest/]);
  await expect(main).toContainText('Taken for granted');
  await expect(main).toContainText('Each of these rests on the nextFront desk · House rule 1Card reader · Guests are honestFront desk · House rule 1');
});

test('both sides of a send lead to the scheduler’s behaviour', async ({ page }) => {
  for (const id of ['send', 'notifier']) {
    await page.goto(reminders + '#view=system&part=' + id);
    await follow(page, 'Related behaviours');
    await expect(page.locator('main')).toContainText('A second request after a snooze');
    await follow(page, 'Scheduler · A retry after a stop');
    await expect(page.locator('main')).toContainText('One request per occurrence');
    await follow(page, 'States and transitions');
    await expect(page.locator('main')).toContainText('Request a notification');
  }
});

test('a component’s own behaviours and shared ones use one paged list and preserve their owners', async ({ page }) => {
  const project = desk('mixed');
  for (let i = 1; i <= 11; i++) {
    write(join(project, 'forma/components/reader/behaviours/read-' + i + '.json'),
      { title: 'Reading card type ' + i, description: 'The reader reports the card number.' });
  }
  write(join(project, 'forma/components/desk/behaviours/warn.json'), {
    title: 'The warning after closing', description: 'The desk turns off the reader.', participants: ['reader'],
  });
  await page.setViewportSize({ width: 344, height: 740 });
  await page.goto(await exported(project) + '#view=system&part=reader');
  const main = page.locator('main');
  await expect(main.getByRole('link', { name: 'Behaviours', exact: true })).toHaveCount(1);
  await expect(main.getByRole('link', { name: 'Related behaviours' })).toHaveCount(0);
  await expect(main.getByRole('heading', { name: 'Related behaviours' })).toBeVisible();
  await expect(main.locator('.accountList li')).toHaveCount(12);
  await expect(main.locator('.accountList li').last()).toHaveText('Front desk · ' + title);
  await accessible(page);
  await follow(page, 'Next');
  await expect(main.locator('.accountList li')).toHaveText(['Front desk · The warning after closing']);
  await follow(page, 'Front desk · The warning after closing');
  await expect(page).toHaveURL(/part=desk&behaviour=warn/);
  await page.goBack();
  await expect(main.locator('.accountList li')).toHaveText(['Front desk · The warning after closing']);
  await follow(page, 'Previous');
  await follow(page, 'Front desk · The reply at the door');
  await expect(main).toContainText('A seat for each guest');
});
