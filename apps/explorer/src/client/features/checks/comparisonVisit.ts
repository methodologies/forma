// A comparison address identifies the two questions. Within this reading,
// Back can also recover the reader's two positions without putting any
// selected values in the address, browser storage or the project.
import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react';

export type Side = 'Left' | 'Right';
export type Position = { path: number; step?: number; field: string };

class Visit {
  positions = new Map<Side, Position>();
  origin?: string;
}

export const ComparisonContext = createContext<Visit | null>(null);

// Each SheetView reads one generation. A change of standing also starts a fresh reading.
export function useComparisonVisit(address: string, comparing: boolean, standing: string) {
  const visits = useMemo(() => new Map<string, Visit>(), [standing]);
  const visit = useMemo(() => comparing ? visits.get(address) ?? new Visit() : null, [address, comparing, visits]);
  useLayoutEffect(() => {
    if (visit) visits.set(address, visit);
  }, [address, visit, visits]);
  return visit;
}

export function usePosition(side: Side) {
  const visit = useContext(ComparisonContext);
  if (!visit) throw new Error('A history belongs to a comparison.');
  const [position, set] = useState<Position>(() => visit.positions.get(side) ?? { path: 0, field: '' });

  // Picking a new neighbour keeps this side mounted. A new entry inherits
  // that position. On Back the entry already owns its earlier position.
  useLayoutEffect(() => {
    const prior = visit.positions.get(side);
    if (!prior) visit.positions.set(side, position);
    else if (prior !== position) set(prior);
  }, [visit, side, position]);

  const move = (next: Position) => {
    visit.positions.set(side, next);
    set(next);
  };
  const origin = 'inspect-' + side;
  return { position, move, origin, remember: () => { visit.origin = origin; } };
}
