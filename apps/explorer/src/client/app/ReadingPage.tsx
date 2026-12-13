// Examinations, subjects, Checks and the brief share the sheet's generation.
// A different generation replaces the sheet. A switch of standing replaces the body and keeps the switch in place.
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Standing } from '../../domain/reading.ts';
import { ShownReading, useLaterReading, useSheet } from '../data/reading.tsx';
import { SheetView } from '../features/sheet/SheetView.tsx';
import { address, placeIn } from './address.ts';
import { Boot } from './Boot.tsx';

const standingIn = (params: URLSearchParams): Standing => Standing.catch('recorded').parse(params.get('standing'));

export function ReadingPage() {
  const [params, setParams] = useSearchParams();
  const standing = standingIn(params);
  const [round, setRound] = useState(0);
  const { sheet, failure } = useSheet(standing, round);
  // The generation a thing read found no longer kept: a later reading is ready.
  const [notKept, setNotKept] = useState<string | null>(null);
  const later = useLaterReading(sheet?.generation ?? '') || (sheet !== null && notKept === sheet.generation);
  if (failure) return <Boot message={failure} />;
  if (!sheet) return <Boot message="Reading the project…" />;
  const place = placeIn(params, sheet);
  return (
    <ShownReading standing={sheet.standing} generation={sheet.generation} onNotKept={() => setNotKept(sheet.generation)}>
      <SheetView
        key={sheet.generation}
        sheet={sheet}
        place={place}
        standing={standing}
        onSwitch={(next) => setParams(address(next, place).search)}
        later={later}
        onLater={() => setRound((n) => n + 1)}
      />
    </ShownReading>
  );
}
