import { expect, test } from '@playwright/test';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { exampleSnapshot } from '../examples.ts';
import { graphWith, reminders } from '../intent.ts';
import { openSnapshot } from './snapshot-page.ts';

test('narrow the subject index by kind and examination without changing the open definition', async ({ page }) => {
  const errors = await openSnapshot(page, snapshotOf(graphWith(reminders)));
  await page.getByRole('navigation', { name: 'Reading' }).getByRole('link', { name: 'Subjects' }).click();
  const index = page.getByRole('navigation', { name: 'Subjects' });
  const kind = index.getByRole('combobox', { name: 'Subject kind' });
  const scope = index.getByRole('combobox', { name: 'Declared in' });
  const selected = page.getByRole('heading', { name: 'entity:delivery', exact: true });
  const address = page.url();
  await expect(selected).toBeVisible();
  await scope.selectOption('shared');
  await expect(index.getByRole('link')).toHaveCount(1);
  await expect(index.getByRole('link')).toContainText('entity:delivery');
  await kind.selectOption('state');
  await expect(index).toContainText('No matching subject.');
  await expect(selected).toBeVisible();
  await scope.selectOption('exam:recovery');
  await expect(index.getByRole('link')).toHaveCount(2);
  await index.getByRole('searchbox').fill('awaits');
  await expect(index.getByRole('link')).toHaveCount(1);
  expect(page.url()).toBe(address);
  await index.getByRole('link').press('Enter');
  await expect(page.getByRole('heading', { name: 'state:pending', exact: true })).toBeFocused();
  await page.getByRole('article').getByRole('link', { name: 'action:retry' }).click();
  await expect(page.getByRole('heading', { name: 'action:retry', exact: true })).toBeFocused();
  await index.getByRole('button', { name: 'Clear filters' }).click();
  await expect(index.getByRole('link')).toHaveCount(5);
  await expect(index.locator('[aria-current]')).toContainText('action:retry');
  expect(errors).toEqual([]);
});

test('find an examination by its subject wording, binding or linked Check', async ({ page }) => {
  const errors = await openSnapshot(page, snapshotOf(graphWith(reminders)));
  const index = page.getByRole('navigation', { name: 'Examinations' });
  for (const [term, name] of [['AWAITs confirmation', 'recovery'], ['deliveries', 'recovery'],
    ['recorded by the service', 'storage'], ['behavior:reminder:once', 'recovery']] as const) {
    await index.getByRole('searchbox').fill(term);
    await expect(index.getByRole('link')).toHaveCount(1);
    await expect(index.getByRole('link')).toContainText(name);
  }
  expect(errors).toEqual([]);
});

test.describe('Shared subjects on a small screen', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 720 } });

  test('follow the evidence and gaps for two Reminders claims with enlarged text', async ({ page }) => {
    const errors = await openSnapshot(page, await exampleSnapshot('reminders'));
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    await page.getByRole('navigation', { name: 'Reading' }).getByRole('link', { name: 'Subjects' }).tap();
    const index = page.getByRole('navigation', { name: 'Subjects' });
    await expect(index.getByRole('heading', { name: 'Claims' })).toBeVisible();
    await expect(index.getByRole('link', { name: /^claim:recovery-completes/ })).toContainText('No bound questions');
    await index.getByLabel('Subject kind').selectOption('claim');
    await index.getByLabel('Declared in').selectOption('shared');
    for (const control of await index.locator('select, button').all()) {
      await expect(control).toBeVisible();
      expect(await control.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const claim = index.getByRole('link', { name: /^claim:one-delivery/ });
    await expect(claim).toContainText('Compare findings');
    await expect(claim).toContainText('no-counterexample');
    await expect(claim).toContainText('no-witness');
    await claim.tap();
    for (const name of ['policy', 'recovery']) {
      await expect(page.getByRole('article').getByRole('heading', { name: new RegExp('^' + name + ' · revision') })).toBeVisible();
    }
    await page.getByRole('link', { name: 'Compare bound questions' }).tap();
    await expect(page.getByLabel('Left question')).toBeVisible();
    expect(errors).toEqual([]);
  });
});
