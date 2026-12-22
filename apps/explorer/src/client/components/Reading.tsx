import { entryAt, kinds, kindTitle, lists, type Account, type Behaviour } from '../../domain/accounts.ts';
import type { Sheet } from '../../domain/reading.ts';
import { partName } from '../../domain/system.ts';
import { Pager, pageRange, pageSize } from '../Directory.tsx';
import type { Page } from '../Filters.tsx';
import { Fold, Missing, Passage, Rule, To, Unread } from '../primitives.tsx';
import { systemAt, topicAt } from '../route.ts';
import { Context } from './Context.tsx';
import { AssumptionReading, List, PropertyReading } from './Entries.tsx';
import { Position } from './Evidence.tsx';
import { Transitions } from './Transitions.tsx';

function BehaviourReading({ sheet, account, entry, route, go }: Page & { account: Account; entry: Behaviour }) {
  const properties = account.properties.filter((p) => p.behaviours.includes(entry.id));
  const base = topicAt('behaviour', account.component + '/' + entry.id);
  const first = entry.transitions?.[0];
  const theories = new Map(sheet.theories.map((t) => [t.key, t]));
  const addresses = new Set(properties.map((p) => account.component + '/' + p.id));
  const findings = entry.treatments.flatMap(({ theory, experiments }) => {
    const t = theories.get(theory);
    const selected = new Set(experiments);
    return t?.findings.flatMap((f) => {
      if (f.supports?.some((v) => addresses.has(v)) || f.challenges?.some((v) => addresses.has(v))) return [];
      return f.evidence.some((pin) => selected.has(pin.id)) ? [{ theory, finding: f }] : [];
    }) ?? [];
  });
  const range = pageRange(properties.length, route);
  if (route.state !== undefined) return <Transitions {...{ account, entry, go }} state={route.state} />;
  return <>
    <Passage className="accountLead" margin={<Context {...{ sheet, account, entry }} />}>
      <p className="lead">{entry.description}</p>
      {first && <p className="stepLink"><To to={{ ...base, state: first.from }}>States and transitions</To></p>}
    </Passage>
    {!!properties.length && <section className="accountBranch">
      <h2>{kindTitle.property}</h2>
      <Pager route={base} {...range} />
      <List component={account.component} items={properties.slice(range.start, range.start + pageSize)} />
    </section>}
    {!!findings.length && <>
      <Rule>Related findings</Rule>
      {findings.map(({ theory, finding }) => <Position key={theory + '#' + finding.id}
        component={account.component} theory={theory} finding={finding} />)}
    </>}
    {!!entry.treatments.length && <div className="accountFurther">
      <Fold title="Related theories">
        {entry.treatments.map(({ theory }) => <p key={theory}>
          <To to={{ theory, part: account.component }}>{theories.get(theory)?.title ?? theory}</To>
        </p>)}
      </Fold>
    </div>}
  </>;
}

export function accountFor(sheet: Sheet, part?: string) {
  return sheet.system.accounts?.find((a) => a.component === part);
}

const noun = { behaviour: 'Behaviour', property: 'Property', assumption: 'Assumption' };

export function TopicReading(page: Page) {
  const { sheet, route } = page;
  const account = accountFor(sheet, route.part);
  const base = systemAt(route.part);
  const chosen = kinds.filter((kind) => route[kind] !== undefined);
  const [kind] = chosen;
  if (!account || !kind || chosen.length > 1 || (kind !== 'behaviour' && route.state !== undefined))
    return <Missing item="Component account" sheet={sheet} to={base}>Return to the component</Missing>;
  const found = entryAt(sheet.system.accounts, account.component + '/' + route[kind]);
  const entry = account[lists[kind]].find((v) => v === found);
  if (!entry) return <Missing item={noun[kind]} sheet={sheet} to={base}>Return to the component</Missing>;
  return <article className="account">
    <div className="partHead">
      <nav className="ancestry" aria-label="Component path">
        <To to={systemAt()}>{sheet.view.title === partName(sheet.system, account.component)
          ? 'System' : sheet.view.title ?? 'System'}</To>
        <To to={base}>{partName(sheet.system, account.component)}</To>
        <To to={{ ...base, group: lists[kind] }}>{kindTitle[kind]}</To>
      </nav>
      <h1>{entry.title}</h1>
    </div>
    <Unread sheet={sheet} />
    {'description' in entry ? <BehaviourReading {...{ ...page, entry, account }} /> :
      'failsWhen' in entry ? <AssumptionReading {...{ sheet, account, entry }} /> : <PropertyReading {...{ sheet, account, entry }} />}
  </article>;
}
