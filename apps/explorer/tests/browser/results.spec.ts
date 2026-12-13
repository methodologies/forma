// The question view must keep each native report with its own execution and revision.
import { expect, test } from '@playwright/test';
import type { Edition, FormalQuestion } from '../../src/domain/intent.ts';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { empty, graphWith, storage } from '../intent.ts';
import { openSnapshot } from './snapshot-page.ts';

function proof(revision: number, obligations: number): Edition {
  const at = '2026-09-0' + revision + 'T12:00:00.000Z';
  return {
    revision, at, question: 'One receipt after delivery',
    files: {
      'receipts.spock': 'module receipts\n// Revision ' + revision,
      'common.spock': 'module common',
      'Receipt.qnt': 'module Receipt {}',
    },
    questions: [{
      id: 'once', engine: 'spock', operation: 'prove', target: 'one_receipt', file: 'receipts.spock',
      ask: 'Can the receipt be issued twice?', scope: 'One shipment.', assumptions: [], limits: ['Atomic retry.'],
      current: true, previous: [], at, forma: 'saved-build', basis: 'basis-' + revision, fromRevision: revision,
      result: {
        version: '1.0', outcome: 'proved', detail: 'Spock proved one_receipt.', steps: [],
        native: { obligations, proved: obligations, failed: 0, unknown: 0, unchecked: [], unknowns: [], failures: [] },
      },
    }],
    subjects: [], transitions: [],
  };
}

test('Spock shows each proof count and all the modules in that revision, even after a later run', async ({ page }) => {
  const exam = { ...proof(2, 19), name: 'receipts', history: [proof(1, 17)], links: [] };
  const q = exam.questions[0]!;
  q.previous.push({
    basis: 'first-basis', forma: 'first-build', fromRevision: 2, at: q.at!,
    result: {
      version: '0.9', outcome: 'inconclusive', detail: 'One obligation remains open.', steps: [],
      native: { obligations: 19, proved: 18, failed: 0, unknown: 1, unknowns: [{ label: 'Retry' }] },
    },
  });
  const errors = await openSnapshot(page, snapshotOf(graphWith({ ...empty, examinations: [exam] })));
  const region = page.getByRole('region', { name: q.ask });
  const tally = region.getByRole('group', { name: 'Proof obligations' });
  await expect(tally.locator('dd')).toHaveText(['19', '19', '0', '0']);
  await region.getByRole('button', { name: 'native model' }).click();
  await expect(region.locator('pre:visible')).toHaveText(['module common', 'module receipts\n// Revision 2']);
  await region.getByRole('button', { name: /Earlier runs/ }).click();
  await expect(tally).toHaveCount(2);
  await expect(tally.last().locator('dd')).toHaveText(['19', '18', '0', '1']);
  await expect(region).toContainText('One obligation remains open.');
  await expect(region).toContainText('Spock 0.9');
  await expect(region.getByRole('slider')).toHaveCount(0);
  await page.getByRole('link', { name: 'Revision 1', exact: true }).click();
  await expect(tally).toHaveCount(1);
  await expect(tally.locator('dd')).toHaveText(['17', '17', '0', '0']);
  await region.getByRole('button', { name: 'native result' }).click();
  expect(JSON.parse(await region.locator('pre:visible').innerText())).toEqual(exam.history[0]!.questions[0]!.result!.native);
  expect(errors).toEqual([]);
});

test('a static Alloy instance and an inconclusive Quint simulation have no playback controls', async ({ page }) => {
  const simulation = structuredClone(storage.questions[0]!);
  simulation.result = {
    outcome: 'inconclusive', version: '0.35.0', steps: [], detail: 'No violation in these samples.', native: { seed: 19 },
  };
  const values = { 'Request$0': { sends: [['Delivery$0']] }, 'Delivery$0': {} };
  const witness: FormalQuestion = {
    ...simulation, id: 'possible', ask: 'Can delivery occur?', target: 'Delivered', file: 'Receipt.als',
    scope: 'One request.', assumptions: [], limits: ['At most one delivery.'], engine: 'alloy', operation: 'run',
    result: {
      outcome: 'witness', version: '6.2', detail: 'Alloy found a witness.', steps: [{ label: 'Solution 1', values }],
      native: { loopBack: 0, command: 'run Delivered for 1', sigs: { Request: { fields: { sends: { type: 'Delivery' } } } } },
    },
  };
  const exam = {
    ...storage, subjects: [], questions: [simulation, witness],
    files: { ...storage.files, 'Receipt.als': 'run Delivered for 1' },
  };
  await openSnapshot(page, snapshotOf(graphWith({ ...empty, examinations: [exam] })));
  const solution = page.getByRole('region', { name: witness.ask });
  await expect(solution).toContainText('witness');
  await expect(solution).toContainText('run Delivered for 1');
  await expect(solution.getByRole('group', { name: 'Instance' })).toContainText('Delivery$0');
  await expect(solution).not.toContainText('returns to step');
  const sample = page.getByRole('region', { name: simulation.ask });
  await expect(sample).toContainText('inconclusive');
  await expect(sample).toContainText('No violation in these samples.');
  await expect(page.getByRole('slider')).toHaveCount(0);
  await solution.getByRole('link', { name: 'Compare this question' }).click();
  await expect(page.getByLabel('Left question')).toHaveValue('storage/1/possible');
  await expect(page.getByLabel('Right question')).toHaveValue('storage/1/retry');
  await expect(page.getByRole('group', { name: 'Left history' })).toContainText('Delivery$0');
  await expect(page.getByRole('group', { name: 'Right history' })).toContainText('No recorded states.');
  await expect(page.getByRole('slider')).toHaveCount(0);
});
