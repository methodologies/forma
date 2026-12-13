// One sheet for Forma’s examinations, shared subjects, optional Checks and design brief.
import { Fragment, useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import type { Sheet } from '../../../domain/reading.ts';
import { declarationId, questionId, type Place } from '../../app/address.ts';
import { reveal } from '../../app/inPageLinks.ts';
import { OpenedThingContext } from '../../ui/opening/OpenedThings.tsx';
import { ComparisonContext, useComparisonVisit } from '../checks/comparisonVisit.ts';
import { CitedBy } from '../checks/DesignCitation.tsx';
import { FormalReading } from '../checks/FormalReading.tsx';
import { DocumentTitle } from '../document/DocumentTitle.tsx';
import { ListsAtTheEnd } from '../lists/Lists.tsx';
import { Passage } from '../section/Passage.tsx';
import { OpenedThing } from '../things/OpenedThing.tsx';
import type { TitleBlockProps } from '../top/TitleBlock.tsx';
import { Top } from '../top/Top.tsx';
import { SheetContext } from './ReadingLink.tsx';
import styles from './SheetView.module.css';

export function SheetView({ sheet, place, ...block }: { sheet: Sheet; place: Place } & Omit<TitleBlockProps, 'block'>) {
  const missingSection = place.kind === 'brief' && !!place.id &&
    !sheet.documents.some((d) => d.sections.some((s) => s.id === place.id));
  const { key, search } = useLocation();
  // A pasted hash can carry the same browser history key as the previous address.
  const address = key + search;
  const visit = useComparisonVisit(address, place.kind === 'compare', sheet.standing);
  useDestination(place, address, missingSection, visit, block.standing);
  return (
    <SheetContext value={sheet}>
      <OpenedThingContext value={OpenedThing}>
        <main className={styles.sheet} data-standing={sheet.standing} data-generation={sheet.generation}>
          <Top sheet={sheet} place={place} {...block} />
          {missingSection && <p role="status">The selected passage is missing from this reading.</p>}
          {place.kind === 'brief' ? <Brief key={sheet.standing} sheet={sheet} /> : (
            <ComparisonContext value={visit} key={sheet.standing}><FormalReading place={place} /></ComparisonContext>
          )}
        </main>
      </OpenedThingContext>
    </SheetContext>
  );
}

// Deep links reach their section on reload as well as on navigation. A plain launch starts at the masthead.
function useDestination(
  place: Place, address: string, missingSection: boolean, visit: ReturnType<typeof useComparisonVisit>, standing: Sheet['standing'],
) {
  const previous = useRef<{ key: string; place: Place; standing: Sheet['standing'] } | null>(null);
  useEffect(() => {
    const from = previous.current;
    if (from?.key === address) return;
    previous.current = { key: address, place, standing };
    // The active selector still owns focus when the new reading replaces the one below it.
    if (place.kind === 'brief' && from?.place.kind === 'brief' &&
      (from.place.id ?? '') === (place.id ?? '') && from.standing !== standing) return;
    const initial = !from;
    const picking = place.kind === 'compare' && from?.place.kind === 'compare';
    if (visit?.origin) {
      const link = document.getElementById(visit.origin);
      visit.origin = undefined;
      if (link) return reveal(link, true, 'instant');
    }
    let id: string | undefined;
    if (place.kind === 'examination') {
      if (place.question) id = questionId(place.question);
      else if (place.declaration) id = declarationId(place.declaration);
      else if (place.transition) id = 'transitions';
    }
    if (place.kind === 'brief' && place.id) id = missingSection ? 'reading-title' : place.id;
    if (!id && (initial || picking)) return;
    const target = (id && document.getElementById(id)) || document.getElementById('reading-title');
    if (target) reveal(target, !!id, initial ? 'instant' : undefined);
  }, [address, place, missingSection, visit, standing]);
}

function Brief({ sheet }: { sheet: Sheet }) {
  return (
    <>
      {sheet.documents.map((document) => (
        <Fragment key={document.number}>
          <DocumentTitle document={document} />
          <CitedBy path={document.path} />
          {document.sections.map((section) => (
            <Passage key={section.id} section={section} />
          ))}
        </Fragment>
      ))}
      <ListsAtTheEnd lists={sheet.lists} />
    </>
  );
}
