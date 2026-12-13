import { expect, test, type Page } from '@playwright/test';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { graphWith, recovery, reminders, storage } from '../intent.ts';
import { openSnapshot } from './snapshot-page.ts';

const subject = 'entity:delivery';
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const index = (page: Page) => page.getByRole('navigation', { name: 'Subjects' });
const subjectView = async (page: Page) => {
  const errors = await openSnapshot(page, snapshotOf(graphWith(reminders)));
  await page.getByRole('article').getByRole('link', { name: subject, exact: true }).first().click();
  await expect(heading(page, subject)).toBeFocused();
  return errors;
};

test('a shared ID shows the two local meanings and the exact binding in each model', async ({ page }) => {
  const errors = await subjectView(page);
  const article = page.getByRole('article');
  await expect(article).toContainText('The wording differs between examinations.');
  for (const exam of [recovery, storage]) {
    const local = page.getByRole('region', { name: new RegExp('^' + exam.name) });
    const meanings = page.getByRole('list', { name: 'Declared meanings' });
    const declaration = meanings.getByRole('listitem').filter({ hasText: exam.name });
    await expect(declaration).toContainText(exam.subjects[0]!.meaning);
    await declaration.getByRole('link').press('Enter');
    await expect(local.getByRole('heading')).toBeFocused();
    await expect(local).toContainText(exam.question);
    await expect(local).toContainText(exam.questions[0]!.scope);
    await expect(local).toContainText(exam.subjects[0]!.bindings[0]!.file);
  }
  const occurrences = page.getByRole('group', { name: /Occurrences of deliveries/ });
  const recoverySource = page.locator('pre[aria-label="Source around Recovery.tla:2"]');
  await expect(recoverySource.locator('mark')).toHaveText(['deliveries', 'deliveries', 'deliveries', 'deliveries']);
  await expect(recoverySource).toContainText('MODULE Recovery');
  await occurrences.getByRole('button', { name: 'Next' }).press('Enter');
  await occurrences.getByRole('button', { name: 'Next' }).click();
  await expect(occurrences.getByRole('button', { name: 'Next' })).toBeDisabled();
  await expect(page.locator('pre[aria-label="Source around Recovery.tla:4"]')).toContainText('====');
  const storageMeaning = page.getByRole('region', { name: /^storage/ });
  await storageMeaning.getByRole('link', { name: 'storage', exact: true }).click();
  await expect(page.locator('[id="declaration-entity:delivery"]')).toBeFocused();
  expect(page.url()).toContain('examination=storage&declaration=entity%3Adelivery');
  await page.goBack();
  await expect(heading(page, subject)).toBeFocused();
  await article.getByRole('link', { name: 'recovery / retry' }).first().click();
  const question = page.getByRole('region', { name: recovery.questions[0]!.ask });
  await expect(question).toBeFocused();
  await expect(question).not.toContainText('action:retry');
  await question.getByRole('link', { name: subject }).click();
  await expect(page.locator('[id="declaration-entity:delivery"]')).toBeFocused();
  expect(errors).toEqual([]);
});

test('a subject exposes only immediate dependencies and offers the reverse route', async ({ page }) => {
  await subjectView(page);
  const article = page.getByRole('article');
  await expect(article.getByRole('link', { name: 'action:retry' })).toHaveCount(0);
  await article.getByRole('link', { name: 'state:pending' }).click();
  await expect(heading(page, 'state:pending')).toBeFocused();
  await expect(article).toContainText('No question bound to this subject.');
  await article.getByRole('link', { name: 'action:retry' }).click();
  await expect(article).toContainText('No question bound to this term.');
  await expect(article).toContainText('Recovery.tla:4');
  await expect(article.getByRole('link', { name: 'recovery / retry' })).toHaveCount(0);
  await index(page).getByRole('searchbox').fill('recorded by the service');
  await expect(index(page).getByRole('link')).toHaveCount(1);
  await index(page).getByRole('link').press('Enter');
  await expect(heading(page, subject)).toBeFocused();
  await page.reload();
  await expect(heading(page, subject)).toBeVisible();
  await page.goto(page.url().split('#')[0] + '#/?subject=claim%3Adelivery');
  await expect(heading(page, 'Subject missing from this reading')).toBeVisible();
});

