import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { exportReading } from '../server/harness.ts';

// Take the instructions from the published page, then act as its reader.
const text = readFileSync(new URL('../../../../docs/tutorials/first-reading.md', import.meta.url), 'utf8');
type Step = { choose: string; find: string };

function instructions(page: string): Step[] {
  return page.split('| Choose | Then find |\n| --- | --- |\n').slice(1).flatMap((table) =>
    [...table.split('\n\n')[0]!.matchAll(/^\| (.+?) \| (.+?) \|$/gm)].map(([, choose, find]) => ({ choose: choose!, find: find! })));
}

// A reader looks for the words on the page, whatever kind of control shows
// them. A link carries its whole name. An answer's button says more.
async function follow(page: Page, steps: Step[]) {
  for (const { choose, find } of steps) {
    const control = page.getByRole('link', { name: choose, exact: true }).or(page.getByRole('button', { name: choose }));
    await control.first().click();
    await expect(page.getByRole('main').getByText(find).first(), choose + ' leads to ' + find).toBeVisible();
  }
}

let root: string, reading: string;
test.beforeAll(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'forma-tutorial-')));
  const project = fileURLToPath(new URL('../../../../examples/reminders', import.meta.url));
  reading = pathToFileURL(await exportReading({ project, destination: join(root, 'page') })).href;
});
test.afterAll(() => { if (root) rmSync(root, { recursive: true, force: true }); });

for (const width of [1280, 390]) test('the reading tutorial can be followed as printed at ' + width + ' pixels', async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(reading);
  const steps = instructions(text);
  expect(steps).toHaveLength(13);
  await follow(page, steps.slice(0, 4));
  // The facts below are written apart from the page. They are what makes
  // its sentences true.
  const recorded = page.getByRole('table', { name: 'Recorded · line 2' });
  for (const fact of ['id 7', 'minute changed 553', 'late changed true', 'calls changed 2'])
    await expect(recorded.getByRole('row', { name: fact, exact: true })).toBeVisible();
  await expect(page.getByText('The observer did not record')).toContainText('occurrence');
  await follow(page, steps.slice(4, 6));
  await expect(page.getByRole('region', { name: 'Left' })).toContainText('after-snooze');
  await expect(page.getByRole('region', { name: 'Right' })).toContainText('after-stop');
  await follow(page, steps.slice(6, 10));
  await expect(page.locator('.exact')).toContainText('self.due == 540 ==> self.calls <= 1');
  await expect(page.locator('main')).toContainText('Challenges this property');
  await follow(page, steps.slice(10));
  await expect(page.locator('main')).toContainText('Persistent queue · Saved entries survive a stop');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('a tutorial that sends its reader the wrong way does not pass', async ({ page }) => {
  await page.goto(reading);
  const wrong = instructions(text.replace('| Notifier | Retries', '| Persistent queue | Retries'));
  await expect(follow(page, wrong.slice(0, 1))).rejects.toThrow(/Persistent queue leads to Retries and snoozes/);
});
