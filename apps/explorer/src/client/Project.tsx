import { Button } from 'react-aria-components';
import type { Group, Outline } from '../domain/reading.ts';
import { Empty, Missing, Passage, State, To } from './primitives.tsx';
import { directory, slicePage, Pager, unavailableList } from './Directory.tsx';
import { CheckTopics, SubjectLink } from './components/links.tsx';
import { Files } from './Files.tsx';
import { modelAt, experimentAt, type Route } from './route.ts';
import { Filters, type Page, GroupTitle, theoryLabel } from './Filters.tsx';
import { Review, WorkList } from './Review.tsx';

const plural = (n: number, unit: string) => n + ' ' + unit + (n === 1 ? '' : 's');
function Jump({ theory, ids }: { theory: string; ids: readonly string[] }) {
  return <span className="jumps">{ids.map((id) => <To to={experimentAt(theory, id)} key={id}>{id}</To>)}</span>;
}

function Shape({ t }: { t: Outline }) {
  const key = t.key;
  const analysis = t.experiments.filter((q) => q.group === 'analysis');
  return <div className="shape">
    <div className="noteHead"><To to={{ theory: key, view: 'map' }}>Theory map</To>
      {t.links.length > 0 && <To to={{ theory: key, view: 'intent' }}>{plural(t.links.length, 'Intent Check')}</To>}
      {t.review.length > 0 && <To to={{ theory: key, view: 'review' }}>{t.review.length} to review</To>}
    </div>
    {t.models.map((m, i) => {
      const own = t.experiments.filter((q) => q.from === m.ref);
      const targets = [...new Set(own.flatMap((q) => q.refinement ? [q.refinement.against] : []))];
      const adjacent = targets.length === 1 && t.models[i - 1]?.ref === targets[0];
      return <div className="modelGroup" key={m.ref}>
        {adjacent && <div className="relation">
          <span>↑ Refinement</span><Jump theory={key} ids={own.filter((q) => q.refinement).map((q) => q.id)} />
        </div>}
        <div className="modelName"><span>{m.role}</span>
          <To to={modelAt(m.ref)}>{m.id}</To></div>
        {!adjacent && targets.map((ref) => <div className="relation" key={ref}>
          <span>Refines <To to={modelAt(ref)}>{ref.startsWith(key + '#') ? ref.slice(key.length + 1) : theoryLabel(ref)}</To></span>
          <Jump theory={key} ids={own.filter((q) => q.refinement?.against === ref).map((q) => q.id)} />
        </div>)}
        {['trace', 'test'].map((kind) => {
          const ids = own.filter((q) => q.operation === kind).map((q) => q.id);
          return ids.length > 0 && <div className="relation" key={kind}>
            <span>↕ {kind === 'trace' ? 'Trace' : 'Drive test'}</span><Jump theory={key} ids={ids} />
          </div>;
        })}
      </div>;
    })}
    {analysis.length > 0 && <div className="analysis"><span>Analysis</span>
      <Jump theory={key} ids={analysis.map((q) => q.id)} /></div>}
    {!t.experiments.length && <p>No executable experiment yet.</p>}
  </div>;
}

type List = Page & { groups: readonly Group[] };

function Density({ route, go, sheet }: Page) {
  const layout = route.layout ?? (sheet.theories.length > 2 ? 'list' : 'map');
  return <div className="layoutSwitch" role="group" aria-label="Project layout">
    {['list', 'map'].map((name) => <Button key={name} aria-pressed={layout === name}
      onPress={() => go({ ...route, layout: name }, 'adjust')}>{name === 'list' ? 'List' : 'Map'}</Button>)}
  </div>;
}

function Summary({ t, route }: { t: Outline; route: Route }) {
  return <article className="summaryRow">
    <div>
      <div className="caption">{!route.scope ? <To to={{ under: route.under, scope: t.key, layout: route.layout }}
        label={'Filter by ' + theoryLabel(t.key)}>{theoryLabel(t.key)}</To> : theoryLabel(t.key)}</div>
      <h3 className="indexTitle"><To to={{ theory: t.key }}>{t.title}</To></h3>
    </div>
    <div className="summaryLinks">
      <To to={{ theory: t.key, view: 'map' }}>Map</To>
      <To to={{ theory: t.key, view: 'findings' }}>{plural(t.findings.length, 'finding')}</To>
      <To to={{ theory: t.key, view: 'experiments' }}>{plural(t.experiments.length, 'experiment')}</To>
      {t.links.length > 0 && <To to={{ scope: t.key, under: route.under, view: 'checks' }}>{plural(t.links.length, 'Check')}</To>}
      {t.review.length > 0 && <To className="attention" to={{ theory: t.key, view: 'review' }}>{t.review.length} to review</To>}
    </div>
  </article>;
}

