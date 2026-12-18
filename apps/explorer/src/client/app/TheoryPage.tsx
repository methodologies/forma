import { lazy } from 'react';
import type { Outline, Sheet, Theory } from '../../domain/reading.ts';
import { partAt, partName } from '../../domain/system.ts';
import { theoryLabel } from '../Filters.tsx';
import { Review } from '../Review.tsx';
import { TheoryMap } from '../Map.tsx';
import { Placements } from '../Directory.tsx';
import { Missing, To } from '../primitives.tsx';
import { systemAt, type Go, type Route, type View } from '../route.ts';
import type { Detail } from '../reading/hooks.ts';

const Compare = lazy(() => import('../Compare.tsx').then(({ Compare }) => ({ default: Compare })));
const Experiments = lazy(() => import('../Experiments.tsx').then(({ Experiments }) => ({ default: Experiments })));
const Findings = lazy(() => import('../Findings.tsx').then(({ Findings }) => ({ default: Findings })));
const Intent = lazy(() => import('../Intent.tsx').then(({ Intent }) => ({ default: Intent })));
const Models = lazy(() => import('../Models.tsx').then(({ Models }) => ({ default: Models })));

const pages: [View, string][] = [
  ['map', 'Map'], ['experiments', 'Experiments'], ['models', 'Models'],
  ['intent', 'Intent'], ['compare', 'Compare'], ['review', 'Review'],
];

export default function TheoryPage({ t, outline, sheet, route, go, other }: {
  t: Theory; outline: Outline; sheet: Sheet; route: Route; go: Go; other: Detail;
}) {
  const page = route.view ?? (route.finding || route.inset ? 'findings' : route.experiment ? 'experiments' : 'map');
  if (page !== 'findings' && !pages.some(([id]) => id === page)) return <Missing item="Reading" to={{ theory: t.key }}>Read the theory</Missing>;
  const part = route.part && partAt(sheet.system, route.part);
  const props = { t, sheet, route, outline, go };
  return <>
    <div className="heading">
      <div className="caption">{sheet.view.title && <span className="projectName">{sheet.view.title}</span>}
        {part && <span className="projectName"><To to={systemAt(part.id)}>{partName(sheet.system, part.id)}</To></span>}
        <span className="breadcrumb">{theoryLabel(t.key)}</span></div>
      <h1>{t.title}</h1>
      <Placements sheet={sheet} theory={t.key} />
      <nav className="localLinks" aria-label="Theory sections">
        {pages.map(([id, label]) => <To key={id} to={{ theory: t.key, view: id, part: route.part }}
          current={page === id || page === 'findings' && id === 'map'}>
          {label}{id === 'review' && !!t.review.length && ' ' + t.review.length}
        </To>)}
      </nav>
    </div>
    {page === 'findings' && <Findings {...props} />}
    {page === 'map' && <TheoryMap t={outline} sheet={sheet} route={route} go={go} />}
    {page === 'experiments' && <Experiments {...props} />}
    {page === 'models' && <Models {...props} />}
    {page === 'intent' && <Intent {...props} />}
    {page === 'review' && <Review sheet={sheet} route={route} go={go} local={t.key} />}
    {page === 'compare' && <Compare {...props} other={other} />}
  </>;
}
