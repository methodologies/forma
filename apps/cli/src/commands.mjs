// The public surface. Long options and project-relative IDs work in the
// checkout and in the standalone package. See spec/project.md#commands.
import { realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { guide } from './guides.mjs';
import { hints } from './hints.mjs';
import { directory, navigate } from '../../../library/src/navigation/index.mjs';
import { selectionOfFiles } from '../../../library/src/changes.mjs';
import { focusExperiment, focusFinding, readModel } from '../../../library/src/focus.mjs';
import { compare } from '../../../library/src/compare.mjs';
import { observe } from '../../../library/src/checks/observe.mjs';
import { generate, replay } from '../../../library/src/checks/spock.mjs';
import { definition } from '../../../library/src/definition.mjs';
import { buildGraph } from '../../../library/src/explore/graph.mjs';
import { allGaps, reliance } from '../../../library/src/gaps.mjs';
import { prepare } from '../../../library/src/inputs.mjs';
import { checks, intentCommand, isCheck, nearest, ownerPath } from '../../../library/src/intent.mjs';
import { FORMAT } from '../../../library/src/layout.mjs';
import { closedOf, isWhole, projectMap, scopeOf } from '../../../library/src/map.mjs';
import { areaPath, boundary, commandAt, createRoot, createTheory, discover, read, relativeTo, requireThat as check, shellArgument } from '../../../library/src/project.mjs';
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
  behaviours: [0, 1, '[COMPONENT]'],
  properties: [0, 1, '[COMPONENT]'],
  assumptions: [0, 1, '[COMPONENT]'],
  behaviour: [1, 1, 'COMPONENT/ID [--details]'],
  property: [1, 1, 'COMPONENT/ID [--details]'],
  assumption: [1, 1, 'COMPONENT/ID [--details]'],
  context: [1, 1, 'COMPONENT [--save]'],
  map: [0, 1, '[THEORY]'],
  view: [0, 1, '[theories|checks|subjects|files|review] [--tree] [--under PATH] [--theory THEORY] [--group NAME] [--filter TEXT]'],
  index: [0, 0, '[--rebuild]'],
  gaps: [0, 1, '[THEORY]'],
  read: [0, 2, '[THEORY [EXPERIMENT [--path N] [--step N]] [--run NAME] | THEORY --model ID | THEORY --finding ID]'],
  review: [0, 1, '[THEORY] [--strict]'],
  subject: [1, 1, 'TYPE:ID'],
  impact: [0, Infinity, '[FILE… | --base REV]'],
  trial: [1, Infinity, 'THEORY [EXPERIMENT…] [--source FILE] [--target MODEL] [--allow-exec] [--strict]'],
  runs: [1, 1, 'THEORY'],
  keep: [2, 2, 'THEORY NAME --because TEXT'],
  prune: [1, 1, 'THEORY [--release NAME] [--apply PLAN]'],
  run: [1, Infinity, 'THEORY [EXPERIMENT…] --name NAME [--keep TEXT] [--allow-exec] [--strict]'],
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
      'Read an installed guide. Omit TOPIC for the list, with a line about each.',
      'Topics · ' + guide().topics.join(', '),
      'Choose one task with forma guide flows FLOW · ' + guide('flows').flows.join(', '),
    ] : hints[cmd];
    return [commandLine(cmd), '', ...advice, '', globalHelp(['root', 'index'].includes(cmd))].join('\n');
  }
  return [
    'Forma · Keep the engineering argument behind a software promise executable.', '',
    'First time          forma guide first',
    'Every guide         forma guide',
    'Words in the output forma guide words',
    'Existing project    forma system or forma view',
    'Before an edit      forma guide using',
    'One bounded task    forma guide flows',
    'Follow a component  forma component ID',
    'What must be true   forma properties and forma assumptions',
    'Read a conclusion   forma read THEORY --finding ID',
    'Inspect a result    forma read THEORY EXPERIMENT',
    'Review an edit      forma impact FILE and forma review',
    'A model to try      forma init delivery --example, then forma trial delivery', '',
    ...Object.keys(forms).map((name) => '  ' + commandLine(name)), '', globalHelp(),
    'Use forma help COMMAND for details.', '',
    'Spock is the tool that searches a model. Install it with forma-toolchain, which forma guide toolchain explains. Reading saved results needs neither.',
    'Intent is a separate tool that records what a team has promised. A Check is one statement of such a promise that an observation can refute.',
    'forma-explorer serve, installed beside this command, opens the same files in a browser.',
    'A reading keeps a disposable index in forma/.index, which Git ignores. Set FORMA_INDEX=off to write nothing.',
  ].join('\n');
}
// A project has one root and one index, whatever its areas.
const globalHelp = (whole) => 'Use --project DIR for the boundary' + (whole ? '' : ', --area PATH to select one forma/ folder') + ' and --json for structured output.';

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
  let doc = { format: FORMAT, title: title ?? name };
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

// A missing or omitted theory might be the only one about a participant.
// Never infer absence from an incomplete selection.
function leftOpen(project, theories, whole) {
  const gaps = allGaps(theories);
  if (!whole) return { gaps };
  const { participants, interactions, accounts } = systemMap(project, theories);
  const outside = [...participants, ...interactions].filter((p) => !p.theories.length)
    .map((p) => ({ id: p.id, kind: p.kind ?? 'interaction', title: p.name ?? p.title }));
  return { gaps, ...(outside.length && { outside }), ...reliance(accounts) };
}

