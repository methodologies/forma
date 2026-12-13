// Each adapter owns validation, execution and the interpretation of the native result.
// This table owns operation identity and the files actually offered to that tool (checks.md section on tools).
import { isDeepStrictEqual } from 'node:util';
import { readSpock, runSpock, spockPaths, spockRunViolation, validateSpock } from './spock.mjs';
import { readQuint, runQuint, validateQuint } from './quint.mjs';
import { alloyNotes, readJava, runJava, validateJava } from './java.mjs';
import { basisDigest, sortedBy } from '../record/json.mjs';

const java = { validate: validateJava, run: runJava, read: readJava };

const tools = new Map([
  ['tlc', { adapter: java, operations: ['check'], inputs: (q) => [q.file, q.config] }],
  ['alloy', { adapter: { ...java, notes: alloyNotes }, operations: ['run', 'check'], inputs: (q) => [q.file] }],
  ['spock', {
    adapter: { validate: validateSpock, run: runSpock, read: readSpock, paths: spockPaths, violation: spockRunViolation },
    operations: ['check', 'prove'],
    inputs: (_, files) => sortedBy(Object.keys(files).filter((file) => file.endsWith('.spock'))),
  }],
  ['quint', {
    adapter: { validate: validateQuint, run: runQuint, read: readQuint },
    operations: ['simulate'],
    inputs: (q) => [q.file],
  }],
]);

function tool(q) {
  const spec = tools.get(q.engine);
  if (!spec?.operations.includes(q.operation)) throw new Error('Unsupported operation: ' + q.engine + ' ' + q.operation + '.');
  return spec;
}

export const adapter = (q) => tool(q).adapter;
export const answerPaths = (q) => adapter(q).paths?.(q.result.native) ?? [{ steps: q.result.steps }];
export const answerNotes = (q) => adapter(q).notes?.(q.result.native) ?? [];
export const runViolation = (q) => adapter(q).violation?.(q.result.native);

// A digest covers the bytes. The adapter checks that those bytes support the
// projected outcome and path, without a local tool or a second execution.
export function answerMatches(q, { native, outcome, steps }) {
  if (q.engine !== 'spock' && ['file', 'config', 'operation', 'target', 'scope', 'assumptions', 'limits']
    .some((key) => !isDeepStrictEqual(native[key], q[key]))) return false;
  const answer = adapter(q).read(q, native);
  return answer.outcome === outcome && isDeepStrictEqual(answer.steps, steps);
}
export const inputs = (q, files) => tool(q).inputs(q, files);

// Deliberately exclude the author's interpretation. A new description can use the exact
// same computation. A different target, configuration or imported module cannot.
export function operation(q, files) {
  const { engine, operation, target, file, config } = q;
  const sources = inputs(q, files).map((name) => [name, files[name]]);
  return basisDigest({ engine, operation, target, file, config, sources });
}

export const runBasis = (operation, forma) => basisDigest({ operation, forma });
