// Optional Check context, with and without a live Intent project.
import { expect, test, type Page } from '@playwright/test';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { empty, graphWith, once, onTime, recovery, reminders } from '../intent.ts';
import { openSnapshot } from './snapshot-page.ts';

const index = (page: Page) => page.getByRole('navigation', { name: 'Intent Checks' });
const reading = (page: Page) => page.getByRole('navigation', { name: 'Reading' });

test('each side of a many-to-many link keeps the reason, relied-on records and the original claim', async ({ page }) => {
  const formal = structuredClone(reminders);
  const [a, b] = formal.examinations;
  const original = a!.links[0]!;
  a!.links.push({ ...original, check: onTime.id, claim: onTime.claim, because: 'The retry delays delivery.' });
  b!.links.push({
    ...original, claim: 'A reminder fires once.', status: 'review', revision: 1,
    because: 'The receipt records a send.', review: ['Check text changed.'],
  });
  const errors = await openSnapshot(page, snapshotOf(graphWith(formal)));
  const context = page.getByRole('region', { name: 'Linked Intent Checks' });
  await expect(context).toContainText('The retry delays delivery.');
  await context.getByRole('link', { name: once.id }).press('Enter');
  const check = page.getByRole('article', { name: once.claim });
  for (const fact of [
    once.id, once.record, once.hash, once.title, once.summary, 'intent/behavior/reminder.md:11', 'declared test',
    'effective test', 'test/reminder.ts "delivers once"', once.failsWhen, once.holdsWhen, once.evidence, once.limits,
    'assurance:storage', 'A reminder fires once.', 'Check text changed.', 'The receipt records a send.',
    'A retry can repeat the notification.', 'One reminder and one restart.', 'Two reminders and one worker.',
  ]) await expect(check).toContainText(fact);
  await expect(index(page).locator('[aria-current]')).toContainText('2 examinations');
  await check.getByRole('link', { name: 'storage / retry' }).click();
  await expect(page.getByRole('region', { name: /Can the service send twice/ })).toBeFocused();
  await expect(page.getByText('Link needs review')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Findings' })).not.toContainText('run due again');
  expect(errors).toEqual([]);
});

test('each Check has an address and remains readable when nothing links to it', async ({ page }) => {
  await openSnapshot(page, snapshotOf(graphWith(reminders)));
  await reading(page).getByRole('link', { name: 'Intent Checks' }).click();
  const find = index(page).getByRole('searchbox', { name: 'Find a Check' });
  await find.fill('unknown');
  await expect(index(page)).toContainText('No matching Check.');
  await find.fill('on-time');
  await expect(index(page).getByRole('link')).toHaveCount(1);
  await index(page).getByRole('link').press('Enter');
  const claim = page.getByRole('heading', { name: onTime.claim });
  await expect(claim).toBeFocused();
  await expect(page.getByText('No examination links to this Check.')).toBeVisible();
  expect(new URL(page.url()).hash).toContain('check=' + encodeURIComponent(onTime.id));
  await page.reload();
  await expect(claim).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: once.claim })).toBeVisible();
});

for (const status of ['missing', 'unavailable'] as const) {
  test('a Check marked ' + status + ' retains the original claim and the way back to the examination', async ({ page }) => {
    const formal = structuredClone(reminders);
    const problem = status === 'unavailable' ? 'Intent could not read a record.' : null;
    formal.intent = { status: status === 'missing' ? 'available' : 'unavailable', problem, checks: [] };
    Object.assign(formal.examinations[0]!.links[0]!, { status, review: ['Review the original link.'] });
    await openSnapshot(page, snapshotOf(graphWith(formal)));
    await expect(page.getByRole('navigation', { name: 'Findings' })).toContainText('counterexample');
    await page.getByRole('link', { name: once.id, exact: true }).click();
    await expect(page.getByRole('heading', { name: status === 'missing' ? 'Check missing from Intent' : 'Intent unavailable' })).toBeVisible();
    const article = page.getByRole('article');
    await expect(article).toContainText(once.claim);
    await expect(article).toContainText('Review the original link.');
    if (problem) await expect(article).toContainText(problem);
    await article.getByRole('link', { name: 'recovery', exact: true }).click();
    await expect(page.getByRole('heading', { name: recovery.question })).toBeVisible();
    await expect(page.getByRole('region', { name: recovery.questions[0]!.ask })).not.toContainText('Review the original link.');
  });
}

test('Intent can be read without an examination and an unknown Check is never replaced silently', async ({ page }) => {
  await openSnapshot(page, snapshotOf(graphWith({ ...empty, intent: reminders.intent })));
  await reading(page).getByRole('link', { name: 'Intent Checks' }).click();
  await expect(page.getByRole('heading', { name: once.claim })).toBeVisible();
  await page.goto(page.url().split('#')[0] + '#/?check=removed');
  await expect(page.getByRole('heading', { name: 'Check missing from Intent' })).toBeVisible();
  await expect(page.getByText('removed', { exact: true })).toBeVisible();
});
