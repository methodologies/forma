export function theoryLabel(key: string): string;
export function theoryOf(path: string): string | undefined;
export function matches(filter: string, ...terms: (string | undefined)[]): boolean;
export function selectGroups<T extends { name: string; items: readonly { id: string; label: string; detail: string; theories: readonly string[]; search: string }[] }>(
  groups: readonly T[], options?: { group?: string; theory?: string; keys?: Set<string>; filter?: string },
): T[];
export function branchGroups<T extends { id: string }>(
  groups: readonly { name: string; items: readonly T[] }[],
  branches: readonly { name: string; path: string; parent: string; theories: readonly string[] }[],
  path: string,
): { name: string; items: T[] }[];
