// The public surface. Long options and project-relative IDs work in the
// checkout and in the standalone package. See spec/project.md#commands.
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { hints } from './hints.mjs';
import { directory, navigate } from '../../../library/src/navigation/index.mjs';
import { selectionOfFiles } from '../../../library/src/changes.mjs';
import { focusExperiment, focusFinding, readModel } from '../../../library/src/focus.mjs';
import { compare } from '../../../library/src/compare.mjs';
import { observe } from '../../../library/src/checks/observe.mjs';
import { generate, replay } from '../../../library/src/checks/spock.mjs';
import { definition } from '../../../library/src/definition.mjs';
import { buildGraph } from '../../../library/src/explore/graph.mjs';
import { prepare } from '../../../library/src/inputs.mjs';
import { checks, intentCommand, isCheck, nearest, ownerPath } from '../../../library/src/intent.mjs';
import { projectMap, scopeOf } from '../../../library/src/map.mjs';
import { areaPath, boundary, commandAt, createRoot, createTheory, discover, entries, read, relativeTo, requireThat as check } from '../../../library/src/project.mjs';
import { allReadings, history, reading, recorded, summary } from '../../../library/src/reading.mjs';
import { sharedReviews } from '../../../library/src/record/review.mjs';
import { runSelector, selectRun } from '../../../library/src/record/runs.mjs';
import { jsonText } from '../../../library/src/record/json.mjs';
import { accountCommands } from '../../../library/src/accounts/read.mjs';
import { accountChecks, reviewContext } from '../../../library/src/accounts/context.mjs';
import { system, systemMap } from '../../../library/src/system.mjs';
import { propose } from '../../../library/src/proposals.mjs';
import { confirm, execute, find, handoff, keepRun, link, otherLinks, related, savedRuns, unlink } from '../../../library/src/work.mjs';
import { filesUnder, FORMA_VERSION } from '../../../library/src/version.mjs';

const base = fileURLToPath(new URL('../../../base/', import.meta.url));
const forms = {
  root: [0, 1, '[TITLE]'],
  init: [1, 2, 'NAME [TITLE] [--example] [--topic TEXT] [--about ID[,ID]]'],
  areas: [0, 0, ''],
  system: [0, 1, '[ID]'],
  component: [1, 1, 'COMPONENT'],
  behaviours: [1, 1, 'COMPONENT'],
  behaviour: [1, 1, 'COMPONENT/ID [--details]'],
  claims: [1, 1, 'COMPONENT'],
  claim: [1, 1, 'COMPONENT/ID [--details]'],
  context: [1, 1, 'COMPONENT [--save]'],
  map: [0, 1, '[THEORY]'],
  view: [0, 1, '[theories|checks|subjects|files|review] [--tree] [--under PATH] [--theory THEORY] [--group NAME] [--filter TEXT]'],
  index: [0, 0, '[--rebuild]'],
  gaps: [0, 1, '[THEORY]'],
  read: [0, 2, '[THEORY [EXPERIMENT [--path N] [--step N]] [--run NAME] | THEORY --model ID | THEORY --finding ID]'],
  review: [0, 1, '[THEORY] [--strict]'],
  subject: [1, 1, 'TYPE:ID'],
  impact: [0, Infinity, '[FILE… | --base REV]'],
  trial: [1, Infinity, 'THEORY [EXPERIMENT…] [--source FILE] [--target MODEL] [--allow-exec]'],
  runs: [1, 1, 'THEORY'],
  keep: [2, 2, 'THEORY NAME --because TEXT'],
  prune: [1, 1, 'THEORY [--release NAME] [--apply PLAN]'],
  run: [1, Infinity, 'THEORY [EXPERIMENT…] --name NAME [--keep TEXT] [--allow-exec]'],
  generate: [2, 2, 'THEORY EXPERIMENT [--seed N] [--steps N]'],
  observe: [2, 3, 'THEORY EXPERIMENT [OTHER] --allow-exec [--ndjson]'],
  replay: [2, 2, 'THEORY EXPERIMENT [--run NAME] [--failure | --episode N] --allow-exec'],
  compare: [4, 4, 'THEORY EXPERIMENT THEORY EXPERIMENT [--left-run NAME] [--right-run NAME] [--left-path N] [--right-path N]'],
  find: [2, 2, 'THEORY NAME --on ID[,ID] --conclusion TEXT --because TEXT --reopen TEXT [--from THEORY#FINDING[,…] | --clear-from] [--supports REF[,REF]] [--challenges REF[,REF]] [--clear-judgements] [--replace]'],
  confirm: [3, Infinity, 'THEORY (experiment ID…|finding ID|link ID) --because TEXT [--by NAME] [--intent-root DIR]'],
  propose: [2, 2, 'THEORY FINDING --layer LAYER [--text TEXT]'],
  link: [2, 2, 'THEORY CHECK --on ID[,ID] (--because TEXT | --renew) --limits TEXT [--relies ID[,ID] | --clear-relies] [--intent-root DIR]'],
  unlink: [2, 2, 'THEORY CHECK [--intent-root DIR]'],
  checks: [0, 1, '[FILTER] [--linked | --all] [--intent-root DIR]'],
  handoff: [1, 1, 'THEORY|CHECK [--intent-root DIR]'],
  intent: [0, Infinity, '...'],
  guide: [0, 2, '[TOPIC [FLOW]]'],
  explore: [0, 0, '--json'],
  help: [0, 1, '[COMMAND]'],
  version: [0, 0, ''],
};

