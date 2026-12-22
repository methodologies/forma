import { entryAt, kinds, kindOf, lists, type Addresses, type Reference } from '../../domain/accounts.ts';
import type { Outline, Sheet } from '../../domain/reading.ts';
import { partName, type System } from '../../domain/system.ts';
import { Fold, To } from '../primitives.tsx';
import { systemAt, topicAt } from '../route.ts';

// One ID names one entry of a component, so an address is enough.
export function TopicLink({ system, address }: { system: System; address: string }) {
  const item = entryAt(system.accounts, address);
  return item ? <To to={topicAt(kindOf(item), address)}>{partName(system, address.split('/')[0]!)} · {item.title}</To> :
    <span className="attention">{address} · Unavailable</span>;
}

export function SubjectLink({ system, address }: { system: System; address: string }) {
  const [part, termId] = address.split('/');
  if (!part) return null;
  if (!termId?.includes(':')) return <p>Stands for <TopicLink system={system} address={address} /></p>;
  const term = system.accounts?.find((a) => a.component === part)?.subjects.find((v) => v.id === termId);
  return <p>At <To to={systemAt(part)}>{partName(system, part)}</To> · {term?.meaning ?? 'Term unavailable'}</p>;
}

const roles = [['examines', 'Examines'], ['assumes', 'Assumes'], ['behaviours', 'Behaviour']] as const;

export function Topics({ system, scope, id }: { system: System; scope: Addresses; id: string }) {
  const rows = roles.flatMap(([role, label]) => (scope?.[role] ?? [])
    .filter((ref) => role !== 'behaviours' || !scope?.examines?.includes(ref)).map((ref) => ({ role, label, ref })));
  if (!rows.length) return null;
  return <Fold id={'topics-' + id} title="Component account">
    {rows.map(({ role, label, ref }) => <p key={role + ref}>{label} · <TopicLink system={system} address={ref} /></p>)}
  </Fold>;
}

// A finding remembers an address. The entry behind it can move or go.
export function Judgements({ system, finding }: { system: System; finding: Pick<Outline['findings'][number], 'positions'> }) {
  return <>{finding.positions?.map(({ relationship, ref }) => <p key={ref}>
    {relationship === 'supports' ? 'Supports ' : 'Challenges '}<TopicLink system={system} address={ref} /></p>)}</>;
}

export function attached(ref: Reference, item: { root: string; check: string }) {
  return ref.root === item.root && ref.check && ref.record + ':' + ref.check === item.check;
}

export function CheckTopics({ sheet, check }: { sheet: Sheet; check: { root: string; check: string } }) {
  const links = sheet.system.accounts?.flatMap((account) => kinds.flatMap((kind) =>
    account[lists[kind]].flatMap((item) => item.intent.filter((ref) => attached(ref, check))
      .map((ref) => ({ address: account.component + '/' + item.id, ref })))));
  if (!links?.length) return null;
  return <div className="checkTopics">{links.map(({ address, ref }) =>
    <p key={address + ref.relationship}><TopicLink system={sheet.system} address={address} />
      {' · '}{ref.relationship === 'formalises' ? 'Formalises this Check' : 'Contributes to this Check'}
      {ref.state !== 'current' && <span className="attention"> · Review reference</span>}</p>)}</div>;
}
