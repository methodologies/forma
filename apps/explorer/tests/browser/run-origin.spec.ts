import { expect, test, type Page } from '@playwright/test';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { graphWith, once, reminders } from '../intent.ts';
import { openSnapshot } from './snapshot-page.ts';

async function revised(page: Page, repeat = false) {
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  const current = exam.questions[0]!;
  current.ask = 'Can the same notification reach the user twice after a restart?';
  current.limits = ['The delivery service finishes each request before the next one.'];
  current.previous = [];
  if (repeat) {
    // Same executable input, search result and trace. Only the execution differs.
    current.fromRevision = exam.revision;
    current.at = '2026-11-11T10:05:00.000Z';
  }
  const errors = await openSnapshot(page, snapshotOf(graphWith(formal)));
  return { current, original: exam.history[0]!.questions[0]!, errors };
}

test('a later wording keeps the execution visible in the finding, subject and Check', async ({ page }) => {
  const { current, original, errors } = await revised(page);
  const summary = /counterexample · question at revision 2 · run from revision 1/i;
  const nav = page.getByRole('navigation', { name: 'Reading' });
  const finding = page.getByRole('navigation', { name: 'Findings' }).getByRole('listitem');
  await expect(finding).toContainText(summary);
  const question = page.getByRole('region', { name: current.ask });
  await expect(question).toContainText(summary);
  await expect(question).toContainText(current.limits[0]!);
  await question.getByRole('link', { name: 'Run from revision 1' }).press('Enter');
  await expect(page.getByRole('region', { name: original.ask })).toBeFocused();
  await expect(finding).not.toContainText(/run from revision/i);

  await nav.getByRole('link', { name: 'Subjects' }).click();
  const bound = (name: string) => page.getByRole('article').getByRole('listitem')
    .filter({ has: page.getByRole('link', { name, exact: true }) });
  await expect(bound('recovery / retry')).toContainText(summary);
  await expect(bound('storage / retry')).not.toContainText(/run from revision/i);

  await nav.getByRole('link', { name: 'Intent Checks' }).click();
  await page.getByRole('navigation', { name: 'Intent Checks' }).getByRole('link', { name: once.id }).click();
  await expect(bound('recovery / retry')).toContainText(summary);
  await expect(page.getByRole('link', { name: 'recovery · revision 2' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('two wordings can show one execution while two different models can reach the same outcome', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  const { current, original, errors } = await revised(page);
  await page.getByRole('region', { name: current.ask }).getByRole('link', { name: 'Compare this question' }).click();
  const shared = page.getByText('Both sides show the same run from revision 1.', { exact: true });
  await expect(shared).toBeVisible();
  const left = page.getByRole('group', { name: 'Left history' });
  const right = page.getByRole('group', { name: 'Right history' });
  await page.getByRole('link', { name: 'Recorded states', exact: true }).click();
  await expect(left).toContainText(/revision 2 · run from revision 1/i);
  await expect(right).toContainText('revision 1');
  await left.getByRole('slider').press('Home');
  await expect(right.getByRole('slider')).toHaveValue('2');
  await page.getByLabel('Right question').selectOption('storage/1/retry');
  await expect(shared).toHaveCount(0);
  await expect(left).toContainText('run from revision 1');
  await expect(right).not.toContainText('run from revision');
  await page.getByRole('link', { name: 'Run from revision 1', exact: true })
    .and(page.locator('a[href*="examination=recovery"]')).click();
  await expect(page.getByRole('region', { name: original.ask })).toBeFocused();
  expect(errors).toEqual([]);
});

test('a fresh execution with identical inputs and findings gives each revision its own run', async ({ page }) => {
  const { current, original, errors } = await revised(page, true);
  expect(current.basis).toBe(original.basis);
  expect(current.result).toEqual(original.result);
  await page.getByRole('region', { name: current.ask }).getByRole('link', { name: 'Compare this question' }).click();
  await expect(page.getByLabel('Left question')).toHaveValue('recovery/2/retry');
  await expect(page.getByLabel('Right question')).toHaveValue('recovery/1/retry');
  const comparison = page.getByRole('article');
  await expect(comparison).not.toContainText('Both sides show the same run');
  for (const q of [current, original]) {
    const run = comparison.getByRole('link', { name: 'Run from revision ' + q.fromRevision, exact: true });
    await expect(run).toHaveCount(1);
    await expect(run).toHaveAttribute('href', '#/?examination=recovery&revision=' + q.fromRevision + '&question=retry');
    await expect(comparison.locator('time[datetime="' + q.at + '"]')).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

test('Back restores both histories at the question link that opened the detour', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { current, original, errors } = await revised(page);
  await page.getByRole('region', { name: current.ask }).getByRole('link', { name: 'Compare this question' }).click();
  const left = page.getByRole('group', { name: 'Left history' });
  const right = page.getByRole('group', { name: 'Right history' });
  const link = right.getByRole('link', { name: 'recovery / retry · revision 1' });
  const compare = page.url();
  await left.getByRole('slider').press('Home');
  await right.getByRole('slider').press('ArrowLeft');
  await left.getByLabel('Left value').selectOption('pending');
  await right.getByLabel('Right value').selectOption('deliveries');
  await expect(page).toHaveURL(compare);
  await link.press('Enter');
  await expect(page.getByRole('region', { name: original.ask })).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(compare);
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  await expect(left.getByRole('slider')).toHaveValue('0');
  await expect(left.getByLabel('Left value')).toHaveValue('pending');
  await expect(right.getByRole('slider')).toHaveValue('1');
  await expect(right.getByLabel('Right value')).toHaveValue('deliveries');
  await expect(right.locator('dd')).toHaveText('1');
  await page.getByLabel('Right question').selectOption('storage/1/retry');
  await expect(left.getByRole('slider')).toHaveValue('0');
  await expect(right.getByRole('slider')).toHaveValue('3');
  await left.getByRole('slider').press('End');
  await page.goBack();
  await expect(left.getByRole('slider')).toHaveValue('0');
  await expect(right.getByRole('slider')).toHaveValue('1');

  // Only the two question addresses survive a reload.
  await page.reload();
  await expect(page.getByLabel('Left question')).toHaveValue('recovery/2/retry');
  await expect(page.getByLabel('Right question')).toHaveValue('recovery/1/retry');
  await expect(left.getByRole('slider')).toHaveValue('2');
  await expect(right.getByLabel('Right value')).toHaveValue('');
  expect(errors).toEqual([]);
});
