// The pages that ship with the command, in the order somebody meets them.
// A name says little on its own, so each has a line about its use.
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireThat as check } from '../../../library/src/project.mjs';

const page = (path) => readFileSync(fileURLToPath(new URL('../../../' + path, import.meta.url)), 'utf8');
const shelves = [
  ['Learn', [
    ['first', 'docs/tutorials/first-theory.md', 'Run a small model, break it and keep a conclusion'],
    ['first-model', 'docs/tutorials/first-model.md', 'Write a small model yourself, line by line'],
    ['words', 'docs/reference/words.md', 'What each word in the output means'],
  ]],
  ['Work in a project', [
    ['using', 'spec/USING.md', 'See what a project already knows before you change it'],
    ['operating', 'spec/OPERATING.md', 'Write a theory, from the doubt to the conclusion'],
    ['change', 'base/change.md', 'Decide what an edit does to an old conclusion'],
    ['agent', 'base/agent.md', 'Work as an agent, or give one an assignment'],
    ['flows', 'base/flows.md', 'One bounded task at a time, with forma guide flows FLOW'],
    ['recover', 'docs/how-to/recover.md', 'Get past a refusal, a merge or a damaged file'],
  ]],
  ['Judge an argument', [
    ['base', 'base/README.md', 'Four judgements behind every investigation'],
    ['model', 'base/model.md', 'Write a property that can fail, and read the answer'],
    ['investigate', 'base/investigate.md', 'Choose between explanations that fit the same events'],
    ['observe', 'base/observe.md', 'Judge a change in what a program sends'],
    ['implementation', 'base/implementation.md', 'Compare a model with a running program'],
    ['refinement', 'base/refinement.md', 'Ask whether a design keeps a simpler promise'],
    ['deadline', 'base/deadline.md', 'Ask whether something finishes in time'],
    ['intent', 'base/intent.md', 'Move between a commitment and a property'],
    ['navigation', 'base/navigation.md', 'Give a project its boundary and its ways in'],
  ]],
  ['Look up a rule', [
    ['spec', 'spec/SPEC.md', 'The parts of a project and how they relate'],
    ['system', 'spec/system.md', 'Participants, interactions and their files'],
    ['accounts', 'spec/accounts.md', 'Behaviours, properties and assumptions of a component'],
    ['checks', 'spec/checks.md', 'Theories, models and experiments, with every JSON field'],
    ['evidence', 'spec/evidence.md', 'Outcomes, runs, findings and reviews'],
    ['map', 'spec/map.md', 'Maps, gaps and focused readings'],
    ['project', 'spec/project.md', 'Boundaries, paths and commands'],
    ['reader', 'spec/reader.md', 'The Explorer'],
    ['toolchain', 'docs/reference/toolchain.md', 'Spock and Z3, their installer and the limits of one run'],
  ]],
];
const flows = ['discovery', 'formalisation', 'analysis', 'refinement', 'conformance', 'change'];
const topics = new Map(shelves.flatMap(([, rows]) => rows.map(([topic, path]) => [topic, path])));

export function guide(topic, flow) {
  const names = [...topics.keys()];
  if (topic === undefined) return { topics: names, shelves: shelves.map(([name, rows]) =>
    ({ name, topics: rows.map(([topic, , about]) => ({ topic, about })) })) };
  check(topics.has(topic), `Choose a guide topic — ${names.join(', ')}.`);
  check(flow === undefined || topic === 'flows', 'Only forma guide flows accepts a second name.');
  check(flow === undefined || flows.includes(flow), 'Choose a flow — ' + flows.join(', ') + '.');
  return { topic, topics: names, ...(topic === 'flows' && { flows }), ...(flow && { flow }),
    text: page(flow ? 'base/flows/' + flow + '.md' : topics.get(topic)) };
}

// A link inside a printed page leads nowhere. Name the command that prints
// its target, or the file in the package when no command does. The starter is
// in the reader's own project, where every file has another path.
function command(path) {
  const flow = /^base\/flows\/([a-z]+)\.md$/.exec(path)?.[1];
  if (flow) return 'forma guide flows ' + flow;
  const [topic] = [...topics].find(([, file]) => file === path) ?? [];
  return topic && 'forma guide ' + topic;
}

function readable({ topic, flow, text }) {
  const from = posix.dirname(flow ? 'base/flows/' + flow : topics.get(topic));
  return text.replace(/\[([^\]\[]+)\]\(([^)\s]+)\)/g, (link, words, target) => {
    if (target.startsWith('#')) return words;
    if (/^[a-z]+:/.test(target)) return words + ' (' + target + ')';
    const path = posix.join(from, target.split('#')[0]), place = command(path) ?? path;
    return words === '`' + place + '`' || place.startsWith('base/starter/') ? words : words + ' (' + place + ')';
  });
}

export function guideText(result) {
  if (result.text) return readable(result).trimEnd();
  const width = Math.max(...result.topics.map((topic) => topic.length));
  return ['Guides · forma guide TOPIC', ...result.shelves.flatMap(({ name, topics }) => ['', name,
    ...topics.map(({ topic, about }) => '  ' + topic.padEnd(width) + '  ' + about)])].join('\n');
}
