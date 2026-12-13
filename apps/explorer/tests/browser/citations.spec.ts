import { expect, test } from '@playwright/test';
import { nodeId } from '../../src/domain/derive/access.ts';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { graphWith, reminders } from '../intent.ts';
import { openSnapshot } from './snapshot-page.ts';

const brief = 'design/brief/retries.md';
const pagePath = 'design/reminders/premises.md';
const sources = 'design/brief/sources/log.md';
const premise = 'reminders/premises/reply';
const entry = nodeId('entry', premise);
const current = 'The service replies only after delivery.';

function citedProject() {
  const graph = structuredClone(graphWith(reminders));
  const [delivery, pending, sent] = graph.formal.examinations[0]!.subjects;
  Object.assign(delivery!, { design: pagePath, designHash: 'saved-digest', review: ['The page has changed.'] });
  Object.assign(pending!, { design: brief, designHash: 'brief-digest' });
  Object.assign(sent!, { design: sources, designHash: 'source-digest' });
  const mode = graph.modes.recorded;
  for (const path of [brief, sources, pagePath]) {
    mode.nodes.push({
      kind: 'file', key: path, name: path, id: nodeId('file', path), scope: null,
      data: { text: path === pagePath ? current : 'Excluded material' },
    });
  }
  mode.nodes.push({
    kind: 'passage', id: nodeId('passage', brief), name: 'Retries', scope: null, key: brief,
    data: {
      path: brief, address: brief, heading: 'Retries', source: false, citable: true,
      citations: [entry], omissions: [], text: '# Retries\n\nTry again after a lost reply.',
    },
  }, {
    kind: 'entry', key: premise, name: 'Delivery before reply', scope: null, id: entry,
    data: {
      kind: 'premises', key: premise, holder: { key: 'reminders', span: false }, cites: [brief],
      statement: current, page: pagePath,
    },
  });
  mode.edges.push({ id: 'read-page', source: entry, target: nodeId('file', pagePath), relation: 'reads' });
  return snapshotOf(graph);
}

test('design references keep the saved hash distinct from the current page and return from its entry', async ({ page }) => {
  const snapshot = citedProject();
  expect(JSON.stringify(snapshot)).not.toContain('Excluded material');
  const errors = await openSnapshot(page, snapshot);
  const citation = page.locator('[id="declaration-entity:delivery"]');
  await expect(citation).toContainText('The page has changed.');
  await citation.getByRole('button', { name: 'Current design page' }).press('Enter');
  await expect(citation.locator('pre')).toHaveText(current);
  await citation.getByRole('button', { name: 'Hash at save' }).click();
  await expect(citation).toContainText('saved-digest');
  await citation.getByRole('link', { name: /Delivery before reply in the brief/ }).click();
  await expect(page.locator('section[id^="p-"]')).toBeFocused();
  await page.getByRole('button', { name: /Delivery before reply/ }).first().click();
  const opened = page.getByRole('article');
  await expect(opened).toContainText('review citation');
  await opened.getByRole('link', { name: 'recovery / entity:delivery' }).click();
  await expect(citation).toBeFocused();
  expect(errors).toEqual([]);
});

test('a citation of a brief document works both ways and survives a reload', async ({ page }) => {
  await openSnapshot(page, citedProject());
  const declaration = page.locator('[id="declaration-state:pending"]');
  await declaration.getByRole('link', { name: brief }).click();
  await expect(page.getByText('Try again after a lost reply.')).toBeVisible();
  await page.reload();
  await expect(page.locator('section[id^="p-"]')).toBeFocused();
  await page.getByRole('link', { name: 'recovery / state:pending' }).click();
  await expect(declaration).toBeFocused();
  await page.goto(page.url().split('#')[0] + '#/?brief=missing');
  await expect(page.getByText('The selected passage is missing from this reading.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'reminders' })).toBeFocused();
});
