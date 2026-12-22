export interface Assumed {
  readonly name: string; readonly statement?: string; readonly theory?: string; readonly failsWhen?: string;
  readonly refersTo?: string; readonly kind?: string; readonly title?: string;
}
type Term = { readonly id: string; readonly meaning: string; readonly theory?: string; readonly failsWhen?: string; readonly refersTo?: string };
type Entry = { readonly kind?: string; readonly ref: string; readonly role?: string; readonly title?: string; readonly statement?: string; readonly failsWhen?: string };
export function examinedBy(input: {
  readonly account?: readonly Entry[]; readonly experiment: { readonly examines?: readonly string[] };
}): { readonly ref: string; readonly kind?: string; readonly title?: string }[];
export function assumed(input: {
  readonly subjects?: readonly Term[]; readonly account?: readonly Entry[]; readonly models: readonly { readonly theory?: string }[];
}): Assumed[];
