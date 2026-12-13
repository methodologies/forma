// One native question outside the design ceremony (checks.md §attachment and §tools).
import { readAlloy, runAlloy } from '../alloy.mjs';
import { readTlc, runTlc } from '../tlc.mjs';
import { ENGINE_VERSIONS, engineToolchain } from '../toolchain.mjs';

const budget = { seconds: 30, memory: 512 };
const object = (value) => value !== null && typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const text = (value) => typeof value === 'string' && value.isWellFormed() && !value.includes('\0') && !!value.trim();
const texts = (values) => Array.isArray(values) && [...values].every(text);

// Leave the original text for the engine. Comments and strings supply neither an import nor a command label.
function code(source, engine) {
  const tlc = engine === 'tlc';
  const comments = tlc
    ? /\\\*[^\r\n]*|\(\*[\s\S]*?\*\)|\(\*|"(?:[^"\\\r\n]|\\[^\r\n])*"|"/g
    : /(?:--|\/\/)[^\r\n]*|\/\*[\s\S]*?\*\/|\/\*|"(?:[^"\\\r\n]|\\[^\r\n])*"|"/g;
  const start = tlc ? '(*' : '/*';
  return source.replace(comments, (part) => {
    if (part === '"' || part === start || (part.startsWith(start) && part.slice(2).includes(start))) {
      throw new Error('Use closed strings and non-nested comments in a native question.');
    }
    return part.startsWith('"') ? '""' : ' ';
  });
}

// The pinned TLC can read a keyword after INVARIANT as a new directive, checking no invariant.
const reserved = new Set([
  'CONSTANT', 'CONSTANTS', 'CONSTRAINT', 'CONSTRAINTS', 'ACTION_CONSTRAINT', 'ACTION_CONSTRAINTS',
  'INVARIANT', 'INVARIANTS', 'INIT', 'NEXT', 'VIEW', 'SYMMETRY', 'SPECIFICATION', 'PROPERTY', 'PROPERTIES',
  'TYPE', 'TYPE_CONSTRAINT', 'CHECK_DEADLOCK', 'TRUE', 'FALSE',
]);
const libraries = new Set(['Naturals', 'Integers', 'Sequences', 'FiniteSets']);
// A user module with a library name could pick up the Java overrides of the library.
const builtins = new Set([...libraries, 'TLC', 'Bags', 'Randomization', 'Strings', 'TransitiveClosure', 'AnySet', 'BuiltInModuleHelper']);

function tlcModule(file, source) {
  const module = code(source, 'tlc');
  const head = /^\s*-{4,}\s+MODULE\s+([A-Za-z]\w*)\s+-{4,}/.exec(module);
  const end = /={4,}/.exec(module);
  if (!head || `${head[1]}.tla` !== file || !end || module.slice(end.index + end[0].length).trim()) {
    throw new Error(`Give ${file} one TLA+ module with the same name as its file.`);
  }
  const body = module.slice(head[0].length, end.index);
  const extend = /^\s*EXTENDS\s+(\w+(?:\s*,\s*\w+)*)/.exec(body);
  const rest = body.slice(extend?.[0].length ?? 0);
  if (builtins.has(head[1]) || /\b(MODULE|INSTANCE|EXTENDS)\b/.test(rest) || /^\s*,/.test(rest) ||
      extend?.[1].split(/\s*,\s*/).some((name) => !libraries.has(name))) {
    throw new Error(`Give ${file} a standalone module. It may extend Naturals, Integers, Sequences and FiniteSets.`);
  }
  return rest;
}

