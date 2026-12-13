import { expect, test, type Locator } from '@playwright/test';
import { openSnapshot, preparedSnapshot } from './snapshot-page.ts';

test.use({ viewport: { width: 320, height: 800 }, reducedMotion: 'reduce' });

const overhang = (panel: Locator) => panel.evaluate((el) => el.scrollWidth - el.clientWidth);

for (const [example, name, model] of [
  ['export-ticket', 'No new receipt after expiry', 'export-ticket-tlc'],
  ['paperclip-erp', 'Orders and shipment contents cannot change underneath their history', 'stock-to-cash'],
] as const) {
  test(`${example} keeps document paths and opened claim details inside the sheet at double text size`, async ({ page }) => {
    const snapshot = preparedSnapshot(example);
    const errors = await openSnapshot(page, snapshot);
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    await page.getByRole('navigation', { name: 'Reading' }).getByRole('link', { name: 'Brief' }).click();

    // The rule continues to the frame, but the path stays inside the reading margin.
    for (const { path } of snapshot.readings.recorded.sheet.documents) {
      const spill = await page.getByText(path, { exact: true }).evaluate((el) => {
        const text = document.createRange();
        text.selectNodeContents(el);
        return text.getBoundingClientRect().right - el.parentElement!.getBoundingClientRect().right;
      });
      expect.soft(spill, path).toBeLessThanOrEqual(1);
    }

    const note = page.locator('main > section > aside').getByRole('button', { name });
    await note.press('Enter');
    const claim = page.getByRole('article').first();
    await claim.getByRole('button', { name: /earlier decision/ }).press('Enter');
    await expect(claim.getByText('lapsed').first()).toBeVisible();
    expect.soft(await overhang(claim), name).toBeLessThanOrEqual(1);

    await claim.getByRole('button', { name: model, exact: true }).press('Enter');
    const openedModel = claim.getByRole('article');
    await expect(openedModel.getByRole('rowheader').first()).toBeVisible();
    expect(await overhang(openedModel), model).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}
