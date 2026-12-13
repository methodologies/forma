// Forma's independent examinations and their optional links (checks.md §reading).
// Both standings carry these records unchanged, including the tool's complete report.
import { z } from 'zod';

const revision = z.number().int().positive();
const strings = z.array(z.string());
// Native names are data. Rebuilding a dictionary with z.record drops a key named "__proto__".
const dictionary = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const TraceStep = z.object({
  label: z.string(),
  values: z.custom<Record<string, unknown>>(dictionary),
});
export type TraceStep = z.infer<typeof TraceStep>;

const Result = z.object({
  outcome: z.string(),
  version: z.string(),
  detail: z.string(),
  steps: z.array(TraceStep),
  native: z.unknown(),
});

const provenance = z.object({ basis: z.string(), forma: z.string(), at: z.string(), fromRevision: revision });
const Run = provenance.extend({ result: Result });
export type Run = z.infer<typeof Run>;

const FormalQuestion = z.object({
  id: z.string(),
  ask: z.string(),
  engine: z.string(),
  operation: z.string(),
  file: z.string(),
  config: z.string().optional(),
  target: z.string(),
  scope: z.string(),
  assumptions: strings,
  limits: strings,
  current: z.boolean(),
  result: Result.nullable(),
  ...provenance.partial().shape,
  previous: z.array(Run),
});
export type FormalQuestion = z.infer<typeof FormalQuestion>;

const Subject = z.object({
  id: z.string(),
  meaning: z.string(),
  dependsOn: strings,
  design: z.string().optional(),
  designHash: z.string().optional(),
  review: strings,
  bindings: z.array(z.object({
    file: z.string(),
    term: z.string().min(1),
    questions: strings,
    lines: z.array(z.number().int().positive()),
  })),
});
export type Subject = z.infer<typeof Subject>;

const Edition = z.object({
  revision,
  at: z.string(),
  question: z.string(),
  files: z.custom<Record<string, string>>((value) => dictionary(value) && Object.values(value).every((v) => typeof v === 'string')),
  subjects: z.array(Subject),
  transitions: z.array(z.object({ from: z.string(), action: z.string(), to: z.string(), when: z.string().optional() })),
  questions: z.array(FormalQuestion),
});
export type Edition = z.infer<typeof Edition>;

const Examination = Edition.extend({
  name: z.string(),
  history: z.array(Edition),
  links: z.array(z.object({
    check: z.string(),
    claim: z.string(),
    because: z.string(),
    relies: strings,
    revision,
    status: z.enum(['current', 'review', 'missing', 'unavailable']),
    review: strings,
  })),
});
export type Examination = z.infer<typeof Examination>;

const SubjectSummary = z.object({
  id: z.string(),
  meanings: z.array(z.object({ name: z.string(), meaning: z.string() })),
  varies: z.boolean(),
  dependsOn: strings,
  usedBy: strings,
  questions: z.array(z.object({ name: z.string(), id: z.string() })),
});
export type SubjectSummary = z.infer<typeof SubjectSummary>;

const IntentCheck = z.object({
  id: z.string(),
  claim: z.string(),
  holdsWhen: z.string(),
  failsWhen: z.string(),
  evidence: z.string(),
  limits: z.string(),
  record: z.string(),
  file: z.string(),
  title: z.string(),
  summary: z.string(),
  section: z.string(),
  line: z.number().int(),
  hash: z.string(),
  method: z.string().nullable(),
  effective: z.string(),
  tests: strings,
});
export type IntentCheck = z.infer<typeof IntentCheck>;

export const Formal = z.object({
  examinations: z.array(Examination),
  subjects: z.array(SubjectSummary),
  intent: z.object({
    status: z.enum(['available', 'unavailable', 'absent']),
    problem: z.string().nullable(),
    checks: z.array(IntentCheck),
  }),
});
export type Formal = z.infer<typeof Formal>;
