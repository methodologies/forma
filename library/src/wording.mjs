// One wording for a fact, whichever reader shows it.

// What narrows a favourable answer. Each line completes the result above
// it, and says what was left out rather than where the search went.
const restrictions = {
  assumption: (name, unmet) => !unmet ? 'Only constants that satisfy ' + name + ' were tried' :
    'The constants do not satisfy ' + name + (unmet === 'together' ? ' together with the other assumptions' : '') + ', so nothing was checked',
  'state constraint': (name) => 'Where ' + name + ' is false, the search goes no further',
  'step constraint': (name) => 'After a step that breaks ' + name + ', the search goes no further',
  symmetry: (name) => 'One state stands for every renaming of ' + name,
  'terminal state': (name) => 'The model may stop in ' + name,
};
export const restriction = ({ kind, name, unmet }) => restrictions[kind]?.(name, unmet) ?? kind + ' ' + name;
// Constants that miss an assumption end the work before it starts. No other
// line about the search is true then.
export const cuts = (list = []) => list.some((r) => r.unmet) ? list.filter((r) => r.unmet) : list;

// A turn that never comes would refute most promises of progress. An answer
// that rules it out says so.
export const fair = ({ kind, action }) => 'Assumes ' + kind + ' fairness · ' + action;

// The exact text beside the words of an entry. An experiment can leave a
// property undecided, or have checked the words of another entry only.
export const exact = ({ undecided, elsewhere }) => elsewhere ? (undecided ? 'Not decided for ' : 'Checked for ') + elsewhere.join(', ') + ', not for these words' :
  undecided ? 'Not decided' : 'Checked as';

// A list has no room for those sentences. It still has to say that a search
// was cut short, or the answer beside it reads like a complete one.
export const cutBy = (restrictions) => {
  const names = cuts(restrictions).filter((r) => !r.unmet && !['symmetry', 'terminal state'].includes(r.kind)).map((r) => r.name);
  return names.length ? 'restricted by ' + names.join(', ') : undefined;
};

// Several states can fit one line of a recording. Then the recording
// alone does not say which of them the program was in.
export const candidates = (n) => n > 1 ? `Up to ${n} model states fit the same step` : 'At most one model state fits a step';

// A step of an induction can start from a state the system never enters. The
// tool looks for a way there, no further than a depth of its own.
export const triage = ({ kind, steps, depth }) => kind === 'reachable' ?
  'A history of ' + steps + (steps === 1 ? ' step' : ' steps') + ' leads to this state, so the failure is real.' :
  'No history of up to ' + depth + ' steps leads to this state. The system may never reach it.';

// An author can state something in order to see it refuted. Read without
// that intention, its sentence claims the opposite of what was shown.
export const prediction = ({ control, expect, expected }) =>
  control?.kind === 'fault' || ['counterexample', 'diverges'].includes(expect ?? expected) ? 'Expected to fail' : 'Under test';

// An outcome with the property it is about, and what was expected instead.
// The two words can agree while the properties behind them do not.
const about = (word, name) => name ? word + ' ' + name : word;
// A witness that is not there is reported as its property found false. With
// the name alone that reads like a failure with a history behind it.
const missing = ({ outcome, refutes, expected, required }) => outcome === 'counterexample' && expected === 'witness' && !!refutes && refutes === required;
export const found = (q) => about(q.outcome, missing(q) ? undefined : { counterexample: q.refutes, witness: q.reaches }[q.outcome]);
export const sought = ({ expected, required }) => about(expected, required);
export const instead = (q) => missing(q) ? 'does not reach ' + q.required : 'expected ' + sought(q);
export const unmet = (q) => 'Expected ' + sought(q) + (missing(q) ? ', and nothing reaches it' : ', found ' + found(q));

// Editing one word can turn an unwelcome answer into an expected one. The
// run that surprised its author says so for as long as it stays.
export const surprise = (v) => 'The expectation changed. Run ' + v.run + ' expected ' + sought(v) +
  (missing(v) ? ', and nothing reached it.' : ' and found ' + found(v) + '.');
