import { createContext, useContext, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Sheet } from '../../../domain/reading.ts';
import { address, type Place } from '../../app/address.ts';

export const SheetContext = createContext<Sheet | null>(null);

export function useReadingSheet() {
  const sheet = useContext(SheetContext);
  if (!sheet) throw new Error('A reading link belongs on a sheet.');
  return sheet;
}

export function ReadingLink({ to, current, children, id, onFollow }: {
  to: Place; current?: boolean; children: ReactNode; id?: string; onFollow?: () => void;
}) {
  const { standing } = useReadingSheet();
  return (
    <Link id={id} to={address(standing, to)} aria-current={current ? 'page' : undefined} onClick={onFollow && ((event) => {
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) onFollow();
    })}>{children}</Link>
  );
}
