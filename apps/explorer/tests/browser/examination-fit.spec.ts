import { expect, test, type Locator } from '@playwright/test';
import { exampleSnapshot } from '../examples.ts';
import { openSnapshot } from './snapshot-page.ts';

test.use({ reducedMotion: 'reduce' });

test('the index leaves room for assumptions and findings when the type gets larger', async ({ page }) => {
  await page.setViewportSize({ width: 801, height: 900 });
  const errors = await openSnapshot(page, await exampleSnapshot('reminders'));
  const index = page.getByRole('navigation', { name: 'Examinations' });
  await index.getByRole('link', { name: /^recovery/ }).click();
  const article = page.getByRole('article').filter({ has: page.locator('#operation-retry') });
  await expect(article).toBeVisible();
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const above = async () => {
    const [menu, reading] = await Promise.all([index.boundingBox(), article.boundingBox()]);
    if (menu && reading) return menu.y + menu.height <= reading.y + 1;
    return undefined;
  };
  await expect.poll(above).toBe(false);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await expect.poll(fits).toBe(true);
  await expect.poll(above).toBe(true);
  await expect(index.getByRole('link', { name: /^recovery/ })).toHaveAttribute('aria-current', /.+/);
  await expect(page.locator('#operation-retry')).toContainText('counterexample');
  for (const width of [320, 544, 545, 800, 1024, 1025, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(fits).toBe(true);
  }
  expect(errors).toEqual([]);
});

test.describe('Touch readings', () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

  test('the search, source and both histories have room for a finger', async ({ page }) => {
    const errors = await openSnapshot(page, await exampleSnapshot('reminders'));
    const index = page.getByRole('navigation', { name: 'Examinations' });
    const find = index.getByRole('searchbox');
    const target = async (control: Locator) => {
      await expect(control).toBeVisible();
      await expect.poll(() => control.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40);
    };
    await expect(find).toHaveCSS('font-size', '16px');
    await target(find);
    await find.fill('recovery');
    await index.getByRole('link', { name: /^recovery/ }).tap();
    const diagram = page.getByRole('group', { name: 'Transition diagram' });
    const state = diagram.getByRole('button', { name: 'state:due', exact: true });
    await target(state);
    await target(diagram.getByRole('button', { name: /^action:send / }).first());
    await expect(state).toHaveCSS('font-size', '12px');
    await page.emulateMedia({ forcedColors: 'active' });
    await state.tap();
    await expect(state).toHaveAttribute('aria-pressed', 'true');
    await expect(state).toHaveCSS('border-style', 'double');
    await expect(index.locator('[aria-current]')).toHaveCSS('border-left-style', 'double');
    const retry = page.locator('#operation-retry');
    await target(retry.getByRole('button', { name: /native model/ }));
    await retry.getByRole('link', { name: 'Compare this question' }).tap();
    await page.getByLabel('Right question').selectOption('recovery/1/skip');
    for (const side of ['Left', 'Right']) {
      const question = page.getByLabel(side + ' question');
      await expect(question).toHaveCSS('font-size', '16px');
      await target(question);
      const history = page.getByRole('group', { name: side + ' history' });
      await target(history.getByRole('slider'));
      await target(history.getByLabel(side + ' value'));
      await target(history.getByRole('button').first());
    }
    expect(errors).toEqual([]);
  });
});
