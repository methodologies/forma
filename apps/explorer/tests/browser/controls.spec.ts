import { expect, test, type Locator } from '@playwright/test';
import { exportTicket, openSnapshot } from './snapshot-page.ts';

test.use({ reducedMotion: 'reduce' });

const height = (control: Locator) => control.evaluate((el) => el.getBoundingClientRect().height);
const fontSize = (text: Locator) => text.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
const fits = (area: Locator) => area.evaluate((el) => el.scrollWidth <= el.clientWidth);

test('Brief distinguishes the selected standing from keyboard focus, even without the blue fill', async ({ page }) => {
  await openSnapshot(page);
  const group = page.getByRole('radiogroup', { name: 'standing' });
  const recorded = group.getByRole('radio', { name: 'as recorded' });
  const here = group.getByRole('radio', { name: 'here' });
  const position = await here.boundingBox();
  await page.getByRole('navigation', { name: 'contents' }).getByRole('link', { name: 'limits' }).press('Tab');
  await expect(recorded).toBeFocused();
  await expect(recorded).toBeChecked();
  await expect(recorded).toHaveCSS('outline-width', '2px');
  await expect(recorded).toHaveCSS('outline-color', await recorded.evaluate((el) => getComputedStyle(el).color));
  expect(await recorded.evaluate((el) => parseFloat(getComputedStyle(el).outlineOffset))).toBeLessThan(0);
  expect(await height(recorded)).toBeGreaterThanOrEqual(32);

  await page.emulateMedia({ forcedColors: 'active' });
  await page.keyboard.press('ArrowRight');
  await expect(here).toBeFocused();
  await expect(recorded).toHaveCSS('text-decoration-line', 'underline');
  await expect(here).toHaveCSS('text-decoration-line', 'none');
  await page.keyboard.press('Space');
  await expect(page.locator('main')).toHaveAttribute('data-standing', 'here');
  await expect(here).toHaveCSS('text-decoration-line', 'underline');
  expect(await here.boundingBox()).toEqual(position);
  await expect(here).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(recorded).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('main')).toHaveAttribute('data-standing', 'recorded');
  await expect(recorded).toBeFocused();
  await expect(recorded).toBeChecked();
});

test.describe('On a narrow touch screen', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 800 } });

  test('the standing and its explanation fit with enlarged text', async ({ page }) => {
    const snapshot = exportTicket();
    const says = `Cannot read the version recorded at /archive/${'a'.repeat(64)}.`;
    snapshot.readings.recorded.sheet.title.differs = { label: 'here differs', says };
    await openSnapshot(page, snapshot);
    const top = page.locator('main > header');
    const group = top.getByRole('radiogroup', { name: 'standing' });
    expect(await fontSize(top.getByText('standing', { exact: true }))).toBeGreaterThanOrEqual(10.5);
    expect(await fontSize(top.getByText(says))).toBeGreaterThanOrEqual(12);
    for (const option of await group.getByRole('radio').all()) expect(await height(option)).toBeGreaterThanOrEqual(40);
    const lines = await group.getByRole('radio', { name: 'here' }).evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    });
    expect(lines).toBe(1);
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    expect(await fontSize(top.getByText(says))).toBeGreaterThanOrEqual(24);
    expect(await fits(top)).toBe(true);
    expect(await fits(group)).toBe(true);
  });

  test('Help and an open claim have reachable close controls that return focus', async ({ page }) => {
    await openSnapshot(page);
    const help = page.getByRole('button', { name: 'Help' });
    const dialog = page.getByRole('dialog', { name: 'Help' });
    const dismiss = dialog.getByRole('button', { name: 'close' });
    const name = page.locator('aside').getByRole('button', { name: 'No new receipt after expiry' }).first();
    const header = page.getByRole('article').locator('header');
    const close = header.getByRole('button', { name: 'close' });
    for (const size of ['100%', '200%']) {
      await page.addStyleTag({ content: `html { font-size: ${size}; }` });
      expect(await height(help)).toBeGreaterThanOrEqual(40);
      await help.tap();
      expect(await fits(dialog)).toBe(true);
      expect(await height(dismiss)).toBeGreaterThanOrEqual(40);
      await dismiss.tap();
      await expect(help).toBeFocused();

      await name.tap();
      expect(await fits(header)).toBe(true);
      expect(await height(close)).toBeGreaterThanOrEqual(40);
      await close.tap();
      await expect(name).toBeFocused();
    }
  });
});
