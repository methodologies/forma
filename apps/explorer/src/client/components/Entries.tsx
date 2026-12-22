import { origins, standing } from '../../../../../library/src/wording.mjs';
import { addressOf, entryAt, kindOf, type Account, type Assumption, type Entry, type Property } from '../../domain/accounts.ts';
import type { Sheet } from '../../domain/reading.ts';
import type { System } from '../../domain/system.ts';
import { theoryLabel } from '../Filters.tsx';
import { Passage, To } from '../primitives.tsx';
import { experimentAt, topicAt } from '../route.ts';
import { Context, Participants } from './Context.tsx';
import { Evidence } from './Evidence.tsx';
import { TopicLink } from './links.tsx';

// Say who stands behind a property and what the findings make of it, in
// words. A colour here would turn a hypothesis into a result.
function Standing({ entry }: { entry: Property | Assumption }) {
  return <span className="caption">{'origin' in entry && origins[entry.origin] + ' · '}{standing(entry.positions)}</span>;
}

export function List({ component, items }: { component: string; items: readonly Entry[] }) {
  return <ul className="accountList">{items.map((item) => <li key={item.id}>
    <To to={topicAt(kindOf(item), component + '/' + item.id)}>{item.title}</To>
    {'positions' in item && <Standing entry={item} />}
    {'failsWhen' in item && <p><strong>Fails when</strong> {item.failsWhen}</p>}
  </li>)}</ul>;
}

type Reading<T extends Entry> = { sheet: Sheet; account: Account; entry: T };

// Leave the qualification beside the statement it qualifies. A reader
// who takes one away should carry the other with it.
function Assumes({ sheet, account, entry }: Reading<Property>) {
  if (!entry.assumes?.length) return null;
  return <section className="assumes">
    <h2 className="eyeline">Assumes</h2>
    {entry.assumes.map((name) => {
      const address = addressOf(account.component, name);
      const item = entryAt(sheet.system.accounts, address);
      return <div key={name}>
        <p>{item && address.startsWith(account.component + '/') ? <To to={topicAt(kindOf(item), address)}>{item.title}</To> :
          <TopicLink system={sheet.system} address={address} />}</p>
        {item && 'statement' in item && <p>{item.statement}</p>}
        {item && 'failsWhen' in item && <p><strong>Fails when</strong> {item.failsWhen}</p>}
      </div>;
    })}
  </section>;
}

function AssumedBy({ sheet, entry }: { sheet: Sheet; entry: Property | Assumption }) {
  if (!entry.assumedBy.length && !entry.assumedIn.length) return null;
  const titles = new Map(sheet.theories.map((t) => [t.key, t.title]));
  return <>
    <h2 className="eyeline">Assumed by</h2>
    {entry.assumedBy.map((ref) => <p key={ref}><TopicLink system={sheet.system} address={ref} /></p>)}
    {entry.assumedIn.map(({ theory, experiments }) => <div key={theory}>
      <p><To to={{ theory }}>{titles.get(theory) ?? theoryLabel(theory)}</To></p>
      {!!experiments.length && <p className="jumps">{experiments.map((id) => <To key={id} to={experimentAt(theory, id)}>{id}</To>)}</p>}
    </div>)}
  </>;
}

export function PropertyReading({ sheet, account, entry }: Reading<Property>) {
  const behaviours = account.behaviours.filter((b) => entry.behaviours.includes(b.id));
  return <>
    <Passage className="accountLead" margin={<>
      <h2 className="eyeline">{behaviours.length === 1 ? 'Behaviour' : 'Behaviours'}</h2>
      {behaviours.map((b) => <p key={b.id}><To to={topicAt('behaviour', account.component + '/' + b.id)}>{b.title}</To></p>)}
      <AssumedBy sheet={sheet} entry={entry} />
      <Context {...{ sheet, account, entry }} />
    </>}>
      <div className="eyeline">{origins[entry.origin]}</div>
      <p className="lead">{entry.statement}</p>
      {entry.rationale && <p>{entry.rationale}</p>}
      <Assumes {...{ sheet, account, entry }} />
    </Passage>
    <Evidence {...{ sheet, account, entry }} noun="property" />
  </>;
}

export function AssumptionReading({ sheet, account, entry }: Reading<Assumption>) {
  return <>
    <Passage className="accountLead" margin={<>
      <Participants entry={entry} owner={account.component} sheet={sheet} />
      <AssumedBy sheet={sheet} entry={entry} />
      {!!entry.properties?.length && <>
        <h2 className="eyeline">Would follow from</h2>
        {entry.properties.map((ref) => {
          const item = entryAt(sheet.system.accounts, ref);
          return <div key={ref}><p><TopicLink system={sheet.system} address={ref} /></p>
            {item && 'positions' in item && <p className="caption">{standing(item.positions)}</p>}</div>;
        })}
      </>}
      <Context {...{ sheet, account, entry }} />
    </>}>
      <p className="lead">{entry.statement}</p>
      <p><strong>Fails when</strong> {entry.failsWhen}</p>
      {entry.rationale && <p>{entry.rationale}</p>}
    </Passage>
    <Evidence {...{ sheet, account, entry }} noun="assumption" />
  </>;
}

// Another component owns these. An assumption also says what this
// participant has to keep true for it.
export function Elsewhere({ system, items }: { system: System; items: readonly { component: string; id: string }[] }) {
  return <ul className="accountList">{items.map(({ component, id }) => {
    const address = component + '/' + id, item = entryAt(system.accounts, address);
    return <li key={address}>
      <TopicLink system={system} address={address} />
      {item && 'failsWhen' in item && <p>{item.statement} <strong>Fails when</strong> {item.failsWhen}</p>}
    </li>;
  })}</ul>;
}
