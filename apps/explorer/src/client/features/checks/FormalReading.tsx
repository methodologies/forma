import { useLayoutEffect, useRef, useState } from 'react';
import { checksIn, claimFindings } from '../../../domain/derive/formal.ts';
import type { Formal } from '../../../domain/intent.ts';
import { plural } from '../../../domain/words.ts';
import type { Place } from '../../app/address.ts';
import { cx } from '../../ui/cx.ts';
import text from '../../ui/text.module.css';
import { ReadingLink, useReadingSheet } from '../sheet/ReadingLink.tsx';
import { CheckReading } from './CheckReading.tsx';
import { Compare } from './Compare.tsx';
import { Examinations } from './Examinations.tsx';
import { SubjectReading } from './Subjects.tsx';
import styles from './Checks.module.css';

type Collection = 'examination' | 'subject' | 'check';
type Item = { id: string; sample?: string; count: string; keys: string[]; declaredIn?: string[]; group?: string; finding?: string };
const kinds = { claim: 'Claims', premise: 'Premises', entity: 'Entities', state: 'States', action: 'Actions', model: 'Models' };
const labels = {
  examination: { title: 'Examinations', find: 'Find an examination', empty: 'No matching examination.' },
  subject: { title: 'Subjects', find: 'Find a subject', empty: 'No matching subject.' },
  check: { title: 'Intent Checks', find: 'Find a Check', empty: 'No matching Check.' },
};

function itemsOf(formal: Formal, kind: Collection): Item[] {
  if (kind === 'examination') return formal.examinations.map((exam) => ({
    id: exam.name, sample: exam.question,
    count: plural(exam.questions.length, 'question') + ' · ' + plural(exam.subjects.length, 'subject'),
    keys: [
      ...exam.subjects.flatMap((s) => [s.id, s.meaning, ...s.bindings.map((b) => b.term)]),
      ...exam.questions.flatMap((q) => [q.id, q.ask, q.engine, q.operation, q.target]),
      ...Object.keys(exam.files), ...exam.links.map((link) => link.check),
    ],
  }));
  if (kind === 'subject') {
    const findings = claimFindings(formal);
    const ordered = formal.subjects.toSorted((a, b) => b.meanings.length - a.meanings.length);
    return Object.entries(kinds).flatMap(([key, group]) => ordered.filter((s) => s.id.startsWith(key + ':')).map((s) => ({
      group, id: s.id, sample: s.varies ? undefined : s.meanings[0]?.meaning,
      count: plural(s.meanings.length, 'examination') + (s.varies ? ' · wording differs' : ''),
      finding: findings.get(s.id),
      keys: s.meanings.flatMap((m) => [m.meaning, m.name]),
      declaredIn: s.meanings.map((m) => m.name),
    })));
  }
  return checksIn(formal).map(({ id, check, connections }) => ({
    id, sample: check?.claim,
    count: plural(connections.length, 'examination') +
      (connections.some(({ link }) => link.status !== 'current') ? ' · review link' : ''),
    keys: [check?.file ?? '', ...connections.flatMap(({ exam, link }) => [exam.name, link.claim])],
  }));
}

export function FormalReading({ place }: { place: Exclude<Place, { kind: 'brief' }> }) {
  const { formal } = useReadingSheet();
  if (place.kind === 'compare') return <div className={cx(text.forma, styles.reading)}><Compare place={place} /></div>;
  const items = itemsOf(formal, place.kind);
  const selected = place.id || items[0]?.id;
  return (
    <div className={cx(text.forma, styles.reading, items.length > 0 && styles.columns)}>
      {items.length > 0 && <Index key={place.kind} items={items} kind={place.kind} selected={selected} />}
      <article className={styles.detail} aria-labelledby="reading-title" key={place.kind + '/' + selected}>
        {place.kind === 'examination' && <Examinations place={place} selected={selected} />}
        {place.kind === 'subject' && <SubjectReading selected={selected} />}
        {place.kind === 'check' && <CheckReading selected={selected} />}
      </article>
    </div>
  );
}