function Theories({ sheet, groups, route }: List) {
  const list = route.layout ? route.layout === 'list' : sheet.theories.length > 2;
  const theories = new Map(sheet.theories.map((t) => [t.key, t]));
  if (!theories.size && !sheet.issues.length) return <Empty title="Start with an experiment">
    <p>No theories were found in this project. To try a small example from the project directory, run</p>
    <pre className="source" tabIndex={0}>forma --project . init delivery --example</pre></Empty>;
  return <>
    {sheet.issues.length > 0 && <WorkList work={sheet.issues} />}
    {!groups.length && !!theories.size && <p className="empty">No matching theories.</p>}
    {groups.map((group) => <section key={group.name}>
      <GroupTitle group={group} />
      {group.items.map((item) => {
        const t = theories.get(item.id)!;
        return list ? <Summary key={item.id} t={t} route={route} /> : <Passage key={t.key} className="projectEntry" margin={<Shape t={t} />}>
          <div className="eyeline">{!route.scope && theories.size > 1 ?
            <To to={{ under: route.under, scope: t.key, layout: route.layout }} label={'Filter by ' + theoryLabel(t.key)}>{item.label}</To> :
            item.label}</div>
          <h3 className="indexTitle"><To to={{ theory: t.key }}>{t.title}</To></h3>
          {t.context && <p>{t.context}</p>}
          {t.findings.length > 0 ? <ul className="conclusions">{t.findings.map((f) => <li key={f.id}>
            <To to={{ theory: t.key, view: 'findings', finding: f.id }}>{f.conclusion}</To>
            {f.state !== 'current' && <> · <State state={f.state} /></>}
          </li>)}</ul> : <p className="asideText">No conclusions recorded yet. <To to={{ theory: t.key, view: 'experiments' }}>Read the experiments</To></p>}
        </Passage>;
      })}
    </section>)}
  </>;
}

function Subjects({ sheet, groups, route }: List) {
  const subjects = new Map(sheet.subjects.map((s) => [s.id, s]));
  if (route.subject && !subjects.has(route.subject)) return <Missing item="Subject" to={{ view: 'subjects' }}>All subjects</Missing>;
  if (!subjects.size) return <Empty title="No vocabulary declared">Give the premises a name in <code>vocabulary.json</code> to follow them across theories.</Empty>;
  return <>
    {route.subject && <div className="preface"><p>A name can have a different meaning in each theory.</p>
      <To to={{ view: 'subjects', scope: route.scope, under: route.under }}>All subjects</To></div>}
    {!groups.length && <p className="empty">No matching subjects.</p>}
    {groups.map((group) => <section className="terms" key={group.name}>
      <GroupTitle group={group} />
      {group.items.map(({ id }) => {
        const s = subjects.get(id)!;
        return <section key={id} className="term">
          <h3><To to={{ view: 'subjects', subject: id, scope: route.scope, under: route.under }}>{id}</To>
            {s.meanings.length > 1 && <span className="caption">{s.meanings.length} meanings</span>}</h3>
          {s.meanings.map((m) => <Passage key={m.theory} margin={<>
            {m.experiments.length > 0 && <div><h4>Used by</h4><Jump theory={m.theory} ids={m.experiments} /></div>}
            {!m.experiments.length && !m.consumers.length && 'No resolved experiment uses this term.'}
            {m.consumers.map((c) => <div key={c.theory}>
              <h4>Imported by <To to={{ theory: c.theory, view: 'map' }}>{theoryLabel(c.theory)}</To></h4>
              <Jump theory={c.theory} ids={c.experiments} /></div>)}
          </>}>
            <div className="caption"><To to={{ theory: m.theory, view: 'models', subject: id }}>{theoryLabel(m.theory)}</To></div>
            <p>{m.meaning}</p>
            {route.subject && m.refersTo && <SubjectLink system={sheet.system} address={m.refersTo} />}
          </Passage>)}
        </section>;
      })}
    </section>)}
  </>;
}