test('comparing a shared subject keeps the two interpretations and histories independent', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 750 });
  const errors = await subjectView(page);
  await page.getByRole('link', { name: 'Compare bound questions' }).click();
  const left = page.getByRole('group', { name: 'Left history' });
  const right = page.getByRole('group', { name: 'Right history' });
  const article = page.getByRole('article');
  for (const exam of [recovery, storage]) {
    await expect(article).toContainText(exam.subjects[0]!.meaning);
    await expect(article).toContainText(exam.questions[0]!.scope);
    await expect(article).toContainText(exam.questions[0]!.assumptions[0]!);
    await expect(article).toContainText(exam.questions[0]!.limits[0]!);
  }
  const jumps = page.getByRole('navigation', { name: 'In this comparison' });
  await jumps.getByRole('link', { name: 'Recorded states' }).press('Enter');
  await expect(heading(page, 'Recorded states')).toBeFocused();
  await expect(left).toContainText('recovery / retry');
  await expect(right).toContainText('storage / retry');
  // Measure each pair in one frame, even during the jump to the recorded states.
  const positions = (name: RegExp) => page.getByRole('combobox', { name }).evaluateAll((fields) =>
    fields.map((field) => Math.round(field.getBoundingClientRect().top)));
  const questions = await positions(/^(Left|Right) question$/);
  expect(questions).toHaveLength(2);
  expect(questions[0]).toBeLessThan(questions[1]!);
  for (const side of ['Left', 'Right']) {
    await expect(page.getByLabel(`${side} question`).locator('option:checked')).toHaveText(/^revision \d+ · /);
  }
  const values = await positions(/^(Left|Right) value$/);
  expect(values).toHaveLength(2);
  expect(values[0]).toBe(values[1]);
  await left.getByLabel('Left value').selectOption('deliveries');
  await right.getByLabel('Right value').selectOption('sent');
  await expect(left.locator('dd')).toHaveText('2');
  await expect(right.locator('dd')).toHaveText('2');
  await left.getByRole('button', { name: /Deliver/ }).click();
  await expect(left.locator('dd')).toHaveText('1');
  await expect(right.locator('dd')).toHaveText('2');
  await right.getByRole('slider').press('Home');
  await expect(right.locator('dd')).toHaveText('0');
  await expect(left.locator('dd')).toHaveText('1');
  await page.getByLabel('Right question').selectOption('recovery/2/retry');
  await expect(left.locator('dd')).toHaveText('1');
  await expect(right.getByRole('slider')).toHaveValue('2');
  expect(page.url()).toContain('compare=entity%3Adelivery');
  await page.reload();
  await expect(page.getByLabel('Right question')).toHaveValue('recovery/2/retry');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect(errors).toEqual([]);
});

test('comparison retains unbound questions and separates search evidence from link review', async ({ page }) => {
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  exam.links[0]!.status = 'review';
  exam.links[0]!.review = ['Record meaning changed.'];
  const q = exam.questions[0]!;
  q.current = false;
  q.result!.steps = Array.from({ length: 30 }, (_, i) => ({ label: 'Step ' + i, values: { phase: i } }));
  const second = formal.examinations[1]!;
  second.questions[0]!.id = 'unbound';
  second.questions[0]!.result = null;
  second.questions[0]!.current = false;
  second.subjects[0]!.bindings = [];
  formal.subjects[0]!.questions.pop();
  await openSnapshot(page, snapshotOf(graphWith(formal)));
  await page.getByRole('link', { name: 'Compare', exact: true }).click();
  const article = page.getByRole('article');
  for (const fact of ['Record meaning changed.', 'run due again', 'not run', 'No recorded states.', 'share no bound subject']) {
    await expect(article).toContainText(fact);
  }
  const history = page.getByRole('group', { name: 'Left history' });
  await history.getByRole('button', { name: 'First step' }).click();
  await expect(history.locator('dd')).toHaveText('0');
  await history.getByRole('button', { name: 'Last step' }).click();
  await expect(history.locator('dd')).toHaveText('29');
});

test('long source lines keep later matches, a direct route to the last line and the complete file', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  const source = ['x '.repeat(2048) + 'End of first line', ...Array(98).fill('x'), 'Last x'].join('\n');
  exam.files['Recovery.tla'] = source;
  exam.subjects[0]!.bindings = [{
    file: 'Recovery.tla', term: 'x', questions: ['retry'], lines: Array.from({ length: 100 }, (_, i) => i + 1),
  }];
  const errors = await openSnapshot(page, snapshotOf(graphWith(formal)));
  await page.getByRole('article').getByRole('link', { name: subject, exact: true }).first().click();
  const region = page.getByRole('region', { name: /^recovery/ });
  const excerpt = region.locator('pre[aria-label^="Source around"]');
  await expect(excerpt).toHaveAttribute('aria-label', 'Source around Recovery.tla:1');
  expect(await excerpt.locator('mark').count()).toBeLessThan(300);
  expect(await excerpt.evaluate((pre) => pre.clientHeight)).toBeLessThan(360);
  await region.getByRole('slider', { name: 'Excerpt' }).press('End');
  await expect(excerpt).toContainText('End of first line');
  await region.getByRole('slider', { name: 'Matching line' }).press('End');
  await expect(excerpt).toHaveAttribute('aria-label', 'Source around Recovery.tla:100');
  await expect(excerpt).toContainText('Last x');
  await region.getByRole('slider', { name: 'Matching line' }).press('Home');
  await expect(region.getByRole('slider', { name: 'Excerpt' })).toHaveValue('1');
  await region.getByRole('button', { name: /Full source/ }).click();
  expect(await region.locator('pre').last().textContent()).toBe(source);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(errors).toEqual([]);
});