const general = ['project', 'area', 'json', 'help', 'version'];
const boolean = new Set(['json', 'details', 'tree', 'rebuild', 'example', 'strict', 'renew', 'failure', 'allow-exec', 'ndjson', 'replace', 'save', 'clear-judgements', 'clear-from', 'clear-relies', 'linked', 'all', 'help', 'version']);
const numbers = new Set(['seed', 'steps', 'path', 'step', 'episode', 'left-path', 'right-path']);
const choices = (spec) => [...spec.matchAll(/--([a-z-]+)/g)].map((m) => m[1]);
const commandLine = (cmd) => ('forma ' + cmd + ' ' + forms[cmd][2]).trimEnd();

export function help(cmd) {
  if (cmd) {
    check(Object.hasOwn(forms, cmd), `Unknown command ${cmd}. See forma help.`);
    const advice = cmd === 'guide' ? [
      'Read an installed guide. Choose a topic or omit it for the authoring workflow.',
      'Topics · ' + guide().topics.join(', '),
      'Choose one task with forma guide flows FLOW · ' + guide('flows').flows.join(', '),
    ] : hints[cmd];
    return [commandLine(cmd), '', ...advice, '', globalHelp].join('\n');
  }
  return [
    'Forma · Keep the engineering argument behind a software promise executable.', '',
    'Existing project    forma system or forma view',
    'Reader’s guide      forma guide using',
    'Choose a task       forma guide flows',
    'Follow a component  forma component ID',
    'Read a conclusion   forma read THEORY --finding ID',
    'Inspect a result    forma read THEORY EXPERIMENT',
    'Review an edit      forma impact FILE and forma review',
    'New independent project in an empty folder',
    '  forma root', '  forma init delivery --example', '  forma trial delivery', '',
    ...Object.keys(forms).map((name) => '  ' + commandLine(name)), '', globalHelp,
    'Write with forma guide. Review a change with forma guide using. Read with forma-explorer serve.',
    'Use forma help COMMAND for details, forma guide checks for experiment fields or forma help guide for all topics.',
  ].join('\n');
}
const globalHelp = 'Use --project DIR for the boundary, --area PATH to select one forma/ folder and --json for structured output.';

function splitIntent(args) {
  // Stop consuming global options at the Intent command. Everything after
  // that word belongs to the bundled Intent CLI, including its --json.
  let i = 0;
  while (i < args.length && args[i].startsWith('--')) {
    if (['--area', '--project', '--intent-root'].includes(args[i])) i++;
    i++;
  }
  return args[i] === 'intent' ? i : -1;
}