// The last answer to the same inputs is the one in use. An earlier one that
// differs is a reason to ask what nobody declared.
export const contrary = (v) => 'Run ' + v.run + ' found ' + found(v) + ' for the same inputs.';

// One defect can give way to another and leave the outcome as it was.
export const shifted = (v) => 'The failure moved. Run ' + v.run + ' failed on ' + v.was + ', and this answer fails on ' + v.now + '.';

// An experiment without an assumption is a statement too, and worth a doubt.
export const unassumed = 'No assumption is named here.';
// An address outlives the words behind it. A declaration that leads nowhere
// or contradicts itself may have named more than anybody can list.
export const wordless = 'its words cannot be read here';
export const unfollowed = 'The declaration needs a repair, so something may be missing here.';
// An earlier release named what it took for granted in places that today's
// form does not have. Nothing reads those, so nothing may deny them either.
export const otherForm = 'This record is not in today’s form. Assumptions it names may be missing here.';
// Whoever could not look everywhere says where.
export const unsearched = (paths) => 'Not searched, because ' + (paths.length > 1 ? 'they' : 'it') + ' cannot be opened · ' + paths.join(', ');
// An incomplete reading must not look like an empty list.
export const partial = 'Part of this project cannot be read. Repair it to see what nobody examined.';
export const narrowed = 'What nobody examined shows only in the whole project.';

// A fault says nothing about an answer that does not check its aim.
export const misses = (name) => 'This experiment does not check ' + name + '.';

// What a control found, beside what it was after.
export function reached({ control, outcome, refutes, reaches, steps }) {
  const fault = control.kind === 'fault', found = fault ? refutes : reaches;
  if (!found && outcome) return (fault ? 'breaks nothing, expected ' : 'does not reach ') + control.name;
  if (!found) return (fault ? 'is expected to break ' : 'looks for ') + control.name;
  return (fault ? 'breaks ' : 'reaches ') + found + (steps ? ' at step ' + steps : '') + (found === control.name ? '' : ', not ' + control.name);
}

// The parts of a declaration that hold a sentence, for a reader who sees
// one of them changed.
export const parts = { statement: 'Statement', scope: 'Scope', limits: 'Limits', program: 'Program', meaning: 'Meaning',
  represents: 'Stands for', title: 'Title', name: 'Name', failsWhen: 'Fails when', description: 'Description', rationale: 'Reason',
  transitions: 'Step', 'refinement.preserves': 'Preserves', 'refinement.hides': 'Hides',
  claim: 'Claim', holdsWhen: 'Holds when', evidence: 'Evidence', summary: 'Summary', section: 'Section', file: 'File',
  method: 'Applied by', tests: 'Tests', conclusion: 'Conclusion' };
// Any other field holds names, and its own name serves as a label.
const labels = { ...parts, expect: 'Expected outcome', refersTo: 'Stands for' };
export const part = (field) => labels[field] ?? field[0].toUpperCase() +
  field.slice(1).replaceAll('.', ' ').replace(/[A-Z]/g, (c) => ' ' + c.toLowerCase());
// When somebody read the words that have changed since. An answer has its run.
export const readAt = { link: 'at linking', finding: 'as cited' };
// A reason can name the fields it is about. The others were read before.
export const behind = (reason, changes = []) => changes.filter((w) => reason === w.reason ||
  (reason.startsWith(w.reason + ' · ') && reason.slice(w.reason.length + 3).split(', ').includes(w.field)));