function Checks({ sheet, groups, route }: List) {
  const checks = new Map(sheet.checks.map((c) => [c.id, c]));
  const theories = new Map(sheet.theories.map((t) => [t.key, t]));
  if (route.link && !checks.has(route.link)) return <Missing item="Check" to={{ view: 'checks' }}>All linked Checks</Missing>;
  if (!checks.size) return <Empty title="No linked Checks">A theory can stand alone. Link an Intent Check to explain which part the evidence addresses.</Empty>;
  return <>
    {route.link && <div className="preface"><p>Each theory addresses part of a Check. Intent owns the decision to apply it.</p>
      <To to={{ view: 'checks', scope: route.scope, under: route.under }}>All linked Checks</To></div>}
    {!groups.length && <p className="empty">No matching Checks.</p>}
    {groups.map((group) => <section key={group.name}>
      <GroupTitle group={group} />
      {group.items.map(({ id, label }) => {
        const c = checks.get(id)!;
        const items = c.theories.map((key) => ({ key, ...theories.get(key)!.links.find((l) => l.id === c.id)! }));
        return <section className="term" key={id}>
          <h3><To to={{ view: 'checks', link: id, scope: route.scope, under: route.under }}>{label}</To></h3>
          {route.link && <CheckTopics sheet={sheet} check={c} />}
          {items.map((l) => <Passage key={l.key} margin={<>
            <h4>Experiments</h4><Jump theory={l.key} ids={l.experiments} />
            {(route.link || checks.size < 5) && <><h4>Left open</h4><p>{l.limits}</p></>}
          </>}>
            <div className="eyeline"><To to={{ theory: l.key, view: 'intent', link: l.id }}>{theoryLabel(l.key)}</To> · <State state={l.state} /></div>
            <p>{l.unavailable && 'Saved · '}<strong>{l.claim}</strong></p>
            {l.savedClaim && <p className="asideText">At linking · {l.savedClaim}</p>}
            {(route.link || checks.size < 5) && <p>{l.because}</p>}
          </Passage>)}
        </section>;
      })}
    </section>)}
  </>;
}

export function Index(props: Page) {
  const { sheet, route, go } = props;
  const view = route.view ?? 'project';
  if (!route.view && (route.experiment || route.run) ||
      view !== 'project' && view !== 'checks' && view !== 'subjects' && view !== 'files' && view !== 'review') {
    return <Missing item="Reading" to={{ view: 'project' }}>Browse the theories</Missing>;
  }
  const title = { project: 'Theories', files: 'Files', review: 'Project review', checks: 'Linked Checks', subjects: 'Subjects' }[view];
  const page = view === 'project' ? 'theories' : view;
  const data = sheet.view.pages[page];
  const selected = view === 'checks' ? route.link : view === 'subjects' ? route.subject : undefined;
  // A direct link to a detail still works if its former list has gone.
  const detail = selected || (view === 'files' && route.file);
  const content = detail || !unavailableList(data, sheet, route) ? view : undefined;
  const filtered = selected ? data.map((g) => ({ ...g, items: g.items.filter((i) => i.id === selected) })).filter((g) => g.items.length) :
    directory(data, sheet, route);
  const { groups, ...range } = slicePage(filtered, route);
  const pager = !detail && content && content !== 'review' && <Pager route={route} {...range} />;
  return <>
    <div className="indexHead"><h1>{title}</h1>{sheet.view.title && <div className="caption">{sheet.view.title}</div>}</div>
    {content !== 'review' && <Filters groups={data} route={route} go={go} sheet={sheet} label={page === 'checks' ? 'Checks' : page}>
      {view === 'project' && !!sheet.theories.length && <Density {...props} />}
    </Filters>}
    {!!sheet.view.warnings?.length && <aside className="notice" aria-label="View warnings">
      <p>{sheet.view.warnings[0]}</p>
      {sheet.view.warnings.length > 1 && <details>
        <summary>All {sheet.view.warnings.length} view warnings</summary>
        {sheet.view.warnings.slice(1).map((message) => <p key={message}>{message}</p>)}
      </details>}
    </aside>}
    {pager}
    {content !== 'review' && content !== 'project' && !!sheet.issues.length &&
      <p className="notice"><To to={{ view: 'review' }}>Some theories could not be read.</To> Their connections may be missing.</p>}
    {content === 'project' && <Theories {...props} groups={groups} />}
    {content === 'review' && <Review {...props} />}
    {content === 'checks' && <Checks {...props} groups={groups} />}
    {content === 'subjects' && <Subjects {...props} groups={groups} />}
    {content === 'files' && <Files {...props} groups={groups} />}
    {pager}
  </>;
}
