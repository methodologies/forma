import type { ReactNode } from 'react';
import type { Outline, Sheet } from '../domain/reading.ts';
import { connections, containers, evidenceKind, kindName, partAt, partName, partScope, representation,
  type Interaction, type Part, type Participant, type System } from '../domain/system.ts';
import { accountFor, groupName, List, TopicReading } from './components/Reading.tsx';
import { TopicLink } from './components/links.tsx';
import { IntentContext } from './components/Context.tsx';
import { Pager, pageRange, pageSize } from './Directory.tsx';
import { theoryLabel, type Page } from './Filters.tsx';
import { Empty, Missing, Passage, Reopen, State, To } from './primitives.tsx';
import { systemAt, type Route } from './route.ts';

function Name({ system, id }: { system: System; id: string }) {
  return <To to={systemAt(id)}>{partName(system, id)}</To>;
}

function Direction({ system, edge }: { system: System; edge: Interaction }) {
  return <span className="direction">
    <Name system={system} id={edge.from} /><span aria-hidden="true">→</span><span className="sr">to</span>
    <Name system={system} id={edge.to} />
  </span>;
}

const byName = (a: Participant, b: Participant) => a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id, 'en');

function Participants({ system, entries }: { system: System; entries: readonly Participant[] }) {
  return <ul className="participants">
    {entries.map((p) => {
      const children = system.participants.filter((v) => v.within === p.id).sort(byName);
      return <li key={p.id}>
        <h2><Name system={system} id={p.id} /></h2>
        {children.length > 0 && <ul aria-label={'Inside ' + p.name}>
          {children.slice(0, pageSize).map((child) => <li key={child.id}>
            <Name system={system} id={child.id} />
            {system.participants.some((v) => v.within === child.id) && <span aria-hidden="true"> ›</span>}
          </li>)}
          {children.length > pageSize && <li><To to={systemAt(p.id)}>All {children.length} components</To></li>}
        </ul>}
      </li>;
    })}
  </ul>;
}

function Interactions({ system, entries }: { system: System; entries: readonly Interaction[] }) {
  return <>
    <p className="preface asideText">These are declared interactions. Their order here gives no sequence of events.</p>
    {entries.map((edge) => <Passage key={edge.id} className="exchange" margin={<Direction system={system} edge={edge} />}>
      <h2><Name system={system} id={edge.id} /></h2>
    </Passage>)}
  </>;
}

function Resources({ sheet, part, start, end }: { sheet: Sheet; part: Part; start: number; end: number }) {
  const account = accountFor(sheet, part.id);
  const files = part.files.slice(start, end);
  const intent = part.intent.slice(Math.max(0, start - part.files.length), Math.max(0, end - part.files.length));
  const location = (path: string, text: string) => sheet.files.some((f) => f.path === path)
    ? <To to={{ view: 'files', file: path }}>{text}</To> : text;
  return <Passage margin={<>
    <h3 className="eyeline">Declared in</h3><code>{location(part.source, part.source)}</code>
    <p>A declaration locates the work. Follow a file to see which experiments depend on it.</p>
  </>}>
    {account && start === 0 && <>
      {account.source && <p><code>{location(account.source, account.source)}</code></p>}
      <IntentContext sheet={sheet} items={account.intent} />
    </>}
    {!!files.length && <><h2>Files</h2>{files.map((f) => <p key={f.path}>
      <code>{location(f.path, f.path)}</code>{!f.available && ' · Unavailable'}</p>)}</>}
    {!!intent.length && <><h2>Intent records</h2>{intent.map((r) => <p key={r.path}>
      {location(r.path, r.title)}<br /><code>{r.path}</code></p>)}</>}
  </Passage>;
}

