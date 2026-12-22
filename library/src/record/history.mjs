// Verification precedes reuse. The live Explorer can keep immutable
// results between readings, keyed by all the bytes it just reopened.
import { resultFacts } from '../checks/evidence.mjs';
import { basis } from '../inputs.mjs';
import { decodeText, records, requireThat as check } from '../project.mjs';
import { fingerprint, sha256, unseal } from './json.mjs';
import { ordered, validAddress } from './runs.mjs';

function readRun(data, label) {
  const run = unseal(decodeText(data), label);
  check(validAddress(run) && typeof run.at === 'string' && Array.isArray(run.answers) && run.answers.length &&
    new Set(run.answers.map((a) => a.id)).size === run.answers.length, `Invalid run ${run.id}.`);
  for (const a of run.answers) {
    const protocol = a.basis?.run?.protocol;
    const q = a.input?.experiment;
    check(q && q.id === a.id && typeof q.statement === 'string' && q.statement.trim() &&
      Number.isSafeInteger(protocol) && protocol > 0,
      `Invalid experiment or execution protocol in run ${run.id} for ${a.id}.`);
    const recorded = { protocol, spock: a.version.split(' ')[0], ...(q.operation === 'prove' && { solver: 'z3' }) };
    check(fingerprint(basis(a.input, recorded)) === fingerprint(a.basis),
      `Run ${run.id} has a mismatched basis for ${a.id}.`);
  }
  return run;
}

export function history(theory, decode = readRun) {
  return ordered(records(theory, 'runs', decode));
}

// Every finding compares its answer with every later run. A transcript can
// be long, and nothing changes an answer once it has been read.
const signatures = new WeakMap();
export function signature(answer) {
  if (!signatures.has(answer)) signatures.set(answer, fingerprint(resultFacts(answer)));
  return signatures.get(answer);
}

function freeze(value) {
  if (value !== null && typeof value === 'object') {
    for (const part of Object.values(value)) freeze(part);
    Object.freeze(value);
  }
}

// Retain a bounded subset for just the following pass. A project
// larger than the budget still benefits on every scan. Entries that
// disappear cannot occupy the budget for later generations.
export function runCache(maxBytes = 64 * 1024 * 1024) {
  let previous = new Map();
  return function begin() {
    const retained = previous;
    const next = new Map();
    let available = maxBytes;
    previous = next;
    return (data, label) => {
      const key = sha256(data);
      const run = retained.get(key) ?? next.get(key) ?? readRun(data, label);
      if (!next.has(key) && data.length <= available) {
        if (!Object.isFrozen(run)) freeze(run);
        next.set(key, run);
        available -= data.length;
      }
      return run;
    };
  };
}