function parse(args) {
  const at = splitIntent(args);
  const apply = at < 0 ? args.indexOf('--apply') : -1;
  if (apply >= 0) check(args[apply + 1] && !args[apply + 1].startsWith('--'),
    'Use --apply PLAN from a fresh preview. Run the same prune command without --apply first.');
  const known = new Set([...general, ...Object.values(forms).flatMap((f) => choices(f[2]))]);
  const options = Object.fromEntries([...known].map((k) => [k, { type: boolean.has(k) ? 'boolean' : 'string' }]));
  const { positionals, values, tokens } = parseArgs({ args: at < 0 ? args : args.slice(0, at + 1), options, allowPositionals: true, tokens: true });
  const [name, ...params] = positionals;
  const cmd = values.version ? 'version' : values.help || !name ? 'help' : name;
  check(Object.hasOwn(forms, cmd), `Unknown command “${cmd}”. See forma help.`);
  if (values.help && name) return { cmd, args: [name], options: { json: values.json } };
  const [min, max, form] = forms[cmd];
  check(params.length >= min && params.length <= max, 'Use ' + commandLine(cmd));
  const seen = new Set();
  for (const token of tokens) {
    if (token.kind !== 'option') continue;
    check(!seen.has(token.name), 'Repeated option --' + token.name);
    seen.add(token.name);
    check(general.includes(token.name) || choices(form).includes(token.name) || (cmd === 'intent' && token.name === 'intent-root'),
      `Unexpected --${token.name}. Use ${commandLine(cmd)}`);
  }
  const parsed = {};
  for (const [key, raw] of Object.entries(values)) {
    let value = raw;
    check(typeof raw !== 'string' || raw.trim(), `--${key} needs a value.`);
    if (['run', 'left-run', 'right-run', 'release'].includes(key)) runSelector(raw);
    if (numbers.has(key)) {
      check(/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) && (key === 'seed' || Number(raw) > 0), `Invalid --${key} number.`);
      value = Number(raw);
    }
    if (['on', 'relies', 'from', 'about', 'supports', 'challenges'].includes(key)) value = raw.split(',').map((s) => s.trim());
    parsed[key.replace(/-([a-z])/g, (_, x) => x.toUpperCase())] = value;
  }
  return { cmd, args: at < 0 ? params : args.slice(at + 1), options: parsed };
}

function init(project, name, title, { example, topic, about }) {
  const files = {};
  let doc = { format: 3, title: title ?? name };
  if (example) {
    const starter = join(base, 'starter');
    for (const file of filesUnder(starter)) files[file] = read(starter, file);
    doc = JSON.parse(files['theory.json']);
    if (title) doc.title = title;
  }
  if (topic) doc.topic = topic;
  if (about) doc.about = about;
  definition(doc);
  if (about) system(project).resolve(about);
  files['theory.json'] = jsonText(doc);
  return createTheory(project, name, files);
}

function guide(name = 'operating', flow) {
  const topic = name === 'README' ? 'base' : name;
  const documents = new Map([['operating', '../spec/OPERATING.md'], ['using', '../spec/USING.md'], ['base', 'README.md']]);
  for (const item of entries(base)) {
    if (item.isFile() && item.name.endsWith('.md') && item.name !== 'README.md') documents.set(item.name.slice(0, -3), item.name);
  }
  for (const page of ['SPEC', 'system', 'accounts', 'checks', 'evidence', 'project', 'map', 'reader']) {
    documents.set(page.toLowerCase(), '../spec/' + page + '.md');
  }
  const topics = [...documents.keys()];
  check(documents.has(topic), `Choose a guide topic — ${topics.join(', ')}.`);
  check(flow === undefined || topic === 'flows', 'Only forma guide flows accepts a second name.');
  if (topic === 'flows') {
    const flows = entries(join(base, 'flows')).filter((f) => f.isFile() && f.name.endsWith('.md')).map((f) => f.name.slice(0, -3));
    check(flow === undefined || flows.includes(flow), 'Choose a flow — ' + flows.join(', ') + '.');
    const file = flow ? join('flows', flow + '.md') : documents.get(topic);
    return { topic, topics, flows, ...(flow && { flow }), text: readFileSync(join(base, file), 'utf8') };
  }
  return { topic, topics, text: readFileSync(join(base, documents.get(topic)), 'utf8') };
}

