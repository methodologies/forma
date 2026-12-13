import { join } from 'node:path';
import { buildGraph } from '@forma/cli/graph';
import { expect, test } from '@playwright/test';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { repo } from '../examples.ts';
import { graphWith, recovery, reminders } from '../intent.ts';
import { openSnapshot } from './snapshot-page.ts';

test('all eight Lease transitions fit the reading column, including on a phone', async ({ page }) => {
  const errors = await openSnapshot(page, snapshotOf(await buildGraph(join(repo, 'examples', 'lease'))));
  const drawing = page.getByRole('group', { name: 'Transition diagram' });
  const state = drawing.getByRole('button', { name: 'state:b-holds', exact: true });
  await state.press('Enter');
  for (const width of [1366, 1024, 768, 390, 320, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => page.locator('[data-diagram]').evaluate((frame) => {
      const map = frame.querySelector('[role="group"]');
      return !!map && map.scrollWidth <= frame.clientWidth && map.scrollHeight <= frame.clientHeight
        && Array.from(map.querySelectorAll('button')).every((b) =>
          b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1);
    }), { message: 'Visible diagram and labels at ' + width }).toBe(true);
    await expect(drawing.locator('polyline')).toHaveCount(8);
    await expect(state).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('list', { name: 'Declared moves' }).getByRole('listitem')).toHaveCount(4);
  }
  await state.press('Enter');
  await expect(page.getByRole('list', { name: 'Declared moves' }).getByRole('listitem')).toHaveCount(8);
  expect(errors).toEqual([]);
});

test('the diagram includes self-loops, reverse and parallel moves and filters the original declarations', async ({ page }) => {
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  exam.transitions.push({ ...exam.transitions[0]!, when: 'A retry is requested manually.' });
  const errors = await openSnapshot(page, snapshotOf(graphWith(formal)));
  const panel = page.getByRole('region', { name: 'Declared transitions' });
  const drawing = panel.getByRole('group', { name: 'Transition diagram' });
  const moves = panel.getByRole('listitem');
  await expect(panel).toContainText('does not establish reachability');
  await expect(drawing.locator('polyline')).toHaveCount(4);
  await expect(drawing.getByRole('button', { name: /action:retry/ })).toHaveCount(2);
  await expect(moves).toHaveCount(4);
  await drawing.getByRole('button', { name: 'state:sent', exact: true }).press('Enter');
  await expect(moves).toHaveCount(3);
  await expect(panel.getByRole('status')).toHaveText('3 transitions');
  await expect(panel).toContainText('The service has sent the notification.');
  await expect(panel).not.toContainText('The service has no reply.');
  await drawing.getByRole('button', { name: /action:restart from state:pending/ }).click();
  await expect(moves).toHaveCount(2);
  await expect(panel).toContainText('The service has no reply.');
  await expect(panel).not.toContainText('The timeout expires.');
  await panel.getByRole('combobox').selectOption('action:retry');
  await expect(moves).toHaveCount(2);
  await expect(panel).toContainText('The timeout expires.');
  await expect(panel).toContainText('A retry is requested manually.');
  await panel.getByRole('button', { name: 'Show all' }).click();
  await expect(moves).toHaveCount(4);
  await moves.first().getByRole('link', { name: 'state:pending' }).click();
  await expect(page.locator('[id="declaration-state:pending"]')).toBeFocused();
  await expect(panel.getByRole('slider')).toHaveCount(0);
  await expect(page.getByRole('region', { name: recovery.questions[0]!.ask }).getByRole('slider')).toHaveValue('2');
  expect(errors).toEqual([]);
});

test('a subject opens the moves it participates in and keeps their guard and destination on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const errors = await openSnapshot(page, snapshotOf(graphWith(reminders)));
  await page.getByRole('navigation', { name: 'Reading' }).getByRole('link', { name: 'Subjects' }).click();
  await page.getByRole('navigation', { name: 'Subjects' }).getByRole('link', { name: /^action:retry/ }).click();
  await page.getByRole('link', { name: 'Declared transitions involving action:retry' }).click();
  const panel = page.getByRole('region', { name: 'Declared transitions' });
  await expect(panel.getByRole('heading')).toBeFocused();
  await expect(panel.getByRole('combobox')).toHaveValue('action:retry');
  await expect(panel.getByRole('listitem')).toHaveCount(1);
  await expect(panel).toContainText('The timeout expires.');
  await expect(panel).toContainText('state:sent');
  expect(page.url()).toContain('transition=action%3Aretry');
  await page.reload();
  const diagram = panel.getByRole('group', { name: 'Transition diagram' });
  await expect(diagram.getByRole('button', { name: /action:retry/ })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => diagram.evaluate((node) => node.scrollWidth <= node.parentElement!.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('navigation', { name: 'Examinations' }).getByRole('link', { name: /^storage/ }).click();
  await expect(panel).toHaveCount(0);
  const base = page.url().split('#')[0];
  await page.goto(base + '#/?examination=storage&transition=state%3Agone');
  await expect(page.getByText('Revision 1 has no declared transitions.')).toBeVisible();
  await page.goto(base + '#/?examination=recovery&transition=state%3Agone');
  await expect(panel).toContainText('No declared transition involves state:gone in this revision.');
  expect(errors).toEqual([]);
});

test('the diagram uses only the selected edition and still works with no tool evidence', async ({ page }) => {
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  exam.questions = [];
  exam.history[0]!.transitions = [exam.transitions[0]!];
  await openSnapshot(page, snapshotOf(graphWith(formal)));
  const panel = page.getByRole('region', { name: 'Declared transitions' });
  await expect(panel.locator('polyline')).toHaveCount(3);
  await expect(page.getByRole('slider')).toHaveCount(0);
  await page.getByRole('link', { name: 'Revision 1', exact: true }).click();
  await expect(panel.locator('polyline')).toHaveCount(1);
  await expect(panel).not.toContainText('action:restart');
  await expect(page.getByRole('slider')).toHaveValue('2');
});

test('a deep link lands on its question after the diagram above it takes its final size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  const id = 'state:a-' + 'ready-'.repeat(10) + 'x';
  exam.subjects.push({ id, meaning: 'The service can retry.', dependsOn: [], review: [], bindings: [] });
  formal.subjects.push({
    id, meanings: [{ name: 'recovery', meaning: 'The service can retry.' }], varies: false, dependsOn: [], usedBy: [], questions: [],
  });
  for (let i = 1; i <= 8; i++) {
    exam.transitions.push({ from: 'state:pending', action: 'action:retry', to: id, when: 'Attempt ' + i });
  }
  const errors = await openSnapshot(page, snapshotOf(graphWith(formal)));
  const base = page.url().split('#')[0];
  await page.goto(base + '#/?examination=recovery&question=retry');
  await page.reload();
  const question = page.locator('#operation-retry');
  await expect(question).toBeFocused();
  const diagram = page.getByRole('group', { name: 'Transition diagram' });
  await expect(diagram.getByRole('button', { name: id, exact: true })).toHaveText(id.slice(6));
  await expect.poll(() => question.evaluate((node) => Math.abs(node.getBoundingClientRect().top))).toBeLessThan(40);
  expect(await diagram.getByRole('button').evaluateAll((buttons) =>
    buttons.every((b) => b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1))).toBe(true);
  await page.goto(base + '#/?subject=entity%3Adelivery');
  await expect(page.getByRole('heading', { name: 'entity:delivery' })).toBeFocused();
  expect(errors).toEqual([]);
});
