// Small independent examinations for the domain, live and exported readings. No tool runs.
import type { Graph, Mode } from '../src/domain/graph.ts';
import type { Edition, Examination, Formal, FormalQuestion, IntentCheck } from '../src/domain/intent.ts';

const mode: Mode = { reading: {}, box: {}, nodes: [], edges: [], causes: [], diagrams: [] };

export function graphWith(formal: Formal): Graph {
  return {
    format: 1, project: 'reminders', generation: 'reminders-1', computedAt: '2026-11-12T00:00:00Z',
    versions: { forma: { version: 'test' }, formal: 'reading-digest' }, inputs: [], modes: { here: mode, recorded: mode },
    formal, cannotKnow: [],
  };
}

export const empty: Formal = { examinations: [], subjects: [], intent: { status: 'absent', problem: null, checks: [] } };

export const once: IntentCheck = {
  id: 'behavior:reminder:once', claim: 'A reminder notifies its user exactly once.',
  record: 'behavior:reminder', file: 'intent/behavior/reminder.md',
  title: 'Reminder delivery', summary: 'The service sends scheduled reminders.', hash: 'check-hash',
  section: 'Delivery', line: 11, holdsWhen: 'The user receives one notification.',
  failsWhen: 'A second notification reaches the same user.', evidence: 'The device log.', limits: 'One user.',
  method: 'test', effective: 'test', tests: ['test/reminder.ts "delivers once"'],
};

export const onTime: IntentCheck = {
  ...once, id: 'behavior:reminder:on-time', claim: 'A reminder fires at the time the user set.',
  line: 19, failsWhen: 'The notification arrives before that time.',
  method: 'none yet', effective: 'none yet', tests: [],
};

const run = {
  basis: 'operation-digest', forma: 'test-build', at: '2026-11-10T17:12:30.000Z', fromRevision: 1,
  result: {
    outcome: 'counterexample', version: '2.20',
    detail: 'After the restart, a second delivery reaches the same user.',
    steps: [
      { label: 'Start', values: { deliveries: 0, pending: true } },
      { label: 'Deliver', values: { deliveries: 1, pending: true } },
      { label: 'Restart and retry', values: { deliveries: 2, pending: false } },
    ],
    native: { property: 'Once', output: '</script><script>throw 1</script>' },
  },
};

const question: FormalQuestion = {
  id: 'retry',
  ask: 'Can retrying a pending reminder deliver twice?',
  engine: 'tlc', operation: 'check', file: 'Recovery.tla', config: 'Recovery.cfg', target: 'Once',
  scope: 'One reminder and one restart.',
  assumptions: ['The service forgets a delivery on restart.'],
  limits: ['The model leaves out network delays.'],
  current: true, ...run,
  previous: [{
    ...run, at: '2026-11-10T17:11:10.000Z', basis: 'earlier-operation', forma: 'earlier-build',
    result: { ...structuredClone(run.result), detail: 'Earlier search.', native: { property: 'Once', attempt: 1 } },
  }],
};

const original: Edition = {
  revision: 1, at: '2026-11-10T17:00:00.000Z', question: 'Delivery after an interruption',
  files: {
    'Recovery.tla': '---- MODULE Recovery ----\nVARIABLE deliveries\nOnce == deliveries <= 1\nRetry == deliveries\' = deliveries + 1\n====',
    'Recovery.cfg': 'SPECIFICATION Spec\nINVARIANT Once',
    'Other.tla': '---- MODULE Other ----\n====',
  },
  subjects: [
    {
      id: 'entity:delivery', meaning: 'A notification received by the user.', dependsOn: [], review: [],
      bindings: [{ file: 'Recovery.tla', term: 'deliveries', questions: ['retry'], lines: [2, 3, 4] }],
    },
    { id: 'state:pending', meaning: 'Delivery awaits confirmation.', dependsOn: ['entity:delivery'], review: [], bindings: [] },
    { id: 'state:sent', meaning: 'The service has sent the notification.', dependsOn: [], review: [], bindings: [] },
    {
      id: 'action:retry', meaning: 'Send a pending notification again.', dependsOn: ['state:pending'], review: [],
      bindings: [{ file: 'Recovery.tla', term: 'Retry', questions: [], lines: [4] }],
    },
    { id: 'action:restart', meaning: 'Restart the service.', dependsOn: [], review: [], bindings: [] },
  ],
  transitions: [
    { from: 'state:pending', action: 'action:retry', to: 'state:sent', when: 'The timeout expires.' },
    { from: 'state:sent', action: 'action:restart', to: 'state:pending' },
    { from: 'state:pending', action: 'action:restart', to: 'state:pending', when: 'The service has no reply.' },
  ],
  questions: [question],
};

export const recovery: Examination = {
  ...original, name: 'recovery', revision: 2, at: '2026-11-11T10:00:00.000Z', question: 'Delivery after a restart',
  history: [structuredClone(original)],
  links: [{
    check: once.id, claim: once.claim, because: 'A retry can repeat the notification.', relies: ['assurance:storage'],
    status: 'current', revision: 2, review: [],
  }],
};

export const storage: Examination = {
  name: 'storage', question: 'Delivery with a durable receipt', revision: 1, at: '2026-11-11T12:00:00.000Z',
  files: { 'Receipt.qnt': 'var sent: int\nval One = sent <= 1' },
  history: [], links: [], transitions: [],
  subjects: [{
    id: 'entity:delivery', meaning: 'A send recorded by the service.', dependsOn: [], review: [],
    bindings: [{ file: 'Receipt.qnt', term: 'sent', questions: ['retry'], lines: [1, 2] }],
  }],
  questions: [{
    id: 'retry', engine: 'quint', operation: 'simulate', file: 'Receipt.qnt', target: 'One',
    ask: 'Can the service send twice before the receipt persists?', scope: 'Two reminders and one worker.',
    assumptions: ['Storage survives restart.'], limits: ['Twenty steps per sample.'],
    current: true, ...run, previous: [], basis: 'receipt-digest', at: '2026-11-11T12:05:00.000Z',
    result: {
      outcome: 'counterexample', version: '0.35.0', detail: 'The sample includes two sends.', native: { seed: 1 },
      steps: [
        { label: 'Initial', values: { sent: 0, pending: 2 } },
        { label: 'Send', values: { sent: 1, pending: 1 } },
        { label: 'Lose reply', values: { sent: 1, pending: 1 } },
        { label: 'Retry', values: { sent: 2, pending: 0 } },
      ],
    },
  }],
};

export const reminders: Formal = {
  examinations: [recovery, storage],
  subjects: [
    {
      id: 'entity:delivery', varies: true, meanings: [
        { name: recovery.name, meaning: recovery.subjects[0]!.meaning },
        { name: storage.name, meaning: storage.subjects[0]!.meaning },
      ],
      dependsOn: [], usedBy: ['state:pending'], questions: [{ name: 'recovery', id: 'retry' }, { name: 'storage', id: 'retry' }],
    },
    ...recovery.subjects.slice(1).map(({ id, meaning, dependsOn }) => ({
      id, varies: false, meanings: [{ name: recovery.name, meaning }], dependsOn, questions: [],
      usedBy: id === 'state:pending' ? ['action:retry'] : [],
    })),
  ],
  intent: { status: 'available', checks: [once, onTime], problem: null },
};