async function action(cmd, args, o, cwd, selection) {
  const [name, q, other, right] = args;
  if (cmd === 'help') return { text: help(name) };
  if (cmd === 'version') return { version: FORMA_VERSION };
  if (cmd === 'guide') return guide(name, q);
  if (cmd === 'root') {
    check(!o.area, 'A root owns its areas. Use --project DIR to choose a project directory.');
    return createRoot(boundary(cwd, o.project ?? '.'), name);
  }
  const root = boundary(cwd, o.project);
  if (cmd === 'explore') return buildGraph(root, o.area);
  const from = o.project ? root : realpathSync(cwd);
  const local = relativeTo(root, from);
  if (cmd === 'init' && !o.area && local !== '.') {
    const parts = local.split('/');
    const inside = parts.indexOf('forma');
    o.area = inside < 0 ? local + '/forma' : parts.slice(0, inside + 1).join('/');
  }
  const owner = o.area ? dirname(areaPath(root, o.area)) : from;
  if (cmd === 'intent') return { exit: await intentCommand(ownerPath({ root }, o.intentRoot ?? nearest({ root }, owner)), args) };
  const project = discover(root, o.area);
  // CLI suggestions run where the user invoked Forma. A portable
  // Explorer reading instead supplies commands from the project root.
  const projectPath = relativeTo(realpathSync(cwd), root);
  selection.invocation = project.invocation = !o.project && projectPath === '.' ? 'forma' : commandAt(projectPath);
  selection.namesInAreas = project.namesInAreas;
  if (cmd === 'areas') {
    const { warnings } = project.view;
    const areas = project.areas.filter((a) => !o.area || a === o.area).map((area) =>
      ({ area, theories: project.selection.filter((entry) => entry.area === area).map((entry) => entry.key) }));
    return { root, areas, ...(warnings && { warnings }) };
  }
  if (cmd === 'init') {
    const created = init(project, name, q, o);
    const sameName = [...project.theories.values()].filter((t) => t.name === name).map((t) => t.key);
    return { ...created, root, ...(o.area && o.area !== 'forma' && { sharedArea: o.area }),
      ...(sameName.length && { sameName }) };
  }
  // Records keep a local name so an area can move. A confirmation needs
  // the full address used in this project, including a selected --area.
  const choose = () => {
    const t = project.select(name);
    selection.theory = t.key;
    return t;
  };
  if (cmd === 'read' && (o.path || o.step)) check(name && q, 'Use --path and --step with read THEORY EXPERIMENT.');
  if (cmd === 'read' && name) {
    if (o.model) {
      check(!o.finding && !q && !o.run, 'Use --model alone with a theory.');
      const theory = choose();
      return readModel(projectMap(project, allReadings(project)), theory.key, o.model);
    }
    check(!o.finding || (!q && !o.run), 'A finding already selects its evidence. Omit EXPERIMENT and --run.');
    if (o.finding) return focusFinding(reading(project, choose()), o.finding);
    if (q) return focusExperiment(project, choose(), q, o.run, o);
    if (!o.run) return reading(project, choose());
    const run = selectRun(history(choose()), o.run);
    check(run, `No run ${o.run} for ${name}.`);
    return run;
  }
  if (cmd === 'keep') return keepRun(choose(), q, o.because);
  if (cmd === 'runs' || cmd === 'prune') {
    const selection = savedRuns(project, choose(), o);
    if (cmd === 'prune') return selection;
    const { theory, retained, unmatched } = selection;
    return { theory, retained, ...(unmatched && { unmatched }) };
  }
  if (cmd === 'run' || cmd === 'trial') {
    check(args.length === 2 || !(o.source || o.target), 'Choose one experiment for the trial variation.');
    const variation = { target: o.target, source: o.source ? read(root, o.source, 4 * 1024 * 1024) : undefined };
    return execute(project, choose(), args.slice(1), { trial: cmd === 'trial', variation, name: o.name, keep: o.keep, allowExec: o.allowExec });
  }
  if (cmd === 'generate') return generate(root, prepare(project, choose(), q), o.seed ?? 0, o.steps ?? 20);
  if (cmd === 'observe') return observe(project, choose(), args.slice(1), o);
  if (cmd === 'replay') {
    const t = choose();
    const saved = recorded(project, t, q, o.run);
    check(!(o.episode && o.failure), 'Choose --episode or --failure.');
    const episode = o.failure ? saved.answer.failureEpisode : o.episode;
    check(!o.failure || episode, 'This answer has no recorded failing seed.');
    return { theory: t.key, experiment: q, run: saved.run, selectedBy: o.run ? 'explicit' : 'reading', ...(episode && { episode }),
      ...await replay(root, t.owner, prepare(project, t, q), saved.answer, o.allowExec, episode) };
  }
  if (cmd === 'compare') {
    const a = choose(), b = project.select(other);
    return compare(a.key, recorded(project, a, q, o.leftRun, '--left-run'),
      b.key, recorded(project, b, right, o.rightRun, '--right-run'), o);
  }
  if (cmd === 'confirm') return confirm(project, choose(), q, args.slice(2), o);
  if (cmd === 'find') return find(project, choose(), q, o);
  if (cmd === 'propose') return propose(reading(project, choose()), q, o);
  if (cmd === 'link') {
    const { record, change } = link(project, choose(), q, o);
    selection.linkChange = change;
    return record;
  }
  if (cmd === 'unlink') return unlink(choose(), q, o.intentRoot);
  if (cmd === 'handoff' && !isCheck(name)) return handoff(project, name);
  if (cmd === 'view') {
    if (!name && !o.tree && !o.filter && !o.group && !o.theory) selection.browse = o.under ? 'branch' : 'views';
    return navigate(project, { page: name, under: o.under, tree: o.tree, theory: o.theory, group: o.group, filter: o.filter });
  }
  if (cmd === 'index') {
    check(!o.area, 'The index covers the whole project. Omit --area.');
    return navigate(project, { kind: 'index', rebuild: o.rebuild });
  }
  if (accountCommands.includes(cmd)) {
    if (o.details) selection.details = true;
    return navigate(project, { kind: cmd, id: name });
  }
  if (cmd === 'context') return reviewContext(project, system(project), name, o.save);
  if (cmd === 'system') return navigate(project, { kind: 'system', id: name });
  if (cmd === 'map' && !name) return directory(project).map;
  if (cmd === 'subject') return navigate(project, { kind: 'subject', subject: name });
  if (cmd === 'impact') {
    const selection = selectionOfFiles(project, from, args, o.base);
    return { ...scopeOf(project), ...selection, ...(args.length === 1 && { path: selection.files[0] }),
      ...navigate(project, { kind: 'impact', paths: selection.files }) };
  }
  const { theories, issues } = ['map', 'review', 'gaps'].includes(cmd) && name ? { theories: [reading(project, choose())], issues: [] } : allReadings(project);
  if (cmd === 'map') return projectMap(project, { theories, issues }, name && theories[0].key);
  if (cmd === 'gaps') {
    const result = { ...scopeOf(project, name && theories[0].key), issues, theories: theories.length,
      gaps: theories.flatMap((t) => t.gaps.map((v) => ({ theory: t.key, ...v }))) };
    // A missing or omitted theory might be the only one about a
    // participant. Never infer absence from an incomplete selection.
    if (!name && !project.area && !issues.length) {
      const { participants, interactions } = systemMap(project, theories);
      const outside = [...participants, ...interactions].filter((p) => !p.theories.length)
        .map((p) => ({ id: p.id, kind: p.kind ?? 'interaction', title: p.name ?? p.title }));
      if (outside.length) result.outside = outside;
    }
    return result;
  }
  if (cmd === 'review') {
    selection.gaps = theories.reduce((n, t) => n + t.gaps.length, 0);
    selection.area = o.area;
    const shared = theories.flatMap(sharedReviews);
    return { theories: theories.length, work: [...issues, ...theories.flatMap((t) => t.review)],
      ...(shared.length && { shared }) };
  }
  if (cmd === 'read') {
    check(!o.run && !o.finding && !o.model, 'Choose a theory with --run, --model or --finding.');
    return { theories: theories.map(summary), issues };
  }
  const intentRoot = o.intentRoot ?? nearest(project, owner);
  if (cmd === 'handoff') return { ...handoff(project, name, intentRoot, theories), issues };
  check(!(o.linked && o.all), 'Choose --linked or --all.');
  if (!o.linked && !o.all && !name) {
    selection.browse = 'checks';
    selection.area = o.area;
  }
  const refs = accountChecks(system(project).accounts, intentRoot, project.area);
  const items = checks(project, intentRoot, name).map((c) => ({ ...c, links: related(theories, c.check.id, intentRoot),
    ...(refs.has(c.check.id) && { accounts: refs.get(c.check.id) }) }));
  return { root: intentRoot, checks: items.filter((c) => !o.linked || c.links.length),
    otherLinks: otherLinks(theories, intentRoot, new Set(items.map((c) => c.check.id))), issues };
}

export async function command(argv, cwd = process.cwd()) {
  const { cmd, args, options } = parse(argv);
  const selection = {};
  const result = await action(cmd, args, options, cwd, selection);
  const exit = cmd === 'intent' ? result.exit : cmd === 'review' && options.strict && (!result.theories || result.work.length) ? 1 : 0;
  return { result, cmd, selection, json: !!options.json || cmd === 'explore', exit };
}
