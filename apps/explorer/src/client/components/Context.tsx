import { accountChanged } from '../../../../../library/src/wording.mjs';
import { termsOf, type Account, type Assumption, type Behaviour, type Entry, type Reference } from '../../domain/accounts.ts';
import type { Sheet } from '../../domain/reading.ts';
import { partName } from '../../domain/system.ts';
import { Fold, To } from '../primitives.tsx';
import { systemAt } from '../route.ts';
import { attached } from './links.tsx';

function Source({ sheet, path }: { sheet: Sheet; path: string }) {
  return <code>{sheet.files.some((f) => f.path === path) ? <To to={{ view: 'files', file: path }}>{path}</To> : path}</code>;
}

function Words({ sheet, title, words }: { sheet: Sheet; title: string; words: NonNullable<Reference['current']> }) {
  return <div className="accountWords">
    <p className="eyeline">{title}</p><p><strong>{words.title}</strong></p>
    {words.claim && <p>{words.claim}</p>}
    {words.holdsWhen && <p><strong>Holds when</strong> {words.holdsWhen}</p>}
    {words.failsWhen && <p><strong>Fails when</strong> {words.failsWhen}</p>}
    {words.limits && <p><strong>Limits</strong> {words.limits}</p>}
    {words.summary && <Fold title="Record summary" id={title + words.path}><p>{words.summary}</p></Fold>}
    <p><Source sheet={sheet} path={words.path} /></p>
  </div>;
}

const relationship = { 'described-by': 'Described by', realises: 'Contributes to', formalises: 'Formalises' };
const status = { current: '', changed: 'Changed', unavailable: 'Unavailable', unsaved: 'Awaiting review' };

export function IntentContext({ sheet, items }: { sheet: Sheet; items: readonly Reference[] }) {
  if (!items.length) return null;
  const attention = items.some((v) => v.state !== 'current');
  return <Fold title={attention ? 'Intent · Review needed' : 'Intent'}>
    {items.map((item, index) => {
      const check = item.check && sheet.checks.find((c) => attached(item, c));
      const words = item.current ?? item.saved;
      return <section key={index} className="accountReference">
        <p>{relationship[item.relationship]} · {item.check ? 'Check' : 'Record'}
          {status[item.state] && <> · <span className="attention">{status[item.state]}</span></>}</p>
        <p><code>{item.root === '.' ? '' : item.root + ' / '}{item.record}{item.check && ':' + item.check}</code></p>
        {item.error && <p className="attention">{item.error}</p>}
        {item.current && item.saved && item.current.local !== item.saved.local && <p>{accountChanged}</p>}
        {item.saved && item.state !== 'current' && <Words sheet={sheet} title="Last reviewed" words={item.saved} />}
        {item.current && <Words sheet={sheet} title="Current wording" words={item.current} />}
        {check && words && <p><To to={{ view: 'checks', link: check.id }}>Evidence linked to this Check</To></p>}
      </section>;
    })}
  </Fold>;
}

function Terms({ entry, account }: { entry: Entry; account: Account }) {
  const terms = termsOf(entry, account);
  return !!terms.length && <Fold title="Vocabulary">
    {terms.map(({ id, title, meaning }) => <div key={id} className="accountWords">
      <p><strong>{title ?? id}</strong></p><p>{meaning}</p>
    </div>)}
  </Fold>;
}

export function Participants({ entry, owner, sheet }: { entry: Behaviour | Assumption; owner: string; sheet: Sheet }) {
  const system = sheet.system;
  const edges = system.interactions.filter((i) => entry.interactions?.includes(i.id));
  const ids = new Set([...(entry.participants ?? []), ...edges.flatMap((i) => [i.from, i.to])]);
  // A component takes for granted only what it cannot bring about itself.
  if ('failsWhen' in entry) ids.delete(owner);
  if (!ids.size) return null;
  const list = <>
    {Array.from(ids, (id) => <p key={id}><To to={systemAt(id)}>{partName(system, id)}</To></p>)}
    {edges.length > 0 && <><p className="eyeline">Interactions</p>{edges.map((edge) =>
      <p key={edge.id}><To to={systemAt(edge.id)}>{edge.title}</To></p>)}</>}
  </>;
  // Someone has to keep an assumption true. Name them without a click.
  return 'failsWhen' in entry ? <><h2 className="eyeline">Kept by</h2>{list}</> : <Fold title="Participants">{list}</Fold>;
}

export function Context({ sheet, account, entry }: { sheet: Sheet; account: Account; entry: Entry }) {
  return <div className="accountContext">
    {'description' in entry && <Participants entry={entry} owner={account.component} sheet={sheet} />}
    <Terms account={account} entry={entry} />
    <IntentContext sheet={sheet} items={entry.intent} />
    <Fold title="Sources">
      <p><Source sheet={sheet} path={entry.source} /></p>
      {account.vocabulary && (entry.uses?.length || ('description' in entry && entry.transitions?.length)) ?
        <p><Source sheet={sheet} path={account.vocabulary} /></p> : null}
      {entry.files.map((f) => <p key={f.path}><Source sheet={sheet} path={f.path} />{!f.available && ' · Unavailable'}</p>)}
    </Fold>
  </div>;
}