function tlcConfig(config, source, module, target) {
  const lines = source.split(/\r\n?|\n/).map((line) => line.split('\\*', 1)[0].trim()).filter(Boolean);
  const directives = new Map();
  const constants = new Set();
  const declared = new Set([...module.matchAll(/\bCONSTANTS?\s+(\w+(?:\s*,\s*\w+)*)/g)]
    .flatMap((match) => match[1].split(/\s*,\s*/)));
  let assigning = false;
  for (let i = 0; i < lines.length; i++) {
    const directive = /^(SPECIFICATION|INVARIANT|CHECK_DEADLOCK)[ \t]+([A-Za-z]\w*)$/.exec(lines[i]);
    if (directive) {
      const [, key, value] = directive;
      if (directives.has(key)) throw new Error(`Give ${config} just one ${key}.`);
      if (key === 'CHECK_DEADLOCK' && !['TRUE', 'FALSE'].includes(value)) throw new Error('Give CHECK_DEADLOCK TRUE or FALSE.');
      directives.set(key, value);
      assigning = false;
      continue;
    }
    const group = /^CONSTANTS?(?:[ \t]+(.+))?$/.exec(lines[i]);
    if (group) assigning = true;
    const line = group ? group[1] ?? lines[++i] : lines[i];
    const match = /^([A-Za-z]\w*)[ \t]*=[ \t]*(TRUE|FALSE|0|[1-9]\d*)$/.exec(line);
    if (!assigning || !match || Number(match[2]) > 2_147_483_647) {
      throw new Error(`In ${config} give only SPECIFICATION, INVARIANT, optional CHECK_DEADLOCK and Boolean or natural CONSTANTS, one per line.`);
    }
    const name = match[1];
    if (reserved.has(name) || !declared.has(name) || constants.has(name)) {
      throw new Error(`Check ${name} in ${config}. Assign each declared constant exactly once.`);
    }
    constants.add(name);
  }
  const spec = directives.get('SPECIFICATION');
  if (!spec || directives.get('INVARIANT') !== target || spec === target) {
    throw new Error(`Give ${config} one SPECIFICATION and one INVARIANT ${target}.`);
  }
  const defined = new Set([...module.matchAll(/^[ \t]*([A-Za-z]\w*)\s*==(?!=)/gm)].map((m) => m[1]));
  for (const name of [spec, target]) {
    if (reserved.has(name) || constants.has(name) || !defined.has(name)) {
      throw new Error(`Give ${name} in ${config} its own definition in the TLA+ module.`);
    }
  }
  for (const name of declared) if (!constants.has(name)) throw new Error(`Assign the constant ${name} in ${config}.`);
}

function alloyCommand(file, source, target, operation) {
  const module = code(source, 'alloy');
  if (/\bopen\b/.test(module)) throw new Error(`Give ${file} a standalone Alloy module without open.`);
  // Alloy overwrites a repeated label in the receipt. An unlabelled command can also take a predicate's name.
  const commands = new Map();
  for (const [, label, kind] of module.matchAll(/(?:\b([A-Za-z]\w*)\s*:\s*)?\b(run|check)\b/g)) {
    if (!label || commands.has(label)) throw new Error(`Give every run and check in ${file} a distinct explicit label.`);
    commands.set(label, kind);
  }
  if (commands.get(target) !== operation) throw new Error(`${file} must have an Alloy ${operation} labelled ${target}.`);
}

// Select copies of the exact inputs checked here. No sibling enters the engine's temporary folder.
function prepare(q, files) {
  const fields = ['id', 'ask', 'engine', 'operation', 'file', 'target', 'scope', 'assumptions', 'limits'];
  if (q?.engine === 'tlc') fields.push('config');
  if (!object(q) || Object.keys(q).length !== fields.length || !fields.every((key) => Object.hasOwn(q, key))) {
    throw new Error('Give the fields of one Java question, including config for TLC only.');
  }
  const { id, ask, engine, operation, file, config, target, scope, assumptions, limits } = q;
  if (!text(id) || !/^[a-z][a-z0-9-]{0,63}$/.test(id) || !text(ask) || !text(scope) || !texts(assumptions) || !texts(limits) || !limits.length) {
    throw new Error('Give the question an id, ask, scope, assumptions and at least one limit.');
  }
  if (!['tlc', 'alloy'].includes(engine) || !(operation === 'check' || (engine === 'alloy' && operation === 'run'))) {
    throw new Error('Use tlc check, alloy run or alloy check.');
  }
  if (!text(target) || !/^[A-Za-z]\w*$/.test(target)) throw new Error('Give target as one invariant name or Alloy command label.');
  if (!object(files)) throw new Error('Give native files by name.');
  const available = new Map(Object.entries(files));
  if (available.size > 63) throw new Error('Give at most 63 native files.');
  const names = new Set();
  for (const [name, content] of available) {
    if (!/^[A-Za-z0-9_][\w.-]{0,119}$/.test(name) || names.has(name.toLowerCase())) {
      throw new Error('Give each native file a distinct plain ASCII basename of at most 120 characters.');
    }
    names.add(name.toLowerCase());
    if (!text(content) || Buffer.byteLength(content) > 1024 * 1024) {
      throw new Error(`Give ${name} as nonblank UTF-8 text of at most 1 MiB.`);
    }
  }
  const input = (name, extension) => {
    if (!text(name) || !name.endsWith(extension) || !available.has(name)) {
      throw new Error(`Give the name of a nonempty ${extension} file in the packet.`);
    }
    const source = available.get(name);
    // The validator and the tool must agree on where a line comment ends.
    if (/[\x01-\x08\x0b\x0c\x0e-\x1f\x7f\u0085\u2028\u2029]/.test(source)) {
      throw new Error(`Use ordinary line endings and no control characters other than tabs in ${name}.`);
    }
    return source;
  };
  const question = { file, target, operation, scope, assumptions: [...assumptions], limits: [...limits] };
  const selected = { [file]: input(file, engine === 'tlc' ? '.tla' : '.als') };
  if (engine === 'tlc') {
    selected[config] = input(config, '.cfg');
    tlcConfig(config, selected[config], tlcModule(file, selected[file]), target);
    question.config = config;
  } else alloyCommand(file, selected[file], target, operation);
  return { engine, question, selected };
}

