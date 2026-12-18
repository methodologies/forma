type Episodes = ReadonlyArray<ReadonlyArray<{ request: Record<string, unknown> }>>;
type Driven = { episodes?: Episodes; failureEpisode?: number };
type Paths = { leftPath?: number; rightPath?: number; aligned?: 'left' | 'right' };

export function equal(a: unknown, b: unknown): boolean;
export function pairedPaths(left: Driven, right: Driven, options: Paths): Paths;
export function requestComparison(left: Episodes, a: number, right: Episodes, b: number): {
  shared: number; left: number; right: number; leftPaths?: number[]; rightPaths?: number[];
};
