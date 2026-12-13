import { expect, test } from '@playwright/test';
import { openSnapshot, preparedSnapshot } from './snapshot-page.ts';

for (const example of ['export-ticket', 'paperclip-erp'] as const) {
  test(`${example} Brief keeps passage notes and labelled schedules on the sheet`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = await openSnapshot(page, preparedSnapshot(example));
    await page.getByRole('navigation', { name: 'Reading' }).getByRole('link', { name: 'Brief' }).click();
    const schedules = page.locator('main > section').getByRole('table', { name: /./ });
    const notes = page.locator('main > section > aside');
    const models = page.getByRole('table', { name: 'Models' });
    await expect(notes.getByRole('button').first()).toBeVisible();

    for (const size of ['100%', '200%']) {
      await page.addStyleTag({ content: `html { font-size: ${size}; }` });
      for (const width of [320, 375, 1024, 1025, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        const at = `${width}px at ${size}`;
        expect(await page.evaluate(() => document.documentElement.scrollWidth), at).toBe(width);
        await expect(schedules).toHaveCount(5);
        await expect(models.getByRole('columnheader', { name: 'established' })).toHaveCount(1);
        const overflow = await schedules.or(notes).evaluateAll((areas) => areas.filter((area) =>
          area.scrollWidth > area.clientWidth + 1 ||
          area.getBoundingClientRect().right > area.parentElement!.getBoundingClientRect().right + 1,
        ).map((area) => area.getAttribute('aria-label') ?? area.parentElement!.id));
        expect(overflow, at).toEqual([]);

        // A table can fit while a squeezed first column breaks names every few letters.
        const lines = await models.getByRole('button').first().evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getClientRects().length;
        });
        expect(lines, at).toBeLessThanOrEqual(2);
      }
    }
    expect(errors).toEqual([]);
  });
}