function Related({ system, part, t, findings }: {
  system: System; part: Part; t: Outline; findings: ReturnType<typeof connections>;
}) {
  const to = { theory: t.key, part: part.id };
  return <section className="related">
    <div className="relatedHead">
      <div className="caption">Theory · {theoryLabel(t.key)}</div>
      <h2><To to={to}>{t.title}</To></h2>
      {t.context && <p>{t.context}</p>}
    </div>
    {findings.map(({ finding: f, experiment: q, via, program }) => <Passage key={f.id} margin={<>
      <h4>{evidenceKind(q.operation)} · {q.id}</h4>
      {program ? <p>The experiment names {part.id === via ? partName(system, via) : <Name system={system} id={via} />}
        {q.operation === 'test' ? ' as the program to drive.' : ' as the source of the recording.'}</p> :
        <p>The model refers to {part.id === via ? partName(system, via) :
          <>“<Name system={system} id={via} />”</>}.</p>}
      {q.represents && <p className="caption">Model · {representation[q.represents]}</p>}
    </>}>
      <div className="caption">Finding{f.state !== 'current' && <> · <State state={f.state} /></>}</div>
      <h3><To to={{ ...to, view: 'findings', finding: f.id }}>{f.conclusion}</To></h3>
      <Reopen when={f.reopen} />
    </Passage>)}
    {!findings.length && <p className="preface asideText">
      {t.findings.length ? 'No finding cites an experiment currently attached to this part.' : 'No finding recorded yet.'}
      <To to={to}>Open the theory map</To></p>}
  </section>;
}

type Section = { id: string; name: string; total: number; show: (start: number, end: number) => ReactNode };
function choices(sheet: Sheet, part?: Part): Section[] {
  const system = sheet.system;
  const parts = (kind: Participant['kind']): Section => {
    const entries = system.participants.filter((p) => p.kind === kind && p.within === part?.id).sort(byName);
    return { id: kind, name: kindName[kind], total: entries.length, show: (start, end) =>
      <Participants system={system} entries={entries.slice(start, end)} /> };
  };
  const edges = system.interactions.filter((i) => !part || i.from === part.id || i.to === part.id)
    .sort((a, b) => a.title.localeCompare(b.title, 'en'));
  const interactions: Section = { id: 'interaction', name: kindName.interaction, total: edges.length,
    show: (start, end) => <Interactions system={system} entries={edges.slice(start, end)} /> };
  if (!part) return [parts('component'), parts('actor'), parts('external'), interactions].filter((s) => s.total);
  const attached = new Set(part.theories);
  const scope = partScope(system, part);
  const theories = sheet.theories.filter((t) => attached.has(t.key)).map((t) => {
    const findings = connections(scope, t).sort((a, b) => Number(b.program) - Number(a.program));
    return { t, findings, direct: findings.some((f) => f.program) };
  }).sort((a, b) => Number(b.direct) - Number(a.direct) || a.t.title.localeCompare(b.t.title, 'en'));
  const sections: Section[] = [];
  const account = accountFor(sheet, part.id);
  const local = account?.behaviours ?? [];
  const related = part.participatesIn ?? [];
  const others = (start: number, end: number) => <ul className="accountList">
    {related.slice(start, end).map(({ component, id }) => {
      const address = component + '/' + id;
      return <li key={address}><TopicLink system={system} kind="behaviour" address={address} /></li>;
    })}
  </ul>;
  if (local.length) sections.push({
    id: 'behaviours', name: groupName.behaviour, total: local.length + related.length,
    show: (start, end) => <>
      {start < local.length && <List component={part.id} items={local.slice(start, end)} />}
      {!!related.length && end > local.length && <section className="accountBranch">
        <h2>Related behaviours</h2>
        {others(Math.max(0, start - local.length), end - local.length)}
      </section>}
    </>,
  });
  if (account?.claims.length) sections.push({
    id: 'claims', name: groupName.claim, total: account.claims.length, show: (start, end) =>
      <List component={part.id} items={account.claims.slice(start, end)} />,
  });
  const children = parts('component');
  if (children.total) sections.push(children);
  if (theories.length || (!account && !related.length)) sections.push({
    id: 'theories', name: 'Related theories', total: theories.length, show: (start, end) => theories.length ?
      theories.slice(start, end).map(({ t, findings }) => <Related {...{ system, part, t, findings }} key={t.key} />) :
      <Empty title="No theory refers to this part">The declaration describes the system. It carries no evidence by itself.</Empty>,
  });
  if (!local.length && related.length) sections.push({
    id: 'related', name: 'Related behaviours', total: related.length, show: others,
  });
  if (interactions.total) sections.push(interactions);
  const intent = part.intent.length || account?.intent.length;
  const files = part.files.length || account?.source;
  if (files || intent || !sections.length) sections.push({
    id: 'sources', name: files && intent ? 'Files and Intent' : files ? 'Files' : intent ? 'Intent records' : 'Sources',
    total: part.files.length + part.intent.length, show: (start, end) => <Resources {...{ sheet, part, start, end }} />,
  });
  return sections;
}