function Index({ items, kind, selected }: { items: Item[]; kind: Collection; selected?: string }) {
  const [filter, setFilter] = useState('');
  const [chosenKind, setChosenKind] = useState('');
  const [chosenScope, setChosenScope] = useState('');
  const list = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const types = kind === 'subject' ? Object.entries(kinds).filter(([key]) => items.some((i) => i.id.startsWith(key + ':'))) : [];
  const names = kind === 'subject' ? [...new Set(items.flatMap((i) => i.declaredIn ?? []))].sort() : [];
  const shared = items.some((i) => (i.declaredIn?.length ?? 0) > 1);
  // A live refresh can remove the last occurrence of a kind or the declaring examination.
  const type = types.length > 1 && types.some(([key]) => key === chosenKind) ? chosenKind : '';
  const available = chosenScope === 'shared' ? shared : names.includes(chosenScope.slice(5));
  const scope = names.length > 1 && available ? chosenScope : '';
  const needle = filter.trim().toLowerCase();
  const shown = items.filter(({ id, sample, keys, finding, declaredIn: sources = [] }) => {
    if (type && !id.startsWith(type + ':')) return false;
    if (scope === 'shared' && sources.length < 2) return false;
    if (scope.startsWith('exam:') && !sources.includes(scope.slice(5))) return false;
    return !needle || [id, sample ?? '', finding ?? '', ...keys].some((s) => s.toLowerCase().includes(needle));
  });
  useLayoutEffect(() => {
    const menu = list.current;
    const selectedLink = menu?.querySelector('[aria-current]');
    if (!menu || !selectedLink) return;
    const item = selectedLink.getBoundingClientRect();
    const area = menu.getBoundingClientRect();
    if (item.top < area.top) menu.scrollTop += item.top - area.top;
    else if (item.bottom > area.bottom) menu.scrollTop += item.bottom - area.bottom;
  }, [selected, filter, type, scope, items.length]);
  const { title, find, empty } = labels[kind];
  return (
    <nav className={styles.index} aria-label={title}>
      <h2 className={text.cap}>{title}</h2>
      {(items.length > 1 || filter) && (
        <input ref={search} className={styles.find} type="search" aria-label={find} placeholder={find}
          value={filter} onChange={(event) => setFilter(event.target.value)} />
      )}
      {(types.length > 1 || names.length > 1) && (
        <div className={styles.filters}>
          {types.length > 1 && (
            <select aria-label="Subject kind" value={type} onChange={(event) => setChosenKind(event.target.value)}>
              <option value="">All kinds</option>
              {types.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          )}
          {names.length > 1 && (
            <select aria-label="Declared in" value={scope} onChange={(event) => setChosenScope(event.target.value)}>
              <option value="">All examinations</option>
              {shared && <option value="shared">Shared subjects</option>}
              <optgroup label="Declared in">
                {names.map((name) => <option key={name} value={'exam:' + name}>{name}</option>)}
              </optgroup>
            </select>
          )}
        </div>
      )}
      {(filter || type || scope) && (
        <div className={styles.filtered}>
          <span role="status">{shown.length} of {items.length}</span>
          <button type="button" onClick={() => {
            setFilter(''); setChosenKind(''); setChosenScope(''); search.current?.focus();
          }}>Clear filters</button>
        </div>
      )}
      {shown.length === 0 && <p role="status">{empty}</p>}
      <ul ref={list}>
        {shown.map(({ id, sample, count, group, finding }, i) => (
          <li key={id}>
            {group && group !== shown[i - 1]?.group && <h3 className={text.cap}>{group}</h3>}
            <ReadingLink to={{ kind, id }} current={selected === id}>
              <span className={styles.name}>{id}</span>
              {sample && <span className={styles.sample}>{sample}</span>}
              <span className={styles.count}>{count}</span>
              {finding && <span className={styles.summary}>{finding}</span>}
            </ReadingLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
