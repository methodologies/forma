import assert from 'node:assert/strict';
import { test } from 'node:test';
import MarkdownIt from 'markdown-it';
import { readingOf, readingText } from '../src/account/reading.mjs';
import { parseExplain } from '../src/record/evidence.mjs';
import { isAdded } from '../src/record/pages.mjs';

// Exercise the account reading with recorded results. No model needs to run.
function account() {
  const part = { key: 'p', readme: { exists: true, page: { name: 'Tickets' } } };
  const things = new Map();
  const restatement = { parts: new Map([['p', part]]), spans: new Map(), things, pins: { entries: new Map() } };
  const project = {
    restatement, files: new Map(), decisions: [], brief: { passages: new Map() },
    isAdded: (ref) => isAdded(things.get(ref)), unitOf: (ref) => ref,
  };
  const limits = { seconds: 10, megabytes: 256 };
  const allowance = { allowed: 1, spent: 0, left: 1 };
  return {
    project, settings: {}, items: [],
    hereJson: { answers: allowance, runs: allowance, engines: { tlc: limits, alloy: limits, lifecycle: limits } },
    design: { journeys: new Map(), lifecycles: new Map(), premises: [], units: new Map(), force: { subjects: new Map() }, coverage: { covered: new Set() } },
    standing: { claims: new Map(), carries: new Map(), ruleFails: new Map() },
    evidence: { models: new Map(), rules: new Map(), questions: [], surprises: [], ctx: { lifecycles: new Map() } },
  };
}

function markdown(a, scope) {
  const reading = readingOf(a, scope);
  const before = JSON.stringify(reading);
  const text = readingText(a, reading);
  assert.equal(JSON.stringify(reading), before);
  return text;
}

test('presentation.md §reading marks additions at each claim standing and in a single claim reading', () => {
  const a = account();
  const source = 'design/brief/sources/reference.md#completion';
  const brief = 'design/brief/ticket.md#ticket';
  function addClaim(key, label, origin, cites) {
    const entry = `p/claims/${key}`;
    const claim = { entry, holder: { key: 'p' }, name: key, sentence: 'A completed ticket stays complete.', origin, cites };
    a.project.restatement.things.set(entry, claim);
    a.standing.claims.set(entry, { entry, claim, label, models: [] });
  }
  addClaim('open', 'not established', 'added', [brief]);
  addClaim('risk', 'accepted', 'stated', [source]);
  addClaim('done', 'established', 'added', [brief]);
  addClaim('mixed', 'not established', 'stated', [source, brief]);
  for (const scope of [null, 'p']) {
    const text = markdown(a, scope);
    assert.match(text, /open \(p\/claims\/open\), an addition: not established/);
    assert.match(text, /risk \(p\/claims\/risk\), an addition: accepted/);
    assert.match(text, /done \(p\/claims\/done\), an addition: established/);
    assert.match(text, /mixed \(p\/claims\/mixed\): not established/);
  }
  assert.match(markdown(a, 'p/claims/risk'), /## Standing\n\n- risk \(p\/claims\/risk\), an addition: accepted/);
  assert.equal(Object.hasOwn(readingOf(a, 'p/claims/risk').thing, 'added'), false);
});

function surprise(a, question, weaker = [], weakest = null) {
  const name = `${question}.surprise-0123456789ab`;
  const value = { basis: { engine: { name: 'tlc' } }, bounds: { tickets: 2 }, found: { outcome: 'violation', property: 'Invariant' } };
  const s = { name, question, model: 'core', open: true, value, reductions: { kept: [] }, weaker, weakest, explanation: null };
  a.evidence.surprises.push(s);
  return s;
}

const base = 'core/parts/p/claims/sticks/base.abcdef012345';
test('evidence.md §weaker keeps the submitted order, each outcome and the weakest failing form', () => {
  const a = account();
  const violation = { outcome: 'violation', property: 'Invariant' };
  const s = surprise(a, base, [
    { key: 'twice', found: violation },
    { key: 'once', found: violation },
    { key: 'later', found: { outcome: 'no violation' } },
    { key: 'last', found: { outcome: 'unanswered', reason: 'timeout' } },
    { key: 'pending', found: null },
  ], 'once');
  const { path } = explain(a, s);
  a.items.push({ item: `run:${s.name}/weaker-pending`, on: s.name, supply: [{ by: 'run' }] });
  const text = markdown(a, 'p');
  assert.match(text, /waits for run:.*\/weaker-pending/);
  assert.deepEqual(text.split('\n').filter((line) => /weaker form|weakest/.test(line)), [
    '  - weaker form twice: violated: Invariant',
    '  - weaker form once: violated: Invariant',
    '  - weaker form later: no violation',
    '  - weaker form last: unanswered: timeout',
    '  - weaker form pending: not yet run',
    '  - the weakest that fails: once',
  ]);
  assert.ok(text.includes(`  - the weakest that fails: once\n  - accepted explanation (${path})`));
});

test('evidence.md §weaker distinguishes no recorded violation from no weaker forms', () => {
  const a = account();
  const s = surprise(a, base);
  assert.doesNotMatch(markdown(a), /weaker form|weakest|accepted explanation/);
  s.weaker.push({ key: 'later', found: { outcome: 'no violation' } }, { key: 'pending', found: null });
  explain(a, s);
  assert.match(markdown(a), /no run has found a violation of a weaker form/);
});

function explain(a, s) {
  const path = `models/${s.name}.explained.md`;
  const body = `| Field | Value |
| --- | --- |
| Question | ${s.question} |
| Basis | 0123456789ab |
| Verdict | model wrong |
| Level | implementation |
| Weaker | ${s.weaker.map((form) => form.key).join(', ') || 'none'} |

## Trace

The worker completes the ticket.

## Failure shape

- The ticket appears both open and complete.

## Mechanism

The phase expressions overlap.
`;
  const { explanation, reasons } = parseExplain(body);
  assert.deepEqual(reasons, []);
  a.project.files.set(path, { bytes: Buffer.from(body.replaceAll('\n', '\r\n')) });
  s.explanation = { path, ...explanation };
  return { path, body };
}

test('presentation.md §rendering keeps the accepted explanation with its model surprise as a recommendation', () => {
  const a = account();
  a.evidence.models.set('core', { key: 'core', engine: 'tlc', exists: true, model: { parts: ['p'] } });
  const s = surprise(a, 'core/phases.abcdef012345');
  s.value.found.property = 'phases';
  const { path, body } = explain(a, s);
  const text = markdown(a);
  assert.ok(text.includes(`    - accepted explanation (${path})`));
  assert.match(text, /The agent recommends `model wrong` at the implementation level/);
  const blocks = new MarkdownIt('commonmark').parse(text, {});
  assert.deepEqual(blocks.filter((b) => b.type === 'code_block' || b.type === 'fence').map((b) => b.content), [body]);
  assert.doesNotMatch(text, /weakest|weaker form/);
});
