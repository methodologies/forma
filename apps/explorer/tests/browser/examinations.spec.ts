import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { snapshotOf } from '../../src/server/snapshot.ts';
import { empty, graphWith, once, recovery, reminders, storage } from '../intent.ts';
import { openSnapshot, snapshotPage } from './snapshot-page.ts';

const reading = (page: Page) => page.getByRole('navigation', { name: 'Reading' });
const index = (page: Page) => page.getByRole('navigation', { name: 'Examinations' });
const first = recovery.questions[0]!;
// Each export may change nested trace values. Keep the shared example pristine for later readings.
const fixture = () => snapshotOf(graphWith(structuredClone(reminders)));

test('an empty project starts with Forma, without a brief, external setup or a tool', async ({ page }) => {
  await openSnapshot(page, snapshotOf(graphWith(empty)));
  await expect(page.getByRole('heading', { name: 'No examinations saved' })).toBeVisible();
  await expect(page.getByText('forma init NAME "Design concern"')).toBeVisible();
  await expect(reading(page).getByRole('link', { name: 'Examinations' })).toHaveAttribute('aria-current', 'page');
  await expect(reading(page).getByRole('link', { name: /Brief|Intent|Compare/ })).toHaveCount(0);
  await reading(page).getByRole('link', { name: 'Subjects' }).click();
  await expect(page.getByRole('heading', { name: 'No subjects declared' })).toBeVisible();
});

