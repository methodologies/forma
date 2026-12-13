import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildGraph } from '@forma/cli/graph';
import { expect, test } from '@playwright/test';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { repo } from '../examples.ts';
import { snapshotPage } from './snapshot-page.ts';

test('the offline Todos export separates server deletion from what the device displays', async ({ page, context }, info) => {
  const file = info.outputPath('index.html');
  const graph = await buildGraph(join(repo, 'examples', 'todos'));
  await writeFile(file, snapshotPage(snapshotOf(graph)));
  await context.setOffline(true);
  await page.goto(pathToFileURL(file).href);

  await page.getByRole('navigation', { name: 'Reading' }).getByRole('link', { name: 'Subjects' }).click();
  const index = page.getByRole('navigation', { name: 'Subjects' });
  await index.getByLabel('Subject kind').selectOption({ label: 'Claims' });
  await index.getByRole('link', { name: /^claim:never-reappears/ }).click();
  const meanings = page.getByRole('list', { name: 'Declared meanings' }).getByRole('listitem');
  await expect(meanings.filter({ hasText: 'server-deletion' })).toContainText('live again on the server');
  await expect(meanings.filter({ hasText: 'offline-deletion' })).toContainText('visible again on that device');
  const server = page.getByRole('region', { name: /^server-deletion/ }).getByRole('listitem');
  const device = page.getByRole('region', { name: /^offline-deletion/ }).getByRole('listitem');
  await expect(server.filter({ hasText: 'server-safety' })).toContainText('proved');
  await expect(device.filter({ hasText: 'replace-list' })).toContainText(/\scounterexample/);
  await expect(device.filter({ hasText: 'filter-list' })).toContainText('no-counterexample');

  // The author binds the late-delivery witness to state:deleted alone.
  await page.getByRole('link', { name: 'Compare bound questions' }).click();
  const right = page.getByLabel('Right question');
  await expect(right).toContainText('server-safety');
  await expect(right).not.toContainText('late-delivery');
  await page.getByRole('link', { name: 'All questions' }).click();
  await expect(right).toContainText('late-delivery');
  await right.selectOption('offline-deletion/1/late-delivery');
  await expect(page.getByText('witness', { exact: true })).toBeVisible();
  await page.getByLabel('Left question').selectOption('offline-deletion/1/replace-list');
  await expect(page.getByText('counterexample', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Recorded states' }).click();
  for (const side of ['Left', 'Right']) {
    const history = page.getByRole('group', { name: side + ' history' });
    const field = history.getByLabel(side + ' value');
    const value = history.getByRole('definition');
    await history.getByRole('button', { name: /State::reconnect_and_commit/ }).click();
    await field.selectOption('visible');
    await expect(value).toHaveText('false');
    await history.getByRole('button', { name: /State::replace_list/ }).click();
    await expect(value).toHaveText(side === 'Left' ? 'true' : 'false');
    await field.selectOption('server_live');
    await expect(value).toHaveText('false');
  }
});