/** Check the packet without looking for an installed tool or running the model. */
export function validateJava(q, files) {
  prepare(q, files);
}

async function checkTlc(tools, files, question) {
  const { file, config } = question;
  const raw = await runTlc(tools, files, { module: file.slice(0, -4), cfg: config, ...budget });
  const native = readTlc(raw.stdout.toString('utf8'));
  native.code = raw.code;
  native.timedOut = !!raw.timedOut;
  if (/java\.lang\.OutOfMemoryError/.test(String(raw.stderr))) native.outOfMemory = true;
  return readTlcAnswer(question, native);
}

// Retain the termination status with the parsed report. A partial report at the time
// limit never becomes a completed search when the examination is read again.
function readTlcAnswer({ target, file, config }, native) {
  const steps = native.trace?.states.map(({ step, values }) => ({ label: step?.operator ?? 'Initial predicate', values })) ?? [];
  const incomplete = (reason) => ({ native, steps, outcome: 'inconclusive', detail: `TLC could not finish checking ${target}. ${reason}` });
  if (native.timedOut) return incomplete(`It reached the ${budget.seconds}-second limit.`);
  if (native.outOfMemory) return incomplete('It ran out of memory.');
  // TLC exits 11 for a deadlock, 12 for a safety violation. Only the named invariant answers this question.
  if (native.code === 11 && native.errors.length === 1 && native.errors[0] === 'Deadlock reached.') return incomplete('It reached a deadlock.');
  if (native.errors.length) throw new Error(`TLC could not check ${target}. ${native.errors.join(' ').slice(0, 600)}`);
  if (!native.temporal && !native.violatedIn) {
    if (native.code === 12 && !native.success && native.violated === target && steps.length &&
        !native.trace.back && !native.trace.stuttering &&
        native.trace.states.every(({ state, values }, i) => state === i + 1 && Object.keys(values).length)) {
      return { native, steps, outcome: 'counterexample', detail: `TLC found a counterexample to ${target}.` };
    }
    if (native.code === 0 && native.success && !native.violated && !native.trace && Number.isSafeInteger(native.distinct)) {
      if (native.distinct === 0) {
        return { native, steps, outcome: 'inconclusive', detail: `TLC found no initial states in which to check ${target}.` };
      }
      const states = native.distinct === 1 ? '1 distinct state' : `${native.distinct} distinct states`;
      return { native, steps, outcome: 'no-counterexample', detail: `TLC checked ${states} and found no violation of ${target}.` };
    }
  }
  throw new Error(`TLC gave no answer for invariant ${target} in ${file} with ${config}.`);
}

async function askAlloy(tools, files, { file, target, operation }) {
  const raw = await runAlloy(tools, files, { main: file, command: target, ...budget });
  const native = readAlloy(raw, target, { type: operation, ...budget });
  if (!native.answered) {
    if (raw.timedOut || native.reason.startsWith('ran out of memory')) return readAlloyAnswer({ operation, target }, native);
    throw new Error(`Alloy could not finish ${operation} ${target}. ${native.reason}`);
  }
  const commands = raw.receipt.commands;
  const command = commands[target];
  const solutions = Object.keys(raw.outputs).filter((name) => name.endsWith('.xml'));
  if (Object.keys(commands).length !== 1 || command.name !== target || command.type !== operation ||
      !text(command.source) || !text(raw.receipt.solver) || raw.errors.length ||
      (native.sat ? solutions.length !== 1 || solutions[0] !== `${target}-solution-0.xml` : solutions.length !== 0)) {
    throw new Error(`Alloy gave no single answer for ${operation} ${target}.`);
  }
  // Alloy's receipt omits zero-valued numbers. It reports an unspecified overall scope as -1.
  if (!Object.hasOwn(command, 'overall')) native.measures.scope = 0;
  if (!Object.hasOwn(command, 'bitwidth')) native.measures.bitwidth = 0;
  return readAlloyAnswer({ file, operation, target }, { ...native, solver: raw.receipt.solver, command: command.source });
}

