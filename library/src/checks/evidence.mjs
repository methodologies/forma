// The execution protocol changes only when existing native inputs would
// run differently. A new printer or release build is provenance, not input.
import { basename } from 'node:path';
import { readSpock } from './report.mjs';
import { readTest, readTrace } from './observations.mjs';

export const VERSION = '0.18.0';
export const protocol = (operation) => ({
  spock: VERSION, protocol: 1, ...(operation === 'prove' && { solver: 'z3' }),
});

// Apply exactly the same reporting rules to live and recorded evidence.
// This module never resolves a toolchain or opens a project file.
export function interpret(input, native, config, episodes) {
  const q = input.experiment;
  if (q.operation === 'trace') return readTrace(input, native);
  if (q.operation === 'test') return readTest(input, native, config, episodes);
  const file = basename(input.models[0].file);
  const operation = q.operation === 'prove' ? 'prove' : 'check';
  const result = readSpock({ file, operation, target: q.target }, native);
  const { mapping } = input;
  if (mapping && result.outcome === 'counterexample' &&
      ![mapping, mapping + ': initial states'].includes(native.outcome.name)) {
    result.outcome = 'inconclusive';
    result.detail += ' This failure does not identify the requested mapping.';
  }
  if (mapping && result.outcome === 'witness') result.outcome = 'no-counterexample';
  return result;
}

// Compare what the tool established, including the actual solver version,
// recorded replies and coverage. A diagnostic can contain timing and a
// disposable command. Preserve it in the report, outside this comparison.
export function resultFacts(answer) {
  const { id, version, outcome, properties, fairness, config, episodes, missing, failureEpisode } = answer;
  const { seconds, seeds_per_sec, replay, detail, ...report } = answer.native;
  return { id, version, outcome, properties, fairness, config, episodes, missing, failureEpisode, report };
}

export function checkInterpretation(answer) {
  try {
    const result = interpret(answer.input, answer.native, answer.config, answer.episodes);
    if (result.outcome !== answer.outcome ||
        result.failureEpisode !== answer.failureEpisode ||
        JSON.stringify(result.missing) !== JSON.stringify(answer.missing)) {
      return 'The current reader interprets the saved report differently.';
    }
  } catch (error) {
    return 'The current reader cannot verify the saved report. ' + error.message;
  }
}
