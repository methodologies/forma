// A worked reading of the saved Reminders evidence. No model runs in the Explorer.
import { expect, test } from '@playwright/test';
import { exampleSnapshot } from '../examples.ts';
import { openSnapshot } from './snapshot-page.ts';

test('Reminders separates the recovery traces from the policy instances', async ({ page }) => {
  const errors = await openSnapshot(page, await exampleSnapshot('reminders'));
  const index = page.getByRole('navigation', { name: 'Examinations' });
  const findings = page.getByRole('navigation', { name: 'Findings' });
  const rows = findings.getByRole('listitem');

  await index.getByRole('link', { name: /^recovery/ }).click();
  await expect(rows).toHaveText([
    /^recovery \/ retry.*TLC.*check ExactlyOneAtFinish\s*counterexample$/,
    /^recovery \/ skip.*TLC.*check ExactlyOneAtFinish\s*counterexample$/,
    /^recovery \/ atomic.*TLC.*check ExactlyOneAtFinish\s*no-counterexample$/,
  ]);
  await findings.getByRole('link', { name: 'recovery / retry' }).click();
  const retry = page.locator('#operation-retry');
  await expect(retry).toBeFocused();
  await expect(retry.getByRole('row').filter({ hasText: 'deliveries' }).getByRole('cell')).toHaveText(['1', '2']);
  await retry.getByRole('button', { name: /native model/ }).click();
  await expect(retry.locator('pre').filter({ hasText: 'MODULE Reminder' })).toBeVisible();
  await expect(retry.locator('pre').filter({ hasText: 'INVARIANT ExactlyOneAtFinish' })).toBeVisible();

  await index.getByRole('link', { name: /^policy/ }).click();
  await expect(rows).toHaveText([
    /^policy \/ possible.*Alloy.*run Feasible\s*witness$/,
    /^policy \/ blind.*Alloy.*run Blind\s*no-witness$/,
    /^policy \/ receipt.*Alloy.*run WithReceipt\s*witness$/,
    /^policy \/ every.*Alloy.*check Counterexample\s*counterexample$/,
  ]);
  await findings.getByRole('link', { name: 'policy / receipt' }).click();
  const receipt = page.locator('#operation-receipt');
  await expect(receipt).toBeFocused();
  const instance = receipt.getByRole('group', { name: 'Instance' });
  await expect(instance).toContainText('Pending$0 → Retry$0');
  await expect(instance).toContainText('Receipt$0 → Skip$0');
  await expect(instance).toContainText('History.sees · tuples unreported');
  await expect(receipt.getByRole('slider')).toHaveCount(0);
  expect(errors).toEqual([]);
});