function validInstance({ states, loopBack, sat }) {
  if (!sat) return states === undefined && loopBack === undefined;
  const relation = (tuples) => Array.isArray(tuples) && tuples.every(texts);
  const atom = (fields) => object(fields) && Object.values(fields).every(relation);
  return Array.isArray(states) && Number.isSafeInteger(loopBack) && loopBack >= 0 && loopBack < states.length &&
    states.every((s, i) => s?.state === i && object(s.values) && Object.values(s.values).every(atom));
}

function readAlloyAnswer({ file, operation, target }, native) {
  if (native.answered === false && text(native.reason)) {
    const detail = `Alloy could not finish ${operation} ${target}. ${native.reason}`;
    return { native, steps: [], outcome: 'inconclusive', detail };
  }
  const { measures, sigs } = native;
  const bound = (n) => n === null || (Number.isSafeInteger(n) && n >= 0);
  if (native.answered !== true || native.type !== operation || typeof native.sat !== 'boolean' ||
      !text(native.solver) || !text(native.command) || !object(measures) || !texts(measures.scopes) ||
      ![measures.scope, measures.steps, measures.stepsFrom, measures.bitwidth].every(bound) ||
      !object(sigs) || !Object.values(sigs).every(object) || !validInstance(native)) {
    throw new Error(`Incomplete Alloy report for ${target}.`);
  }
  alloyCommand(file, native.command, target, operation);
  const steps = native.states?.map(({ state, values }) => ({ label: `State ${state}`, values })) ?? [];
  const kind = operation === 'run' ? 'witness' : 'counterexample';
  const outcome = native.sat ? kind : `no-${kind}`;
  const at = native.measures.scope === null ? "within the command's scope" : `at overall scope ${native.measures.scope}`;
  const detail = `Alloy found ${native.sat ? 'a' : 'no'} ${kind} for ${target} ${at}.`;
  return { native, steps, outcome, detail };
}

/** Preserve the receipt's search limits. Empty tuples and an omitted field have different meanings. */
export function alloyNotes({ answered, solver, measures, states = [], loopBack, sigs }) {
  if (!answered) return [];
  const { scopes, stepsFrom, steps, bitwidth } = measures;
  const bounds = [...scopes];
  if (bitwidth !== null) bounds.push(bitwidth + '-bit integers');
  if (stepsFrom !== null) bounds.push('minimum ' + stepsFrom + (stepsFrom === 1 ? ' step' : ' steps'));
  if (steps !== null) bounds.push('maximum ' + steps + (steps === 1 ? ' step' : ' steps'));
  const lines = ['Solver: ' + solver];
  if (bounds.length) lines.push('Bounds: ' + bounds.join(', '));
  const temporal = states.length > 1 || steps !== null || stepsFrom !== null;
  if (temporal && states[loopBack]) lines.push('The last state loops back to State ' + loopBack + '.');
  const fields = Object.entries(sigs).flatMap(([sig, info]) =>
    info.builtin ? [] : Object.keys(info.fields ?? {}).map((field) => ({ sig, field })));
  for (const { state, values } of states) {
    const seen = new Set(Object.values(values).flatMap(Object.keys));
    const omitted = fields.filter(({ field }) => !seen.has(field)).map(({ sig, field }) => sig + '.' + field);
    if (omitted.length) lines.push((temporal ? 'State ' + state : 'Instance') + ' · Unreported relations: ' + omitted.join(', '));
  }
  return lines;
}

export function readJava(q, native) {
  return q.engine === 'tlc' ? readTlcAnswer(q, native) : readAlloyAnswer(q, native);
}

/** Only a run needs the pinned runtime. Keep the author's scope separate from the engine's measures. */
export async function runJava(q, files) {
  const { engine, question, selected } = prepare(q, files);
  const chain = await engineToolchain(engine);
  if (!chain.ok) throw new Error(chain.why);
  const ask = engine === 'tlc' ? checkTlc : askAlloy;
  const result = await ask(chain.tools, selected, question);
  return { ...result, version: ENGINE_VERSIONS[engine].engine.version, native: { ...result.native, ...question } };
}
