type Term = { readonly id: string; readonly theory?: string; readonly meaning: string; readonly refersTo?: string };
interface Checked {
  readonly name: string; readonly kinds: readonly string[]; readonly restricts?: true; readonly undecided?: true; readonly via?: string;
  readonly path?: string; readonly file?: string; readonly theory?: string; readonly line?: number; readonly end?: number; readonly text?: string;
  readonly terms?: readonly Term[];
}
type Named = { readonly kind: string; readonly name: string };
type Model = { readonly file: string; readonly source?: string; readonly path?: string; readonly theory?: string };
type Bound = Term & { readonly bindings?: readonly { readonly file: string; readonly lines?: readonly number[] }[] };
export function checked(answer: {
  readonly properties?: readonly Named[]; readonly restrictions?: readonly Named[]; readonly native?: object;
  readonly input: { readonly models: readonly Model[]; readonly subjects?: readonly Bound[] };
}): Checked[];
export function statedBy<T extends { readonly refs?: readonly string[] }>(row: { readonly checked?: readonly T[] }, ref: string):
  (T & { readonly elsewhere?: readonly string[] })[];
export function plain(name: string): string;
type Searched<Row> = { readonly id: string; readonly checked?: readonly Row[]; readonly fairness?: readonly { readonly kind: string; readonly action: string }[];
  readonly restrictions?: readonly (Named & { readonly unmet?: true | 'together' })[] };
export function versions<Row extends { readonly name: string }>(experiments: readonly Searched<Row>[]): (Row & { readonly by: string[]; readonly conditions: string[] })[];