async function action(cmd, args, o, cwd, selection) {
  const [name, q, other, right] = args;
  if (cmd === 'help') return { text: help(name) };
  if (cmd === 'version') return { version: FORMA_VERSION };
  if (cmd === 'guide') return guide(name, q);
  // A new root begins here. Every other command looks for one above it.
  const root = selection.root = boundary(cwd, o.project ?? (cmd === 'root' ? '.' : undefined));
  if (cmd === 'root') {
    check(!o.area, 'A root owns its areas. Use --project DIR to choose a project directory.');
    return createRoot(root, name);
  }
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
    return { root, areas, ...closedOf(project), ...(warnings && { warnings }) };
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
      return { ...readModel(projectMap(project, allReadings(project)), theory.key, o.model), ...scopeOf(project, undefined, 'read ' + name + ' --model ' + o.model) };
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
    const variation = { target: o.target, source: o.source ? read(root, o.source, 4 * 1024 * 1024) : undefined };
    const theory = choose();
    const result = await execute(project, theory, args.slice(1), { trial: cmd === 'trial', variation, name: o.name, keep: o.keep, allowExec: o.allowExec });
    if (cmd === 'trial') return result;
    // The author has just seen these answers. Name what they contradict and
    // what they leave open while the model is still in mind.
    const { record, repeats } = result;
    const saved = new Set(record.answers.map((a) => a.id));
    const used = new Set(record.answers.flatMap((a) => a.input.subjects.map((s) => s.theory + '#' + s.id)));
    selection.repeats = repeats;
    selection.open = { gaps: reading(project, theory).gaps.filter((g) => ['fault', 'control'].includes(g.kind) ? saved.has(g.id) :
      g.kind === 'assumption' && used.has((g.owner ?? theory.key) + '#' + g.id)) };
    selection.area = o.area;
    return record;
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
  if (cmd === 'find') {
    const { record, change } = find(project, choose(), q, o);
    selection.findingChange = change;
    return record;
  }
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
    // Files that Git named have to be asked for from Git again.
    const again = args.length ? undefined : [cmd, ...(o.base ? ['--base', shellArgument(o.base)] : [])].join(' ');
    return { ...selection, ...(args.length === 1 && { path: selection.files[0] }), ...navigate(project, { kind: 'impact', paths: selection.files, again }) };
  }
  const { theories, issues } = ['map', 'review', 'gaps'].includes(cmd) && name ? { theories: [reading(project, choose())], issues: [] } : allReadings(project);
  const whole = isWhole(project, name, { theories, issues }), closed = closedOf(project);
  if (cmd === 'map') return projectMap(project, { theories, issues }, name && theories[0].key);
  if (cmd === 'gaps') return { ...scopeOf(project, name && theories[0].key, cmd), issues, theories: theories.length,
    ...(!whole && { incomplete: true }), ...leftOpen(project, theories, whole) };
  if (cmd === 'review') {
    // Count what the other command would list, or the two would disagree.
    selection.open = leftOpen(project, theories, whole);
    selection.area = o.area;
    const shared = theories.flatMap(sharedReviews);
    return { theories: theories.length, ...(!name && closed), work: [...issues, ...theories.flatMap((t) => t.review)],
      ...(shared.length && { shared }) };
  }
  if (cmd === 'read') {
    check(!o.run && !o.finding && !o.model, 'Choose a theory with --run, --model or --finding.');
    return { theories: theories.map(summary), ...closed, issues };
  }
  const intentRoot = o.intentRoot ?? nearest(project, owner);
  if (cmd === 'handoff') return { ...handoff(project, name, intentRoot, theories), ...closed, issues };
  check(!(o.linked && o.all), 'Choose --linked or --all.');
  if (!o.linked && !o.all && !name) {
    selection.browse = 'checks';
    selection.area = o.area;
  }
  const refs = accountChecks(system(project).accounts, intentRoot, project.area);
  const items = checks(project, intentRoot, name).map((c) => ({ ...c, links: related(theories, c.check.id, intentRoot),
    ...(refs.has(c.check.id) && { accounts: refs.get(c.check.id) }) }));
  return { root: intentRoot, checks: items.filter((c) => !o.linked || c.links.length),
    otherLinks: otherLinks(theories, intentRoot, new Set(items.map((c) => c.check.id))), ...closed, issues };
}

// A refusal can come from a place that knows no folder. The commands it
// names have to work where they are printed all the same. The system names
// a file by its place on this machine, and nobody needs that to find it.
function complete(message, { invocation: cli = 'forma', root }) {
  if (root) message = message.replaceAll(root + '/', '');
  return cli === 'forma' ? message : message.replace(/\bforma ([a-z]+)\b/g, (all, name) =>
    Object.hasOwn(forms, name) && !['guide', 'help', 'version'].includes(name) ? cli + ' ' + name : all);
}

export async function command(argv, cwd = process.cwd()) {
  const { cmd, args, options } = parse(argv);
  const selection = {};
  const result = await action(cmd, args, options, cwd, selection).catch((error) => {
    throw new Error(complete(error.message, selection), { cause: error });
  });
  const unsettled = {
    review: () => !result.theories || result.work.length,
    trial: () => !!result.unread || result.answers.some((a) => !a.asExpected || a.moved || a.saved?.some((s) => !s.same)),
    run: () => result.answers.some((a) => !a.asExpected),
  };
  const exit = cmd === 'intent' ? result.exit : options.strict && unsettled[cmd]() ? 1 : 0;
  return { result, cmd, selection, json: !!options.json || cmd === 'explore', exit };
}