test('a source can have an interpretation before there is any operation', async ({ page }) => {
  const subject = recovery.subjects[3]!;
  const exam = { ...recovery, subjects: [subject], links: [], history: [], questions: [], transitions: [] };
  const snapshot = snapshotOf(graphWith({ ...empty, examinations: [exam], subjects: [reminders.subjects[3]!] }));
  await openSnapshot(page, snapshot);
  await expect(page.getByText('No native questions in this revision.')).toBeVisible();
  await page.getByRole('button', { name: /Recovery.tla · Retry/ }).click();
  await expect(page.getByText('No question bound to this term.')).toBeVisible();
  await expect(page.locator('mark')).toHaveText('Retry');
  await page.getByRole('button', { name: 'Other.tla', exact: true }).click();
  await expect(page.getByText(/MODULE Other/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Intent Checks' })).toHaveCount(0);
});

test('a recorded answer preserves the operation, scope, executable inputs and exact raw evidence', async ({ page }) => {
  const errors = await openSnapshot(page, fixture());
  const question = page.getByRole('region', { name: first.ask });
  for (const fact of [
    'TLC 2.20', 'check Once', 'Recovery.tla', 'Recovery.cfg', first.scope, first.assumptions[0]!, first.limits[0]!,
    'counterexample', 'Run from revision 1', 'test-build', '2026-11-10 17:12:30.000 UTC',
  ]) await expect(question).toContainText(fact);
  const steps = question.getByRole('group', { name: 'steps' });
  await expect(steps).toContainText('step 2 of 2');
  await expect(question.getByRole('table', { name: 'State at Restart and retry' })).toBeVisible();
  const deliveries = question.getByRole('row').filter({ hasText: 'deliveries' });
  await expect(deliveries.getByRole('cell')).toHaveText(['1', '2']);
  await expect(deliveries).toContainText('changed');
  await steps.getByRole('button', { name: 'back to the start' }).click();
  await expect(deliveries.getByRole('cell')).toHaveText(['0']);
  await steps.getByRole('button', { name: 'next' }).press('Enter');
  await expect(steps).toContainText('step 1 of 2');
  await expect(deliveries.getByRole('cell')).toHaveText(['0', '1']);
  await expect(question.getByRole('row').filter({ hasText: 'pending' })).not.toContainText('changed');
  await steps.getByRole('button', { name: 'previous' }).click();
  await expect(steps).toContainText('step 0 of 2');
  await steps.getByRole('button', { name: 'play' }).click();
  await expect(steps.getByRole('button', { name: 'pause' })).toBeVisible();
  await expect(steps).toContainText('step 2 of 2');
  const slider = question.getByRole('slider', { name: 'Trace step' });
  await slider.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Step 1 of 2 · Deliver');
  await expect(deliveries.getByRole('cell')).toHaveText(['0', '1']);
  await question.getByRole('button', { name: 'Run basis' }).press('Enter');
  await expect(question).toContainText('operation-digest');
  await question.getByRole('button', { name: /native result/ }).press('Enter');
  await expect(question.locator('pre:visible')).toContainText('</script><script>throw 1</script>');
  await question.getByRole('button', { name: /native model and configuration/ }).press('Enter');
  await expect(question.getByText(/Once == deliveries/)).toBeVisible();
  await expect(question.getByText(/INVARIANT Once/)).toBeVisible();
  await expect(question.getByText(/MODULE Other/)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('filtering, reload, Back and explicit missing selections preserve the examination address', async ({ page }) => {
  await openSnapshot(page, fixture());
  const find = index(page).getByRole('searchbox', { name: 'Find an examination' });
  await find.fill('unknown');
  await expect(index(page)).toContainText('No matching examination.');
  await find.fill('Receipt.qnt');
  await expect(index(page).getByRole('link')).toHaveCount(1);
  await index(page).getByRole('link').press('Enter');
  const title = page.getByRole('heading', { name: storage.question });
  await expect(title).toBeFocused();
  expect(new URL(page.url()).hash).toContain('examination=storage');
  await page.reload();
  await expect(title).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: recovery.question })).toBeVisible();
  const base = page.url().split('#')[0];
  await page.goto(base + '#/?examination=removed');
  await expect(page.getByRole('heading', { name: 'Examination missing from this reading' })).toBeVisible();
  await page.goto(base + '#/?examination=recovery&revision=99');
  await expect(page.getByRole('heading', { name: 'Revision missing from this reading' })).toBeVisible();
  await page.getByRole('link', { name: 'Open current revision' }).click();
  await expect(page.getByRole('heading', { name: recovery.question })).toBeVisible();
  await page.goto(base + '#/?examination=recovery&question=gone');
  await expect(page.getByRole('status').filter({ hasText: 'Question gone is absent' })).toBeVisible();
});

test('earlier editions restore their own wording, files and runs, without live link review', async ({ page }) => {
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  const old = exam.history[0]!;
  old.files['Other.tla'] = 'Historical file';
  old.subjects[0]!.meaning = 'Earlier meaning.';
  old.questions[0]!.ask = 'Earlier wording?';
  exam.links[0]!.status = 'review';
  exam.links[0]!.review = ['Claim changed.'];
  await openSnapshot(page, snapshotOf(graphWith(formal)));
  await expect(page.getByText('Claim changed.')).toBeVisible();
  await page.getByRole('link', { name: 'Run from revision 1' }).click();
  await expect(page.getByRole('heading', { name: old.question })).toBeVisible();
  await expect(page.getByText('Earlier meaning.')).toBeVisible();
  const question = page.getByRole('region', { name: 'Earlier wording?' });
  await expect(question).toBeFocused();
  await expect(question.getByRole('link', { name: 'Compare this question' })).toBeVisible();
  await expect(page.getByText('Claim changed.')).toHaveCount(0);
  await expect(page.getByText(once.claim)).toHaveCount(0);
  await page.reload();
  await expect(question).toBeFocused();
  await question.getByRole('button', { name: /Earlier runs/ }).click();
  await expect(question.getByRole('slider', { name: 'Trace step' })).toHaveCount(2);
  await expect(question).toContainText('Earlier search.');
  await expect(question).toContainText('earlier-build');
  await question.getByRole('button', { name: 'native result' }).last().click();
  await expect(question.locator('pre:visible')).toContainText('"attempt": 1');
  await page.getByRole('button', { name: 'Other.tla', exact: true }).click();
  await expect(page.getByText('Historical file')).toBeVisible();
  await page.getByRole('link', { name: /Current · Revision/ }).click();
  await expect(page.getByRole('heading', { name: recovery.question })).toBeVisible();
  await expect(page.getByText('Historical file')).toHaveCount(0);
});

test('design review, build change, no answer and inconclusive evidence stay distinct', async ({ page }) => {
  const formal = structuredClone(reminders);
  const exam = formal.examinations[0]!;
  const subject = exam.subjects[0]!;
  Object.assign(subject, { design: 'design/delivery.md', designHash: 'first-hash', review: ['The design changed.'] });
  const { result, at, previous, basis, forma, fromRevision, ...unrun } = first;
  exam.questions.push(
    { ...first, id: 'skip', ask: 'Can a skip lose the notification?', current: false },
    { ...unrun, id: 'receipt', ask: 'Does a receipt suffice?', result: null, current: false, previous: [] },
    { ...first, id: 'late', ask: 'Can delivery be late?', result: { ...result!, outcome: 'inconclusive', detail: 'Time limit.', steps: [] } },
  );
  await openSnapshot(page, snapshotOf(graphWith(formal)));
  await expect(page.getByText('The design changed.')).toBeVisible();
  await page.getByRole('button', { name: 'Hash at save' }).click();
  await expect(page.getByText('first-hash')).toBeVisible();
  const address = page.url();
  await page.getByRole('navigation', { name: 'Findings' }).getByRole('link', { name: /skip/ }).click();
  const stale = page.getByRole('region', { name: /Can a skip/ });
  await expect(stale).toBeFocused();
  expect(page.url()).toBe(address);
  await expect(stale).toContainText('run due again · recorded counterexample');
  await expect(stale).toContainText('The Forma build has changed since this run.');
  await expect(stale.getByRole('button', { name: /native result/ })).toBeVisible();
  await expect(page.getByRole('region', { name: first.ask })).not.toContainText('run due again');
  const missing = page.getByRole('region', { name: /Does a receipt/ });
  await expect(missing).toContainText('not run');
  await expect(missing).not.toContainText('run due again');
  await expect(missing.getByRole('button', { name: /native model/ })).toBeVisible();
  await expect(missing.getByRole('button', { name: /native result/ })).toHaveCount(0);
  const late = page.getByRole('region', { name: /Can delivery/ });
  await expect(late).toContainText('inconclusive');
  await expect(late).toContainText('Time limit.');
  await expect(late.getByRole('group', { name: 'steps' })).toHaveCount(0);
});

test('brief standing survives navigation and the formal reading stays independent', async ({ page }) => {
  const snapshot = fixture();
  for (const { sheet } of Object.values(snapshot.readings)) {
    sheet.documents.push({
      number: 1, name: 'Delivery', path: 'design/brief/delivery.md',
      sections: [{ id: 'delivery', address: 'delivery', heading: 'Delivery', html: '<p>The device wakes.</p>', notes: [] }],
    });
  }
  await openSnapshot(page, snapshot);
  const brief = reading(page).getByRole('link', { name: 'Brief' });
  await expect(reading(page).getByRole('link', { name: 'Examinations' })).toHaveAttribute('aria-current', 'page');
  await brief.click();
  await page.getByRole('radio', { name: 'here' }).click();
  await expect(page.locator('main[data-standing="here"]')).toBeVisible();
  await reading(page).getByRole('link', { name: 'Examinations' }).click();
  await expect(page.getByRole('heading', { name: recovery.question })).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'standing' })).toHaveCount(0);
  await brief.click();
  await expect(page.getByText('The device wakes.')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'here' })).toBeChecked();
});

