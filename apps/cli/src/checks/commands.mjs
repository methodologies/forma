// Commands, human readings and agent handoff for formal examinations (checks.md).
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import { dirname, resolve } from 'node:path';
import { answerNotes, answerPaths, runViolation } from './tools.mjs';
import { modelText } from './json.mjs';
import { jsonText } from '../record/json.mjs';
import { examine, formalReading, initialise, link, saveFolder, unlink, unpack } from './examination.mjs';

function command(usage, min, max = min, values = []) {
  return { usage: 'forma ' + usage, positional: [min, max], values };
}

export const commands = {
  init: command('init NAME "Design concern"', 2),
  save: command('save DIR [--replace N]', 1, 1, ['--replace']),
  read: command('read [NAME] [--revision N]', 0, 1, ['--revision']),
  subject: command('subject ID', 1),
  examine: command('examine NAME [ID]', 1, 2),
  unpack: command('unpack NAME DIR [--revision N]', 2, 2, ['--revision']),
  handoff: command('handoff NAME|CHECK', 1),
  checks: command('checks [CHECK]', 0, 1),
  link: command('link NAME CHECK --because TEXT [--relies ID,ID]', 2, 2, ['--because', '--relies']),
  unlink: command('unlink NAME CHECK', 2),
};

export const help = [
  'Forma connects a software design to the evidence from formal tools.', '',
  'Use forma [--project DIR] COMMAND [--json].',
  'Start with prose or save a folder containing examination.json and native files.',
  ...Object.values(commands).slice(0, 7).map(({ usage }) => '  ' + usage),
  '', 'Intent links are optional. CHECK is the full Check ID.',
  '  forma intent …    Run the bundled Intent command.',
  ...Object.values(commands).slice(7).map(({ usage }) => '  ' + usage),
  '', 'Examine only trusted models. Read the project with forma-explorer serve or forma explore --json.',
  'For a design argument, use missing, show, decide, give, answer, run, account, box and diff.',
].join('\n') + '\n';