function Heading({ sheet, part, own }: { sheet: Sheet; part?: Part; own?: Participant }) {
  const { system, view } = sheet;
  if (!part) return <div className="indexHead"><h1>{own ?
    <To to={{ ...systemAt(own.id), group: accountFor(sheet, own.id) ? undefined : 'theories' }}>{partName(system, own.id)}</To> : view.title ?? 'System'}</h1></div>;
  const account = accountFor(sheet, part.id);
  const kind = 'kind' in part ? part.kind : 'interaction';
  const parents = 'kind' in part ? containers(system, part) : [];
  const repeatsTitle = view.title && (parents[0]?.name === view.title || 'name' in part && part.name === view.title);
  return <div className="partHead">
    <nav className="ancestry" aria-label="System path">
      {!repeatsTitle && <To to={systemAt()}>{view.title ?? 'System'}</To>}
      <To to={{ view: 'system', group: kind }}>{kindName[kind]}</To>
      {parents.map((p) => <Name key={p.id} system={system} id={p.id} />)}
    </nav>
    <h1>{partName(system, part.id)}</h1>
    {account?.responsibility && <p className="responsibility">{account.responsibility}</p>}
    {'from' in part && <Direction system={system} edge={part} />}
  </div>;
}

export function SystemReading(page: Page) {
  const { sheet, route } = page;
  if (route.behaviour !== undefined || route.claim !== undefined || route.state !== undefined)
    return <TopicReading {...page} />;
  const part = route.part !== undefined ? partAt(sheet.system, route.part) : undefined;
  if (!part && route.part !== undefined) return <Missing item="System entry" to={systemAt()}>Return to the system</Missing>;
  const options = choices(sheet, part);
  const section = route.group ? options.find((o) => o.id === route.group) : options[0];
  const root = sheet.system.participants.find((p) => p.kind === 'component' && !p.within);
  const home = !part && options.find((o) => o.id === 'component')?.total === 1 && root && root.name === sheet.view.title &&
    sheet.system.participants.some((p) => p.within === root.id) ? root : undefined;
  const own = section?.id === 'component' ? home : undefined;
  const account = home && accountFor(sheet, home.id);
  const base: Route = systemAt(route.part);
  if (!options.length) return <Missing item="System" to={{ view: 'project' }}>Open the theories</Missing>;
  const contents = own && sheet.system.participants.filter((p) => p.within === own.id).sort(byName);
  const range = pageRange(contents?.length ?? section?.total ?? 0, route);
  const pager = <Pager route={{ ...base, group: section?.id }} {...range} />;
  return <>
    <Heading {...{ sheet, part, own }} />
    <nav className="filters systemSections" aria-label="Browse the system">
      {options.map((o) => <To key={o.id} to={{ ...base, group: o.id }} current={section === o}>{o.name}</To>)}
      {account && !!account.behaviours.length &&
        <To to={{ ...systemAt(account.component), group: 'behaviours' }}>Behaviours</To>}
      {account && !!account.claims.length &&
        <To to={{ ...systemAt(account.component), group: 'claims' }}>Claims</To>}
    </nav>
    {sheet.issues.length > 0 && <p className="notice">
      <To to={{ view: 'review' }}>Some records could not be read.</To> Connections may be missing.</p>}
    {pager}
    {!section ? <Missing item="System group" to={base}>Reset</Missing> : contents ?
      <Participants system={sheet.system} entries={contents.slice(range.start, range.start + pageSize)} /> :
      section.show(range.start, range.start + pageSize)}
    {pager}
  </>;
}
