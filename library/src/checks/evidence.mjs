// The execution protocol changes only when existing native inputs would
// run differently. A new printer or release build is provenance, not input.
import { basename } from 'node:path';
import { readSpock } from './report.mjs';
import { readTest, readTrace } from './observations.mjs';
import { plain } from './definitions.mjs';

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
  if (mapping && result.outcome === 'counterexample' && plain(native.outcome.name) !== mapping) {
    result.outcome = 'inconclusive';
    result.detail += ' This failure does not identify the requested mapping.';
  }
  if (mapping && result.outcome === 'witness') result.outcome = 'no-counterexample';
  return result;
}

// Compare what the tool established, including the actual solver version,
// recorded replies and coverage. A diagnostic can contain timing and a
// disposable command. Preserve it in the report, outside this comparison.
// What cut the search short follows from the sources. A record that says
// otherwise is wrong, and only this comparison would notice.
export function resultFacts(answer) {
  const { id, version, outcome, properties, fairness, restrictions, constants, config, episodes, missing, failureEpisode } = answer;
  const { seconds, seeds_per_sec, replay, detail, ...report } = answer.native;
  return { id, version, outcome, properties, fairness, restrictions, constants, config, episodes, missing, failureEpisode, report };
}

// Several findings can cite one answer. Its report stays the same.
const readings = new WeakMap();
export function checkInterpretation(answer) {
  if (!readings.has(answer)) readings.set(answer, conflict(answer));
  return readings.get(answer);
}

function conflict(answer) {
  // Read silence as an open question. A search that stopped early looks
  // exactly like a complete one until the record says where it stopped.
  if (['check', 'prove', 'refine'].includes(answer.input.experiment.operation) &&
      ['properties', 'fairness', 'restrictions', 'constants'].some((list) => !Array.isArray(answer[list]))) {
    return 'The saved answer does not say what it checked and what its search left out. Run it again.';
  }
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
