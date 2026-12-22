import { assumptionAddress, type Assumed } from '../../domain/argument.ts';
import type { System } from '../../domain/system.ts';
import { theoryLabel } from '../Filters.tsx';
import { To } from '../primitives.tsx';
import { TopicLink } from './links.tsx';

// The condition and the event that would break it stay together, so a
// reader cannot carry one away without the other. An entry that has gone
// leaves its address.
export function Assumptions({ items, theory, system }: { items: readonly Assumed[]; theory: string; system: System }) {
  return items.map((a) => {
    const address = assumptionAddress(a), owner = a.theory ?? theory;
    return <div className="condition" key={owner + '#' + a.name}>
      {a.statement && <p>{a.statement}</p>}
      {a.failsWhen && <p><strong>Fails when</strong> {a.failsWhen}</p>}
      <p className="caption">{!a.name.includes('/') && <To to={{ theory: owner, view: 'models', subject: 'assumption:' + a.name }}>
        {owner !== theory && theoryLabel(owner) + ' · '}{a.name}</To>}
        {address && <>{!a.name.includes('/') && ' stands for '}<TopicLink system={system} address={address} /></>}</p>
    </div>;
  });
}
