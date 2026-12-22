type Model = { readonly file: string; readonly source?: string; readonly theory?: string };
type Run = { readonly id: string; readonly answers: readonly { readonly id: string; readonly input: { readonly models: readonly Model[] } }[] };
type Broken = { readonly id: string; readonly run?: string; readonly refutes?: string };
export function breakers<Experiment extends Broken>(theory: { readonly experiments: readonly Experiment[]; readonly runs: readonly Run[] }):
  (models: readonly Model[], name: string) => Experiment[];
type Gap = { readonly kind: string; readonly id: string; readonly owner?: string };
export function allGaps<G extends Gap>(theories: readonly { readonly key: string; readonly gaps: readonly G[] }[]):
  (G & { readonly theory: string; readonly theories?: readonly string[] })[];
export function judges(answer: { readonly properties: readonly { readonly name: string }[]; readonly input: { readonly models: readonly Model[] } },
  models: readonly Model[], name: string): boolean;
