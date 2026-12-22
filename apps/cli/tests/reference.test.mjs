import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { intentChanges } from '../../../library/src/intent.mjs';
import { contrary, cutBy, exact, fair, origins, partial, prediction, reached, restriction, settling, standing, surprise, tally } from '../../../library/src/wording.mjs';
import { help } from '../src/commands.mjs';
import { guide } from '../src/guides.mjs';
import { print } from '../src/print.mjs';

const page = readFileSync(join(import.meta.dirname, '../../../docs/reference/commands.md'), 'utf8');
// Help opens with a short route for newcomers. The list of forms follows.
const forms = [...help().slice(help().indexOf('  forma root [TITLE]')).matchAll(/^ {2}(forma (\w+).*)$/gm)]
  .map(([, form, name]) => ({ form: form.trimEnd(), name }));
const options = (text) => [...text.matchAll(/--[a-z-]+/g)].map((m) => m[0]);

// The program defines the forms. Name every difference in either
// direction, so an undocumented option and an invented one both show.
function differences(text) {
  const found = [], seen = new Map();
  for (const section of text.split(/^### /m).slice(1)) {
    const title = section.slice(0, section.indexOf('\n'));
    const body = section.split(/^## /m)[0];
    const shown = [...body.matchAll(/^```text\n([\s\S]*?)^```$/gm)].flatMap((m) => m[1].trim().split('\n'));
    for (const form of shown) seen.set(form, (seen.get(form) ?? 0) + 1);
    // A heading names exactly the commands beneath it.
    const names = shown.map((form) => form.split(' ')[1]);
    const titled = title.replace(/,| and/g, '').split(' ');
    if (names.join() !== titled.join()) found.push(title + ' · shows ' + names.join(', '));
    const rows = [...body.matchAll(/^\| (`--.*?) \| .+ \|$/gm)].flatMap((m) => options(m[1]));
    const used = [...new Set(shown.flatMap(options))];
    for (const name of new Set([...used, ...rows])) {
      const count = rows.filter((row) => row === name).length;
      if (!used.includes(name)) found.push(title + ' · has no option ' + name);
      else if (count !== 1) found.push(title + ' · explains ' + name + ' ' + count + ' times');
    }
  }
  for (const { form } of forms) if (seen.get(form) !== 1) found.push('missing or repeated · ' + form);
  for (const form of seen.keys()) if (!forms.some((f) => f.form === form)) found.push('not a command · ' + form);
  const table = text.split('| Purpose | Commands |')[1].split('\n\n')[0];
  const listed = [...table.matchAll(/`([a-z]+)`/g)].map((m) => m[1]);
  for (const { name } of forms) if (listed.filter((v) => v === name).length !== 1) found.push('not listed once · ' + name);
  return found;
}

test('the reference explains every command and option once, and nothing the program lacks', () => {
  assert.ok(forms.length > 35);
  assert.deepEqual(differences(page), []);
});

test('an omitted, invented or outdated entry is named', () => {
  const edit = (from, to) => {
    assert.ok(page.includes(from), from);
    return differences(page.replace(from, to));
  };
  assert.deepEqual(edit('| `--rebuild` | Builds the index again from the project files. |\n', ''), ['index · explains --rebuild 0 times']);
  assert.deepEqual(edit('| `--rebuild` |', '| `--rebuild`, `--quiet` |'), ['index · has no option --quiet']);
  assert.deepEqual(edit('forma areas\n', 'forma areas [NAME]\n'), ['missing or repeated · forma areas', 'not a command · forma areas [NAME]']);
  assert.deepEqual(edit('`review`, `gaps`, `impact`', '`review`, `gaps`'), ['not listed once · impact']);
  assert.deepEqual(edit('### keep\n', '### retain\n'), ['retain · shows keep']);
});

test('no line of help asks a question or stops to give an example', () => {
  for (const { name } of [{}, ...forms]) {
    const text = help(name);
    assert.doesNotMatch(text, /\?(?:\s|$)|\b(?:for example|for instance|such as|e\.g\.)/im, name ?? 'help');
  }
});

test('help offers an area only where a command takes one', () => {
  const offers = [...forms.map(({ name }) => name)].filter((name) => !help(name).includes('--area PATH to select one forma/ folder'));
  assert.deepEqual(offers.sort(), ['index', 'root']);
});

test('the word list defines every word that a reading can print', () => {
  const words = readFileSync(join(import.meta.dirname, '../../../docs/reference/words.md'), 'utf8');
  const says = (text) => assert.ok(words.includes(text), 'No entry for ' + text);
  // Take the phrases from the program, so that a new one needs an entry.
  for (const kind of ['assumption', 'state constraint', 'step constraint', 'symmetry', 'terminal state']) says(restriction({ kind, name: '…' }));
  says(restriction({ kind: 'assumption', name: '…', unmet: true }));
  says(cutBy([{ kind: 'state constraint', name: '…' }]));
  for (const row of [{}, { undecided: true }, { elsewhere: ['…'] }]) says(exact(row));
  for (const kind of ['weak', 'strong']) says(fair({ kind, action: '' }).split(' ').slice(1, 3).join(' '));
  for (const kind of ['witness', 'fault']) for (const outcome of [undefined, 'inconclusive']) says(reached({ control: { kind, name: '…' }, outcome }));
  const run = { run: '…', outcome: '…', expected: '…' };
  for (const text of [contrary(run), surprise(run), partial]) says(text.split('.')[0]);
  says(settling({ at: '', changes: [], because: '' }).split('  ')[0]);
  for (const name of Object.values(origins)) says(name);
  says(prediction({ expect: 'diverges' })); says(prediction({}));
  const position = (relationship, state = 'current') => standing([{ relationship, state }]);
  for (const text of [standing([]), position('supports'), position('challenges'), position('supports', 'reopen')]) says(text);
  const gaps = ['fault', 'control', 'assumption', 'property', 'boundary', 'check', 'conformance', 'refinement'].map((kind) => ({ kind }));
  const counts = tally({ gaps, unexamined: [{ kind: 'assumption' }], circular: [[]], outside: [{}] });
  assert.equal(counts.length, gaps.length + 3);
  for (const text of counts) says(text);
  // These sets have one home each in the source. Read them there.
  const source = (path) => readFileSync(join(import.meta.dirname, '../../../library/src', path), 'utf8');
  const quoted = (path, pattern) => [...source(path).matchAll(pattern)].map((m) => m[1]);
  const kinds = [...quoted('checks/obligations.mjs', /return '([a-z ·]+)';/g), ...quoted('checks/obligations.mjs', /'(invariant|inductive|step property)'/g)];
  const labels = /const labels = \{([\s\S]*?)\};/.exec(source('inputs.mjs'))[1];
  const reasons = [...[...labels.matchAll(/: '([^']+)'/g)].map((m) => m[1]), ...quoted('inputs.mjs', /'(dependency order|source|system|component|experiment)'[\]);]/g)];
  const roles = /\['existing'[^\]]+\]/.exec(source('definition.mjs'))[0].match(/[a-z]+/g);
  assert.ok(kinds.length > 8 && reasons.length > 14 && roles.length === 5);
  const states = ['current', 'review', 'stale', 'unexpected', 'unanswered', 'blocked', 'reopen', 'open'];
  const outcomes = ['no-counterexample', 'counterexample', 'witness', 'proved', 'matches', 'diverges', 'inconclusive'];
  // Change every part of a Check, and the program names each of them.
  const context = (word) => ({ check: { claim: word, appliedBy: word }, section: { prose: word }, owner: { title: word },
    method: word, tests: [word], records: [word] });
  const links = intentChanges(context('one'), context('other'));
  assert.equal(links.length, 6);
  for (const word of [...kinds, ...reasons, ...links, ...roles, ...states, ...outcomes]) says('`' + word + '`');
});

// A label stands at the start of a line, before the first separator, or
// alone above a list. A sentence says what it means.
function labels(text) {
  const before = text.matchAll(/['`](?:\\n)?\s*([A-Z][A-Za-z ,]*?)(?: · |(?=' \+ \(?[\w.!]+[^,\n]*?' · '))/g);
  const above = text.matchAll(/(?:\['', |group\([^'\n]*|listed\()'([A-Z][^'.]*?)(?: · )?'/g);
  return [...new Set([...before, ...above].map((m) => m[1].trim()))];
}

test('every label that a command prints stands in the word list, unless it only leads to another command', () => {
  const root = join(import.meta.dirname, '../../..'), words = readFileSync(join(root, 'docs/reference/words.md'), 'utf8');
  const printed = new Set(['print', 'accounts', 'meaning', 'summary', 'history', 'directory']
    .flatMap((name) => labels(readFileSync(join(root, 'apps/cli/src', name + '.mjs'), 'utf8'))));
  // One row of the list is about these. What follows them is a command.
  const ways = ['All paths', 'Branches', 'Directly here', 'Entire collection', 'Follow a participant or interaction', 'Follow one experiment', 'Inspect',
    'Inspect the disagreement', 'Interactions and files', 'Linked Checks', 'List this selection', 'Open a branch', 'Other paths', 'Program today',
    'Read the scope and limits', 'Read what is there', 'Selected history', 'Start with', 'Try it', 'Views', 'Write a first model'];
  // These name what they stand over, or begin a sentence.
  const plain = ['Assumptions that no experiment relies on', 'Check the boundary', 'Claim at linking', 'Interactions', 'Intent Checks',
    'Links at other collections with the same IDs', 'No finding takes a position on this', 'Project', 'Shared area', 'Transitions', 'Trial'];
  assert.ok(printed.size > 110, String(printed.size));
  const without = [...printed].filter((label) => !words.includes(label));
  assert.deepEqual(without.sort(), [...ways, ...plain].sort());
  assert.deepEqual(labels("['', 'Cited by · ' + id, '  Limit · ' + text, 'No answer.', 'Path ' + n + ' · ' + label]"), ['Cited by', 'Limit', 'Path']);
});

test('a list marks a search that saw less than it seems, and no other', () => {
  const marked = (kind, more) => cutBy([{ kind, name: 'State::small', ...more }]);
  for (const kind of ['assumption', 'state constraint', 'step constraint']) assert.equal(marked(kind), 'restricted by State::small', kind);
  // These take nothing away from what the search says about a property.
  for (const kind of ['symmetry', 'terminal state']) assert.equal(marked(kind), undefined, kind);
  assert.equal(marked('assumption', { unmet: true }), undefined);
  assert.equal(cutBy([{ kind: 'symmetry', name: 'Client' }, { kind: 'assumption', name: 'enough' }, { kind: 'step constraint', name: 'brief' }]),
    'restricted by enough, brief');
  assert.equal(cutBy(), undefined);
});

test('the list of guides names every page that ships, and a printed page leads to the next one', () => {
  const { topics, shelves } = guide();
  assert.deepEqual(shelves.flatMap((s) => s.topics.map((v) => v.topic)), topics);
  const base = readdirSync(join(import.meta.dirname, '../../../base')).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3));
  assert.deepEqual(base.filter((name) => !topics.includes(name)), []);
  const printed = [...topics.map((topic) => guide(topic)), ...guide('flows').flows.map((flow) => guide('flows', flow))];
  for (const page of printed) {
    assert.ok(page.text.startsWith('# '), page.topic);
    // A target without a command is printed as a path. It has to be a file
    // the package carries, or somebody without the source reads a dead end.
    for (const [, path] of print('guide', page).matchAll(/ \(([\w.-]+(?:\/[\w.-]+)*\.(?:md|json|spock|mjs))\)/g)) {
      assert.match(path, /^(?:base|spec)\/|^library\/README\.md$|^SECURITY\.md$/, (page.flow ?? page.topic) + ' leads to ' + path);
    }
  }
  // A link can name the command itself. Nobody needs it twice.
  for (const page of printed) assert.doesNotMatch(print('guide', page), /`(forma guide [a-z -]+)` \(\1\)/, page.topic);
  // The starter is in the reader's own project, under another path.
  for (const page of printed) assert.doesNotMatch(print('guide', page), /\(base\/starter/, page.topic);
  assert.match(print('guide', guide('agent')), /choose from `forma guide flows` instead/);
  const text = print('guide', guide('using'));
  assert.doesNotMatch(text, /\]\(/);
  assert.match(text, /theory \(forma guide spec\)/);
  assert.match(print('guide', guide('flows')), /discovery \(forma guide flows discovery\)/);
  assert.match(print('guide', guide()), /Learn\n  first +Run a small model/);
});