// Markdown is wrapped wherever its author's editor wrapped it, so the lines
// of a paragraph are joined again. A list, a table or code keeps its own.
export const keepsLines = (text) => /^\s*(?:(?:[-*+]|\d+[.)])\s|[>|#]|```|~~~)|^ {4}/m.test(text);
const code = /^([ \t]*(?:```|~~~)[^]*?^[ \t]*(?:```|~~~).*)$/m;
export const paragraphs = (text) => text.split(code).flatMap((part, i) => i % 2 ? part : part.split(/\n\s*\n/)).filter((part) => part.trim())
  .map((part) => keepsLines(part) ? part.replace(/^\n+|\s+$/g, '') : part.trim().replaceAll('\n', ' '));

// What kind of evidence an operation gives.
export const evidenceKinds = { check: 'Model check', prove: 'Model proof', refine: 'Refinement', trace: 'Saved recording', test: 'Drive test' };

// How far two driven histories asked the program for the same.
export function asked({ shared: n, left, right }) {
  if (n === left && n === right) return 'Both histories have the same requests, including reset.';
  if (n === Math.min(left, right)) return 'Both histories start with the same ' + (n === 1 ? 'request' : n + ' requests') +
    '. Only the ' + (left < right ? 'right' : 'left') + ' history continued.';
  return 'The driver requests differ at step ' + (n + 1) + '. Check the inputs before comparing replies.';
}

// A component's own words, beside those of Intent that it refers to.
export const accountChanged = 'The local account changed.';

// Which of several saved answers this one is. Two that were made apart both
// count, and only a person can choose between them. Without a declaration
// today no answer is in use.
export const runStatus = (name, current, choices = []) => !current ? 'historical' :
  choices.length > 1 && choices.includes(name) ? 'parallel' :
    name === current.run ? 'selected' : name === current.previous ? 'previous' : 'historical';

// How much is open, in kinds a reader can weigh. A bare number would make
// an unbroken property and a missing comparison look alike.
const openKinds = [
  [(o) => count(o.gaps, 'fault'), 'result nothing has broken', 'results nothing has broken'],
  [(o) => count(o.gaps, 'control'), 'fault aimed at another property', 'faults aimed at another property'],
  [(o) => count(o.gaps, 'assumption'), 'assumption that nothing could end', 'assumptions that nothing could end'],
  [(o) => count(o.gaps, 'property') + count(o.unexamined, 'property'), 'property nobody examined', 'properties nobody examined'],
  [(o) => count(o.unexamined, 'assumption'), 'assumption nobody examined', 'assumptions nobody examined'],
  [(o) => o.circular?.length, 'circle of reasons', 'circles of reasons'],
  [(o) => count(o.gaps, 'boundary'), 'comparison that ends at another', 'comparisons that end at another'],
  [(o) => count(o.gaps, 'check'), 'linked Check without a result', 'linked Checks without a result'],
  [(o) => count(o.gaps, 'conformance'), 'model nobody observed', 'models nobody observed'],
  [(o) => count(o.gaps, 'refinement'), 'model without a comparison', 'models without a comparison'],
  [(o) => o.outside?.length, 'part no theory mentions', 'parts no theory mentions'],
];
const count = (items = [], kind) => items.filter((v) => v.kind === kind).length;
// A heading over the gaps of one kind says what is missing, as the count does.
export function gapHeading(kind) {
  const [, , many] = openKinds.find(([of]) => of({ gaps: [{ kind }] }));
  return many[0].toUpperCase() + many.slice(1);
}
export const tally = (open) => openKinds.flatMap(([of, one, many]) => {
  const n = of(open);
  return n ? [n + ' ' + (n === 1 ? one : many)] : [];
});

// What an earlier review covered. The open reasons came after it.
export const settling = ({ at, by, because, changes }) =>
  'Settled on ' + at.slice(0, 10) + ' UTC' + (by ? ' by ' + by : '') + ' · ' + changes.join(' · ') + ' · ' + because;

// Who stands behind a property. Its evidence is a separate question.
export const origins = {
  requirement: 'Owner requirement', observation: 'Observation', constraint: 'Design constraint', hypothesis: 'Hypothesis',
};

// Count positions, never add them up. Two findings can disagree.
export function standing(positions = []) {
  const count = (n) => n + (n === 1 ? ' finding' : ' findings');
  const current = (kind) => positions.filter((p) => p.relationship === kind && p.state === 'current').length;
  const open = positions.filter((p) => p.state !== 'current').length;
  const words = [[current('supports'), 'supported by '], [current('challenges'), 'challenged by ']]
    .filter(([n]) => n).map(([n, label]) => label + count(n));
  if (open) words.push(count(open) + ' to reconsider');
  return words.join(', ') || 'no finding yet';
}
