import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildGraph } from '@forma/cli/graph';
import { expect, test, type Locator } from '@playwright/test';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { repo } from '../examples.ts';
import { snapshotPage } from './snapshot-page.ts';

test('the offline lease export shows the stale write, failed induction and the effect of fencing', async ({ page, context }, info) => {
  const file = info.outputPath('index.html');
  const graph = await buildGraph(join(repo, 'examples', 'lease'));
  await writeFile(file, snapshotPage(snapshotOf(graph)));
  const url = pathToFileURL(file).href;
  const requests: string[] = [];
  context.on('request', (request) => { if (request.url() !== url) requests.push(request.url()); });
  await context.setOffline(true);
  await page.goto(url);

  const findings = page.getByRole('navigation', { name: 'Findings' });
  const search = page.getByRole('region', { name: /can the store accept it/ });
  const proof = page.getByRole('region', { name: /must the store reject it/ });
  const tally = proof.getByRole('group', { name: 'Proof obligations' });
  const cells = (scope: Locator, field: string) =>
    scope.getByRole('row', { name: new RegExp('^' + field + '\\b') }).getByRole('cell');

  async function lateDelivery(status: string, index: string) {
    await findings.getByRole('link', { name: 'lease / late-delivery' }).click();
    const path = page.getByRole('group', { name: /Witness · State::b_then_a/ });
    await path.getByRole('button', { name: 'State::deliver("B")' }).click();
    await expect(cells(path, 'live')).toHaveText(['"Original"', '"IndexB"']);
    await path.getByRole('button', { name: 'State::deliver("A")' }).click();
    await expect(cells(path, 'request').last()).toHaveText(`[["A","${status}"],["B","Applied"]]`);
    await expect(cells(path, 'live')).toHaveText(['"IndexB"', `"${index}"`]);
  }

  await findings.getByRole('link', { name: 'lease / induction' }).press('Enter');
  await expect(proof).toBeFocused();
  await expect(proof.getByRole('heading')).toBeInViewport({ ratio: 1 });
  await expect(proof.getByText('Finding proved', { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(proof.getByText('38 of 38 obligations proved')).toBeInViewport({ ratio: 1 });
  await expect(tally).toBeInViewport({ ratio: 1 });

  await proof.getByRole('link', { name: 'lease.spock', exact: true }).press('Enter');
  const sources = proof.getByRole('group', { name: 'Question sources' });
  await expect(sources).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sources.getByRole('button', { name: 'native model', exact: true })).toBeFocused();
  const guard = 'if token == self.fence {';
  await sources.getByRole('button', { name: 'lease.spock · ' + guard, exact: true }).click();
  await expect(sources.getByLabel('Source around lease.spock:73').locator('mark')).toHaveText(guard);
  await sources.getByRole('link', { name: 'induction', exact: true }).press('Enter');
  await expect(proof).toBeFocused();
  await expect(tally).toBeInViewport({ ratio: 1 });

  await page.getByRole('link', { name: 'Revision 1', exact: true }).click();
  await expect(search.getByText(/ counterexample$/)).toBeVisible();
  await expect(search.getByRole('button', { name: 'Initial state' })).toBeVisible();
  await search.getByRole('button', { name: 'State::acquire_b' }).click();
  await expect(cells(search, 'fence')).toHaveText(['1', '2']);
  await search.getByRole('button', { name: 'State::deliver("A")' }).click();
  await expect(cells(search, 'live')).toHaveText(['"Original"', '"IndexA"']);
  await expect(cells(search, 'request').last()).toHaveText('[["A","Applied"],["B","Unsent"]]');

  await expect(proof.getByText(/ inconclusive$/)).toBeVisible();
  await expect(tally.getByRole('term')).toHaveText(['Obligations', 'Proved', 'Failed', 'Unknown']);
  await expect(tally.getByRole('definition')).toHaveText(['38', '37', '1', '0']);
  const failed = proof.getByRole('group', { name: /Failed obligation .*reject_stale/ });
  await expect(failed).toContainText('unreachable through depth 6');
  await expect(cells(failed, 'request').first()).toContainText('["B","Rejected"]');
  await expect(proof.getByRole('slider')).toHaveCount(0);
  await lateDelivery('Applied', 'IndexA');

  await page.getByRole('link', { name: 'Current · Revision 2' }).click();
  await search.getByRole('button', { name: 'native model', exact: true }).click();
  await expect(search.getByRole('group', { name: 'native model' })).toContainText('if token == self.fence');
  await expect(search.getByText(/ no-counterexample$/)).toBeVisible();
  await expect(search).toContainText('20 distinct states');
  await expect(proof.getByText(/ proved$/)).toBeVisible();
  await expect(tally.getByRole('definition')).toHaveText(['38', '38', '0', '0']);
  await expect(failed).toHaveCount(0);
  await lateDelivery('Rejected', 'IndexB');
  // Keep the same delivery under both versions of the store's rule.
  await page.locator('#operation-late-delivery').getByRole('link', { name: 'Compare this question' }).click();
  await expect(page.getByLabel('Left question')).toHaveValue('lease/2/late-delivery');
  await expect(page.getByLabel('Right question')).toHaveValue('lease/1/late-delivery');
  const left = page.getByRole('group', { name: 'Left history' });
  const right = page.getByRole('group', { name: 'Right history' });
  await left.getByLabel('Left value').selectOption('live');
  await right.getByLabel('Right value').selectOption('live');
  await expect(left.locator('dd')).toHaveText('"IndexB"');
  await expect(right.locator('dd')).toHaveText('"IndexA"');
  await right.getByRole('slider').press('ArrowLeft');
  await expect(right.locator('dd')).toHaveText('"IndexB"');
  await expect(left.getByRole('slider')).toHaveValue('6');
  await page.reload();
  await expect(page.getByLabel('Right question')).toHaveValue('lease/1/late-delivery');
  const earlier = page.getByRole('article').getByRole('link', { name: 'lease / late-delivery', exact: true }).last();
  await earlier.click();
  await expect(page.locator('#operation-late-delivery')).toBeFocused();
  await expect(page.getByText(/lease · earlier revision 1/)).toBeVisible();
  expect(requests).toEqual([]);
});
