import type { Addresses, Reference } from '../../domain/accounts.ts';
import type { Sheet } from '../../domain/reading.ts';
import { partName, type System } from '../../domain/system.ts';
import { Fold, To } from '../primitives.tsx';
import { systemAt, topicAt, type Topic } from '../route.ts';

export function topic(system: System, kind: Topic, ref: string) {
  const [part, id] = ref.split('/');
  const account = system.accounts?.find((a) => a.component === part);
  return kind === 'behaviour' ? account?.behaviours.find((b) => b.id === id) : account?.claims.find((p) => p.id === id);
}

export function TopicLink({ system, kind, address }: { system: System; kind: Topic; address: string }) {
  const item = topic(system, kind, address);
  const part = partName(system, address.split('/')[0]!);
  return item ? <To to={topicAt(kind, address)}>{part} · {item.title}</To> :
    <span className="attention">{address} · Unavailable</span>;
}

export function SubjectLink({ system, address }: { system: System; address: string }) {
  const [part, termId] = address.split('/');
  if (!part) return null;
  if (!termId?.includes(':')) return <p>Component claim · <TopicLink kind="claim" system={system} address={address} /></p>;
  const term = system.accounts?.find((a) => a.component === part)?.subjects.find((v) => v.id === termId);
  return <p>At <To to={systemAt(part)}>{partName(system, part)}</To> · {term?.meaning ?? 'Term unavailable'}</p>;
}

export function Topics({ system, scope, id }: { system: System; scope: Addresses; id: string }) {
  if (!scope?.behaviours?.length && !scope?.claims?.length) return null;
  return <Fold id={'topics-' + id} title="Current component account">
    {scope.behaviours?.map((ref) => <p key={'b-' + ref}><TopicLink system={system} kind="behaviour" address={ref} /></p>)}
    {scope.claims?.map((ref) => <p key={'p-' + ref}><TopicLink system={system} kind="claim" address={ref} /></p>)}
  </Fold>;
}

export function Judgements({ system, finding }: {
  system: System; finding: { supports?: readonly string[]; challenges?: readonly string[] };
}) {
  return <>
    {finding.supports?.map((ref) => <p key={ref}>Supports <TopicLink system={system} kind="claim" address={ref} /></p>)}
    {finding.challenges?.map((ref) => <p key={ref}>Challenges <TopicLink system={system} kind="claim" address={ref} /></p>)}
  </>;
}

export function attached(ref: Reference, item: { root: string; check: string }) {
  return ref.root === item.root && ref.check && ref.record + ':' + ref.check === item.check;
}

export function CheckTopics({ sheet, check }: { sheet: Sheet; check: { root: string; check: string } }) {
  const links = sheet.system.accounts?.flatMap((account) =>
    (['behaviour', 'claim'] as const).flatMap((kind) => {
      const items = kind === 'behaviour' ? account.behaviours : account.claims;
      return items.flatMap((item) => item.intent.filter((ref) => attached(ref, check))
        .map((ref) => ({ kind, address: account.component + '/' + item.id, ref })));
    }));
  if (!links?.length) return null;
  return <div className="checkTopics">{links.map(({ kind, address, ref }) =>
    <p key={kind + address + ref.relationship}><TopicLink system={sheet.system} kind={kind} address={address} />
      {' · '}{ref.relationship === 'formalises' ? 'Formalises this Check' : 'Contributes to this Check'}
      {ref.state !== 'current' && <span className="attention"> · Review reference</span>}</p>)}</div>;
}
