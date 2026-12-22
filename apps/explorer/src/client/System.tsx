import type { ReactNode } from 'react';
import { evidenceKinds } from '../../../../library/src/wording.mjs';
import { kinds, kindTitle, lists } from '../domain/accounts.ts';
import type { Outline, Sheet } from '../domain/reading.ts';
import { connections, containers, kindName, partAt, partName, partScope, representation,
  type Interaction, type Part, type Participant, type System } from '../domain/system.ts';
import { Elsewhere, List } from './components/Entries.tsx';
import { accountFor, TopicReading } from './components/Reading.tsx';
import { IntentContext } from './components/Context.tsx';
import { TopicLink } from './components/links.tsx';
import { Pager, pageRange, pageSize } from './Directory.tsx';
import { theoryLabel, type Page } from './Filters.tsx';
import { Empty, Missing, Passage, Reopen, State, To, Unread } from './primitives.tsx';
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
      <h4>{evidenceKinds[q.operation]} · {q.id}</h4>
      {program ? <p>The experiment names {part.id === via ? partName(system, via) : <Name system={system} id={via} />}
        {q.operation === 'test' ? ' as the program to drive.' : ' as the source of the recording.'}</p> : via.includes('/') ?
        <p>The experiment {q.account?.assumes?.includes(via) ? 'assumes' : 'examines'} <TopicLink system={system} address={via} />.</p> :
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
  // A participant shares behaviours that others own, and has to keep
  // some of their assumptions. Put each beside the component's own.
  const elsewhere = [
    { kind: 'behaviour', id: 'related', name: 'Related behaviours', items: part.participatesIn ?? [] },
    { kind: 'assumption', id: 'expected', name: 'Expected by others', items: part.expectedBy ?? [] },
  ] as const;
  for (const kind of kinds) {
    const own = account?.[lists[kind]] ?? [];
    const others = elsewhere.find((v) => v.kind === kind);
    const items = others?.items ?? [];
    if (own.length) sections.push({
      id: lists[kind], name: kindTitle[kind], total: own.length + items.length,
      show: (start, end) => <>
        {start < own.length && <List component={part.id} items={own.slice(start, end)} />}
        {!!items.length && end > own.length && <section className="accountBranch">
          <h2>{others!.name}</h2>
          <Elsewhere system={system} items={items.slice(Math.max(0, start - own.length), end - own.length)} />
        </section>}
      </>,
    });
  }
  const alone = elsewhere.filter((v) => v.items.length && !account?.[lists[v.kind]].length);
  const children = parts('component');
  if (children.total) sections.push(children);
  if (theories.length || (!account && !alone.length)) sections.push({
    id: 'theories', name: 'Related theories', total: theories.length, show: (start, end) => theories.length ?
      theories.slice(start, end).map(({ t, findings }) => <Related {...{ system, part, t, findings }} key={t.key} />) :
      <Empty title="No theory refers to this part">The declaration describes the system. It carries no evidence by itself.</Empty>,
  });
  for (const { id, name, items } of alone) sections.push({
    id, name, total: items.length, show: (start, end) => <Elsewhere system={system} items={items.slice(start, end)} />,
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
  if (kinds.some((kind) => route[kind] !== undefined) || route.state !== undefined)
    return <TopicReading {...page} />;
  const part = route.part !== undefined ? partAt(sheet.system, route.part) : undefined;
  if (!part && route.part !== undefined) return <Missing item="System entry" sheet={sheet} to={systemAt()}>Return to the system</Missing>;
  const options = choices(sheet, part);
  const section = route.group ? options.find((o) => o.id === route.group) : options[0];
  const root = sheet.system.participants.find((p) => p.kind === 'component' && !p.within);
  const home = !part && options.find((o) => o.id === 'component')?.total === 1 && root && root.name === sheet.view.title &&
    sheet.system.participants.some((p) => p.within === root.id) ? root : undefined;
  const own = section?.id === 'component' ? home : undefined;
  const account = home && accountFor(sheet, home.id);
  const base: Route = systemAt(route.part);
  if (!options.length) return <Missing item="System" sheet={sheet} to={{ view: 'project' }}>Open the theories</Missing>;
  const contents = own && sheet.system.participants.filter((p) => p.within === own.id).sort(byName);
  const range = pageRange(contents?.length ?? section?.total ?? 0, route);
  const pager = <Pager route={{ ...base, group: section?.id }} {...range} />;
  return <>
    <Heading {...{ sheet, part, own }} />
    <nav className="filters systemSections" aria-label="Browse the system">
      {options.map((o) => <To key={o.id} to={{ ...base, group: o.id }} current={section === o}>{o.name}</To>)}
      {account && kinds.map((kind) => !!account[lists[kind]].length &&
        <To key={kind} to={{ ...systemAt(account.component), group: lists[kind] }}>{kindTitle[kind]}</To>)}
    </nav>
    <Unread sheet={sheet} />
    {pager}
    {!section ? <Missing item="System group" to={base}>Reset</Missing> : contents ?
      <Participants system={sheet.system} entries={contents.slice(range.start, range.start + pageSize)} /> :
      section.show(range.start, range.start + pageSize)}
    {pager}
  </>;
}
