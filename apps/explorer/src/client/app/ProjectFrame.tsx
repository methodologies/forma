import type { ReactNode } from 'react';
import { Button } from 'react-aria-components';
import type { Sheet } from '../../domain/reading.ts';
import { ProjectSearch } from '../ProjectSearch.tsx';
import { Mark, To } from '../primitives.tsx';
import { systemAt, type Route, type View } from '../route.ts';
import { Help } from './Help.tsx';

export interface Frame {
  sheet: Sheet;
  route: Route;
  home: Route;
  view?: View;
}

export interface Update {
  offline: boolean;
  changed: boolean;
  failed: boolean;
  loading: boolean;
  reload: () => void;
}

function ReadingStatus({ sheet, update }: { sheet: Sheet; update: Update }) {
  if (update.offline) return <span>Offline<time dateTime={sheet.computedAt}> · {sheet.computedAt.slice(0, 10)}</time></span>;
  if (!update.changed && !update.failed) return <>Live</>;
  return <Button className="plain" isPending={update.loading} onPress={update.reload}>
    {update.changed ? 'Load new reading' : 'Refresh'}
  </Button>;
}

function ProjectNav({ sheet, home, route, view }: Frame) {
  const starting = !!sheet.system.accounts?.length && !sheet.theories.length;
  const directory = !route.theory || route.theory === '*' ? { scope: route.scope, under: route.under } : {};
  const outstanding = sheet.theories.reduce((n, t) => n + t.review.length, sheet.issues.length);
  return <nav className="globalLinks" aria-label="Project">
    {home.view === 'system' && <To to={systemAt()} current={view === 'system'}>System</To>}
    {!starting && <>
      <To to={{ view: 'project', ...directory }} current={view === 'project'}>Theories</To>
      <To to={{ view: 'checks', ...directory }} current={view === 'checks'}>Checks</To>
      <To to={{ view: 'subjects', ...directory }} current={view === 'subjects'}>Subjects</To>
    </>}
    <To to={{ view: 'files', ...directory }} current={view === 'files'}>Files</To>
    <To to={{ view: 'review', ...directory }} current={view === 'review'} label={'Project review · ' + outstanding}>
      Review{outstanding > 0 && <span className="attention"> {outstanding}</span>}
    </To>
  </nav>;
}

function skipToReading() {
  const main = document.querySelector('main');
  main?.focus({ preventScroll: true });
  main?.scrollIntoView({ block: 'start' });
}

export function ProjectFrame({ frame, update, children }: { frame: Frame; update: Update; children: ReactNode }) {
  const { sheet, route, home, view } = frame;
  const { offline } = update;
  return <div className="sheet">
    <Button className="skip tool" onPress={skipToReading}>Skip to reading</Button>
    <header className="strip">
      <To className="brand" to={home}><Mark />Forma</To>
      <ProjectNav {...frame} />
      <div className="tools">
        <div className="mode" aria-live="polite"><ReadingStatus sheet={sheet} update={update} /></div>
        <ProjectSearch sheet={sheet} />
        <Help />
      </div>
    </header>
    {children}
    <footer>
      <span>Forma {sheet.build.split('+')[0]} · {offline ? 'Captured' : 'Updated'} <time dateTime={sheet.computedAt}>
        {sheet.computedAt.slice(0, 16).replace('T', ' ')} UTC</time></span>
      {offline && <span>Later changes are outside this copy.</span>}
      {(view !== home.view || route.part || route.group || route.under || route.scope) &&
        <To to={home}>{home.view === 'system' ? 'Return to the system' : 'Return to the theories'}</To>}
    </footer>
  </div>;
}
