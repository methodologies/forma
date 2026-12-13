import { expect, test } from '@playwright/test';
import { openSnapshot, preparedSnapshot } from './snapshot-page.ts';

test('Paperclip ERP keeps the shipment proof separate from the open bank receipt claim', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await openSnapshot(page, preparedSnapshot('paperclip-erp'));
  const reading = page.getByRole('navigation', { name: 'Reading' });
  const header = page.locator('header').filter({ has: reading });
  await expect(header).toContainText(/Forma \d+\./);
  await expect(header).not.toContainText(/(?:TLC|Alloy) \d/);
  await page.getByRole('navigation', { name: 'Examinations' }).getByRole('link', { name: /^collection-retry/ }).click();
  const findings = page.getByRole('navigation', { name: 'Findings' });
  await findings.getByRole('link', { name: 'collection-retry / prove-collection-receipts' }).click();
  const proof = page.locator('section#operation-prove-collection-receipts');
  await expect(proof).toBeFocused();
  await expect(proof).toContainText(/Spock .* · prove shipment_receipt/);
  await expect(proof).toContainText('Finding proved');
  const tally = proof.getByRole('group', { name: 'Proof obligations' });
  for (const label of ['Obligations', 'Proved']) {
    await expect(tally.getByText(label, { exact: true }).locator('+ dd')).toHaveText('144');
  }
  await proof.getByRole('button', { name: 'native result' }).click();
  expect(JSON.parse(await proof.locator('pre:visible').innerText())).toMatchObject({ obligations: 144, proved: 144 });

  await reading.getByRole('link', { name: 'Brief' }).click();
  await expect(header).toContainText(/TLC \d/);
  await expect(header).toContainText(/Alloy \d/);
  await page.getByRole('navigation', { name: 'contents' }).getByRole('link', { name: 'claims' }).click();
  const claims = page.locator('section#claims');
  const receipt = 'One bank receipt reduces one invoice balance once';
  await claims.getByRole('button', { name: receipt }).click();
  const claim = claims.getByRole('article');
  await expect(claim.getByRole('heading', { name: receipt })).toBeVisible();
  await expect(claim.getByText(/^Not established · waits on .*an assumption not taken on/)).toBeVisible();
  await claim.getByRole('button', { name: /not all taken on/ }).click();
  const bound = claim.getByRole('listitem').filter({ hasText: 'beyond the bounds of stock-to-cash' });
  await expect(bound.getByText('not taken on', { exact: true })).toBeVisible();

  await expect(claim.getByText('model wrong', { exact: true })).toBeVisible();
  await expect(claim.getByText('property wrong', { exact: true })).toBeVisible();
  for (const ruling of await claim.getByRole('button', { name: 'ruling, in words' }).all()) await ruling.click();
  await expect(claim.getByText('retaining the original command payload')).toBeVisible();
  await expect(claim.getByText('against the pre-application balance and the resulting records')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a named examination and its design claim can be read in both directions in Paperclip ERP', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await openSnapshot(page, preparedSnapshot('paperclip-erp'));
  const subject = 'claim:recoverable-invoice';
  const claim = 'Every collected shipment keeps one correct invoice or its obligation';
  await page.getByRole('navigation', { name: 'Reading' }).getByRole('link', { name: 'Subjects' }).click();
  const subjects = page.getByRole('navigation', { name: 'Subjects' });
  await subjects.getByRole('searchbox').fill(subject);
  await subjects.getByRole('link', { name: /^claim:recoverable-invoice/ }).click();

  const entry = page.getByRole('article').filter({ has: page.getByRole('heading', { name: subject, exact: true }) });
  await entry.getByRole('button', { name: 'Current design page' }).click();
  await expect(entry.locator('pre').first()).toContainText(claim);
  await entry.getByRole('link', { name: `${claim} in the brief` }).click();
  const passage = page.locator('section[id^="p-"]').filter({
    has: page.getByRole('heading', { name: 'The boundary of the result', exact: true }),
  });
  await expect(passage).toBeFocused();
  await passage.getByRole('button', { name: claim }).click();
  const finding = passage.getByRole('article').filter({ has: page.getByRole('heading', { name: claim, exact: true }) });
  await expect(finding).toContainText('Established on stock-to-cash, within bounds');
  await finding.getByRole('link', { name: `collection-retry / ${subject}`, exact: true }).click();
  await expect(page.locator(`[id="declaration-${subject}"]`)).toBeFocused();
  expect(errors).toEqual([]);
});
