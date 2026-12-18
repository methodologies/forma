import { lazy, Suspense, useEffect } from 'react';
import { RouterProvider } from 'react-aria-components';
import type { Sheet } from '../../domain/reading.ts';
import { partName } from '../../domain/system.ts';
import { accountFor } from '../components/Reading.tsx';
import { theoryLabel } from '../Filters.tsx';
import { Missing } from '../primitives.tsx';
import type { Reader } from '../reading/atoms.ts';
import { useTheory, type useSheet } from '../reading/hooks.ts';
import { systemAt, usePlace, useRoute, type Route } from '../route.ts';
import { ProjectFrame, type Frame } from './ProjectFrame.tsx';

const System = lazy(() => import('../System.tsx').then(({ SystemReading }) => ({ default: SystemReading })));
const Directory = lazy(() => import('../Project.tsx').then(({ Index }) => ({ default: Index })));
const TheoryPage = lazy(() => import('./TheoryPage.tsx'));

function frameFor(sheet: Sheet, route: Route): Frame {
  const home: Route = sheet.system.participants.length ? systemAt() : { view: 'project' };
  const project = route.theory === undefined || route.theory === '*';
  const view = project ? route.view ?? (Object.keys(route).length ? 'project' : home.view) : undefined;
  return { sheet, home, route, view };
}

function pageTitle({ route, sheet }: Frame) {
  const section = route.view && route.view !== 'project' ?
    route.view[0]!.toUpperCase() + route.view.slice(1) : undefined;
  const part = route.part && partName(sheet.system, route.part);
  const account = route.part ? accountFor(sheet, route.part) : undefined;
  const heading = account?.behaviours.find((b) => b.id === route.behaviour)?.title ??
    account?.claims.find((p) => p.id === route.claim)?.title;
  const subject = route.experiment ?? route.file ?? route.subject ?? route.finding ?? route.model ?? part;
  const theory = route.theory && route.theory !== '*' ? theoryLabel(route.theory) : 'Project';
  return [heading, subject, route.run && 'Run ' + route.run, section, theory, sheet.view.title, 'Forma'].filter(Boolean).join(' · ');
}

type Visit = ReturnType<typeof useRoute>;

// Commit focus and position only when the requested page and its data are
// present. Suspense keeps this effect out of the loading placeholder.
function RestorePlace({ visit, place }: Visit) {
  usePlace(visit, true, place);
  return null;
}

type Props = ReturnType<typeof useSheet> & { reader: Reader; sheet: Sheet };

export function Workspace({ reader, sheet, error, refresh, changed, loading }: Props) {
  const visit = useRoute();
  const { route, go, navigate, remember } = visit;
  const frame = frameFor(sheet, route);
  const outline = sheet.theories.find((t) => t.key === route.theory);
  const selected = useTheory(reader, sheet.generation, outline?.key);
  const second = route.view === 'compare' && outline && route.other !== route.theory && sheet.theories.some((t) => t.key === route.other)
    ? route.other : undefined;
  const other = useTheory(reader, sheet.generation, second);
  const ready = (!outline || selected.error || selected.theory) && (!second || other.theory || other.error);
  const browsing = !!frame.view && !route.file && !route.subject && !route.link && !route.part;
  useEffect(() => {
    if (changed && browsing && !error && !loading) refresh();
  }, [browsing, changed, error, loading, refresh]);
  const title = pageTitle(frame);
  useEffect(() => { document.title = title; }, [title]);

  function page() {
    if (frame.view === 'system') return <System {...{ sheet, route, go }} />;
    if (frame.view) return <Directory {...{ sheet, route, go }} />;
    if (!outline) return <Missing item="Theory" to={{ view: 'project' }}>Browse the theories</Missing>;
    if (selected.error) return <p className="notice" role="alert">{selected.error}</p>;
    if (!selected.theory) return <p className="empty" role="status">Reading {theoryLabel(outline.key)}…</p>;
    return <TheoryPage t={selected.theory} {...{ sheet, outline, route, go, other }} />;
  }

  const update = {
    offline: reader.offline, changed, loading, failed: !!(error || selected.error || other.error),
    reload: () => {
      remember();
      // A transient failure can leave the sheet unchanged. Its detail
      // atoms would otherwise keep the failed response on refresh.
      if (!changed && selected.error) selected.retry();
      if (!changed && other.error) other.retry();
      refresh();
    },
  };
  return <RouterProvider navigate={navigate}>
    <ProjectFrame frame={frame} update={update}>
      <main tabIndex={-1} key={visit.visit}>
        {error && <p role="alert" className="notice">{error}</p>}
        <Suspense fallback={<p className="empty" role="status">Opening the reading…</p>}>
          {page()}
          {ready && <RestorePlace {...visit} />}
        </Suspense>
      </main>
    </ProjectFrame>
  </RouterProvider>;
}
