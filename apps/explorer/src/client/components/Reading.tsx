import { origin, type Account, type Behaviour, type Claim } from '../../domain/accounts.ts';
import type { Sheet } from '../../domain/reading.ts';
import { partName } from '../../domain/system.ts';
import { Pager, pageRange, pageSize } from '../Directory.tsx';
import type { Page } from '../Filters.tsx';
import { Fold, Missing, Passage, Rule, To } from '../primitives.tsx';
import { systemAt, topicAt, type Topic } from '../route.ts';
import { Context } from './Context.tsx';
import { Assertion, Position } from './Claim.tsx';
import { Transitions } from './Transitions.tsx';

export const groupName = { behaviour: 'Behaviours', claim: 'Claims' };

export function List({ component, items }: { component: string; items: (Behaviour | Claim)[] }) {
  return <ul className="accountList">{items.map((item) => {
    const claim = 'statement' in item;
    return <li key={item.id}>
      <To to={topicAt(claim ? 'claim' : 'behaviour', component + '/' + item.id)}>{item.title}</To>
      {claim && <span className="caption">{origin[item.origin]}</span>}
    </li>;
  })}</ul>;
}

function Response({ sheet, account, entry, route, go }: Page & { account: Account; entry: Behaviour }) {
  const claims = account.claims.filter((p) => p.behaviours.includes(entry.id));
  const base = topicAt('behaviour', account.component + '/' + entry.id);
  const first = entry.transitions?.[0];
  const theories = new Map(sheet.theories.map((t) => [t.key, t]));
  const addresses = new Set(claims.map((c) => account.component + '/' + c.id));
  const findings = entry.treatments.flatMap(({ theory, experiments }) => {
    const t = theories.get(theory);
    const selected = new Set(experiments);
    return t?.findings.flatMap((f) => {
      if (f.supports?.some((v) => addresses.has(v)) || f.challenges?.some((v) => addresses.has(v))) return [];
      return f.evidence.some((pin) => selected.has(pin.id)) ? [{ theory, finding: f }] : [];
    }) ?? [];
  });
  const range = pageRange(claims.length, route);
  if (route.state !== undefined) return <Transitions {...{ account, entry, go }} state={route.state} />;
  return <>
    <Passage className="accountLead" margin={<Context {...{ sheet, account, entry }} />}>
      <p className="claim">{entry.description}</p>
      {first && <p className="stepLink"><To to={{ ...base, state: first.from }}>States and transitions</To></p>}
    </Passage>
    {!!claims.length && <section className="accountBranch">
      <h2>Claims</h2>
      <Pager route={base} {...range} />
      <List component={account.component} items={claims.slice(range.start, range.start + pageSize)} />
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

export function TopicReading(page: Page) {
  const { sheet, route } = page;
  const account = accountFor(sheet, route.part);
  const behaviour = route.behaviour !== undefined;
  const kind: Topic = behaviour ? 'behaviour' : 'claim';
  const base = systemAt(route.part);
  if (!account || (behaviour && route.claim !== undefined) || (!behaviour && route.state !== undefined))
    return <Missing item="Component account" to={base}>Return to the component</Missing>;
  const entry = behaviour ? account.behaviours.find((v) => v.id === route.behaviour) :
    account.claims.find((v) => v.id === route.claim);
  if (!entry) return <Missing item={behaviour ? 'Behaviour' : 'Claim'} to={base}>Return to the component</Missing>;
  return <article className="account">
    <div className="partHead">
      <nav className="ancestry" aria-label="Component path">
        <To to={systemAt()}>{sheet.view.title === partName(sheet.system, account.component)
          ? 'System' : sheet.view.title ?? 'System'}</To>
        <To to={base}>{partName(sheet.system, account.component)}</To>
        <To to={{ ...base, group: kind + 's' }}>{groupName[kind]}</To>
      </nav>
      <h1>{entry.title}</h1>
    </div>
    {!!sheet.issues.length && <p className="notice"><To to={{ view: 'review' }}>Review project issues</To> · Some connections may be missing.</p>}
    {'description' in entry ? <Response {...{ ...page, entry, account }} /> : <Assertion {...{ sheet, account, entry }} />}
  </article>;
}