// Intent owns its command line, files and exit status.
export function intentCommand(root, args) {
  const path = findPackageJSON('@methodologies/intent', import.meta.url);
  const { bin } = JSON.parse(readFileSync(path, 'utf8'));
  return new Promise((done, reject) => {
    const child = spawn(process.execPath, [resolve(dirname(path), bin.intent), ...args], { cwd: root, stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (status) => done({ status: status ?? 1 }));
  });
}

// A live link can still describe a revision with different operations. Keep its
// answers visible as history even when the current examination removed a question.
function linkedHistory(exam, revision) {
  const earlier = exam.history.find((r) => r.revision === revision);
  if (!earlier) return;
  const changed = earlier.questions.filter((q) => {
    if (!q.result) return false;
    const now = exam.questions.find((current) => q.id === current.id);
    return now?.basis !== q.basis || now.at !== q.at || now.fromRevision !== q.fromRevision;
  });
  if (!changed.length) return;
  const names = changed.map((q) => q.id + ' (' + q.result.outcome + ')').join(', ');
  return 'Review the historical results for ' + exam.name + ' at revision ' + revision + ': ' + names +
    '. Run forma read ' + exam.name + ' --revision ' + revision + '.';
}

function handoff(reading) {
  const next = new Set();
  const linked = reading.examinations.some((e) => e.links.length) || reading.intent.checks.length > 0;
  if (!reading.examinations.length) next.add('No examination addresses this Check. Identify the behaviour that needs a model.');
  for (const s of reading.subjects) {
    if (s.varies) next.add('Compare the meanings of ' + s.id + ' before combining evidence.');
  }
  for (const e of reading.examinations) {
    if (!e.questions.length) next.add('No operations yet. Use forma unpack ' + e.name + ' DIR to prepare the model.');
    for (const l of e.links) {
      if (l.review.length) next.add('Review the link between ' + e.name + ' and ' + l.check + '.');
    }
    for (const revision of new Set(e.links.map((l) => l.revision))) {
      const review = linkedHistory(e, revision);
      if (review) next.add(review);
    }
    for (const s of e.subjects) {
      if (!s.bindings.some((b) => b.questions.length)) next.add('No operation is bound to ' + s.id + ' in ' + e.name + '.');
      if (s.review.length) next.add('Review ' + s.id + ' against ' + s.design + ' in ' + e.name + '.');
    }
    for (const q of e.questions) {
      const ask = e.name + ' ' + q.id;
      if (!q.current) next.add('Review the model before running forma examine ' + ask + '.');
      if (q.fromRevision && q.fromRevision !== e.revision) next.add('Compare ' + ask + ' with the wording at revision ' + q.fromRevision + '.');
      if (q.result?.outcome === 'counterexample') next.add('Explain the counterexample for ' + ask + ' under its assumptions.');
      if (q.result?.outcome === 'inconclusive') {
        const violation = runViolation(q);
        if (violation) next.add('Explain the counterexample for ' + ask + ' (' + violation + ') alongside the unchecked requirements.');
        next.add('Identify what would resolve ' + ask + '.');
      }
    }
  }
  const limit = 'The evidence concerns the stated models and their limits. Judging fidelity to the design remains open.' +
    (linked ? ' Apply each Check separately in Intent.' : '');
  return { ...reading, next: [...next], limit };
}

const finding = (q) => q.result ? (q.current ? '' : 'earlier build · ') + q.result.outcome : 'no run';

function describe(q, revision) {
  const lines = ['  ' + q.id + ' · ' + q.ask,
    '    ' + q.engine + ' ' + q.operation + ' ' + q.target + ' in ' + q.file + (q.config ? ' with ' + q.config : ''),
    '    Scope: ' + q.scope, ...q.assumptions.map((s) => '    Assumes: ' + s), ...q.limits.map((s) => '    Outside: ' + s)];
  if (!q.result) return [...lines, '    No run yet.'];
  lines.push('    ' + q.result.version + ' · ' + finding(q) + ' · ' + q.result.detail,
    '    ' + q.at + ' · Forma ' + q.forma + (q.fromRevision === revision ? '' : ' · from revision ' + q.fromRevision));
  for (const note of answerNotes(q)) lines.push('    ' + note);
  for (const path of answerPaths(q)) {
    if (path.label) lines.push('    ' + path.label);
    for (const step of path.steps) lines.push('      ' + step.label + '  ' + modelText(step.values));
  }
  if (q.previous?.length) lines.push('    Earlier runs in this revision: ' + q.previous.map((r) => r.result.outcome).join(', '));
  return lines;
}

function describeSubject(s) {
  const lines = ['  ' + s.id + ' · ' + s.meaning, ...s.review.map((r) => '    Review: ' + r)];
  if (s.design) lines.push('    Design: ' + s.design);
  if (s.dependsOn.length) lines.push('    Depends on ' + s.dependsOn.join(', '));
  for (const b of s.bindings) lines.push('    ' + b.file + ':' + b.lines.join(',') + ' · ' + b.term + ' · ' +
    (b.questions.join(', ') || 'source only'));
  return lines;
}

function render(data, { detail, showChecks, subject }) {
  const { examinations, subjects, intent } = data;
  const lines = [];
  if (intent.problem) lines.push('Intent unavailable. ' + intent.problem);
  if (showChecks) {
    if (intent.status === 'absent') lines.push('No Intent project here. Use forma intent start to create one.');
    else if (intent.status === 'available' && !intent.checks.length && !detail) lines.push('No Checks yet. Use forma intent guide behavior to write one.');
    for (const c of intent.checks) {
      const linked = examinations.filter((e) => e.links.some((l) => l.check === c.id));
      lines.push(c.id, c.claim);
      if (detail) {
        lines.push('Source: ' + c.file + ':' + c.line + ' · ' + c.method + ' (in force: ' + c.effective + ')');
        for (const [label, value] of [['Holds when', c.holdsWhen], ['Fails when', c.failsWhen], ['Evidence', c.evidence], ['Limits', c.limits]]) {
          if (value) lines.push(label + ': ' + value);
        }
        lines.push(...c.tests.map((s) => 'Test: ' + s));
      }
      lines.push(linked.length ? '  ' + linked.map((e) => e.name).join(', ') : '  No examination linked.');
    }
  } else if (!examinations.length) lines.push('No examinations yet. Start with forma init NAME "Design concern" or forma save DIR.');
  for (const s of subjects) {
    if (!subject) continue;
    lines.push(s.id + (s.varies ? ' · different wording' : '') + ' · ' + (s.questions.map((q) => q.name + '/' + q.id).join(', ') || 'no bound operation'));
    if (s.dependsOn.length) lines.push('  Depends on ' + s.dependsOn.join(', '));
    if (s.usedBy.length) lines.push('  Used by ' + s.usedBy.join(', '));
  }
  for (const e of examinations) {
    if (showChecks && !detail && !e.links.some((l) => l.status !== 'current')) continue;
    lines.push('', e.name + ' · revision ' + e.revision, e.question);
    for (const l of e.links) {
      lines.push('  ' + l.check + ' · ' + l.status + ' · ' + l.because);
      if (detail) lines.push('    Linked claim: ' + l.claim, ...l.relies.map((id) => '    Relies on ' + id));
      lines.push(...l.review.map((r) => '    Review: ' + r));
    }
    if (detail) {
      for (const s of e.subjects) {
        if (subject && subject !== s.id) continue;
        lines.push(...describeSubject(s));
        if (subject) {
          for (const d of e.subjects.filter((d) => s.dependsOn.includes(d.id))) {
            lines.push(...d.review.map((r) => '    Review dependency ' + d.id + ': ' + r));
          }
        }
      }
      for (const t of e.transitions) {
        if (subject && ![t.from, t.action, t.to].includes(subject)) continue;
        lines.push('  ' + t.from + ' → ' + t.action + ' → ' + t.to + (t.when ? ' · ' + t.when : ''));
      }
      const bound = new Set(subjects[0]?.questions.filter((q) => q.name === e.name).map((q) => q.id));
      for (const q of e.questions) if (!subject || bound.has(q.id)) lines.push(...describe(q, e.revision));
      if (subject && !bound.size) lines.push('  No operation bound in this examination.');
    } else {
      for (const s of e.subjects) lines.push(...s.review.map((r) => '  ' + s.id + ' · Review: ' + r));
      for (const q of e.questions) {
        const origin = q.result && q.fromRevision !== e.revision ? ' · from revision ' + q.fromRevision : '';
        lines.push('  ' + q.id + ' · ' + finding(q) + origin);
      }
    }
    if (!subject && !e.questions.length) lines.push('  No native questions yet.');
  }
  if (!detail && !showChecks && subjects.length) {
    lines.push('', 'Subjects · forma subject ID');
    for (const s of subjects) {
      const notes = [s.varies && 'different wording', !s.questions.length && 'no bound operation'].filter(Boolean);
      lines.push('  ' + s.id + ' · ' + s.meanings.map((m) => m.name).join(', ') + (notes.length ? ' · ' + notes.join(' · ') : ''));
    }
  }
  if (data.next) lines.push('', ...data.next, data.limit);
  return lines.join('\n').trim();
}

export async function checkCommand(root, { command, positional, values, json }, cwd) {
  const [first, second] = positional;
  const reply = (data, lines) => ({ status: 0, stdout: json ? jsonText(data) : lines + '\n', stderr: '' });
  if (positional.length < commands[command].positional[0]) throw new Error('Use ' + commands[command].usage);
  const revision = values.get('--revision');
  switch (command) {
    case 'init':
    case 'save': {
      const data = command === 'init' ? await initialise(root, first, second) : await saveFolder(root, resolve(cwd, first), values.get('--replace'));
      return reply(data, (data.changed ? 'Saved ' : 'Unchanged ') + data.name + ' · revision ' + data.revision + '. Run forma read ' + data.name + '.');
    }
    case 'link':
      return reply(await link(root, first, second, values.get('--because'), values.get('--relies')?.split(',')), 'Linked ' + first + ' to ' + second + '.');
    case 'unlink':
      return reply(await unlink(root, first, second), 'Removed the link between ' + first + ' and ' + second + '.');
    case 'unpack': {
      const data = unpack(root, first, resolve(cwd, second), revision);
      return reply(data, 'Copied ' + first + ' revision ' + data.revision + ' into ' + second + '.');
    }
    case 'examine': {
      const data = await examine(root, first, second);
      return reply(data, [first, ...data.questions.flatMap((q) => describe(q, data.revision))].join('\n'));
    }
    case 'checks':
    case 'subject':
    case 'read':
    case 'handoff': {
      const showChecks = command === 'checks' || (command === 'handoff' && first.includes(':'));
      const subject = command === 'subject' ? first : undefined;
      const selection = showChecks ? { check: first } : subject ? { subject } : { name: first, revision };
      const reading = formalReading(root, selection);
      const data = command === 'handoff' ? handoff(reading) : reading;
      return reply(data, json ? '' : render(data, { detail: first !== undefined, showChecks: showChecks || (command === 'handoff' && data.intent.checks.length > 0), subject }));
    }
  }
}