test('the exported file works offline at 320 pixels with no serious axe violations', async ({ page, context }, info) => {
  await page.setViewportSize({ width: 320, height: 760 });
  const snapshot = fixture();
  const question = snapshot.readings.recorded.sheet.formal.examinations[0]!.questions[0]!;
  question.result!.steps[2]!.values.long = 'x'.repeat(180);
  question.result!.native = { raw: 'x'.repeat(340) };
  const file = info.outputPath('index.html');
  await writeFile(file, snapshotPage(snapshot));
  const requests: string[] = [];
  page.on('request', (request) => { if (!request.url().startsWith('file:')) requests.push(request.url()); });
  await context.setOffline(true);
  await page.goto(pathToFileURL(file).href);
  await page.getByRole('button', { name: /native result/ }).click();
  await expect(page.locator('pre:visible')).toBeVisible();
  for (const target of ['Examinations', 'Subjects', 'Compare', 'Intent Checks']) {
    if (target !== 'Examinations') await reading(page).getByRole('link', { name: target }).click();
    await expect(reading(page).getByRole('link', { name: target })).toHaveAttribute('aria-current', 'page');
    expect(await page.evaluate(() => document.documentElement.scrollWidth), target).toBe(320);
    const violations = (await new AxeBuilder({ page }).analyze()).violations;
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id), target).toEqual([]);
  }
  await page.reload();
  await expect(page.getByRole('heading', { name: once.claim })).toBeVisible();
  expect(requests).toEqual([]);
});
