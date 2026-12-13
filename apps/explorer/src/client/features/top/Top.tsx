// The top of the sheet (presentation.md §explorer, The top): the project's name, the numbered general
// notes, links to each document and list, and the title block in the corner.
import { Fragment } from 'react';
import { canCompare } from '../../../domain/derive/formal.ts';
import type { Sheet } from '../../../domain/reading.ts';
import type { Place } from '../../app/address.ts';
import { cx } from '../../ui/cx.ts';
import { PageLink } from '../../ui/PageLink.tsx';
import text from '../../ui/text.module.css';
import { LISTS } from '../lists/Lists.tsx';
import { ReadingLink } from '../sheet/ReadingLink.tsx';
import { TitleBlock, type TitleBlockProps } from './TitleBlock.tsx';
import styles from './Top.module.css';

export function Top({ sheet, place, ...block }: { sheet: Sheet; place: Place } & Omit<TitleBlockProps, 'block'>) {
  const { examinations, subjects, intent } = sheet.formal;
  const brief = place.kind === 'brief';
  const showChecks = intent.status !== 'absent' || examinations.some((e) => e.links.length) || place.kind === 'check';
  const compare = canCompare(examinations);
  return (
    <header className={cx(text.forma, styles.top)}>
      <div className={styles.lead}>
        <div className={cx(text.cap, styles.brand)}>Forma · Explorer</div>
        <h1 className={styles.project} tabIndex={-1} id={brief ? 'reading-title' : undefined}>{sheet.title.project}</h1>
        {!brief && (
          <p className={styles.purpose}>
            Forma connects a software design to its formal models. Each result belongs to one operation, with its own assumptions and limits.
          </p>
        )}
        <nav className={styles.readings} aria-label="Reading">
          <ReadingLink to={{ kind: 'examination' }} current={place.kind === 'examination'}>
            Examinations <span aria-hidden="true">{examinations.length}</span>
          </ReadingLink>
          <ReadingLink to={{ kind: 'subject' }} current={place.kind === 'subject'}>
            Subjects <span aria-hidden="true">{subjects.length}</span>
          </ReadingLink>
          {(compare || place.kind === 'compare') && (
            <ReadingLink to={{ kind: 'compare' }} current={place.kind === 'compare'}>Compare</ReadingLink>
          )}
          {sheet.documents.length > 0 && <ReadingLink to={{ kind: 'brief' }} current={brief}>Brief</ReadingLink>}
          {showChecks && (
            <ReadingLink to={{ kind: 'check' }} current={place.kind === 'check'}>
              Intent Checks <span aria-hidden="true">{intent.status === 'available' ? intent.checks.length : intent.status}</span>
            </ReadingLink>
          )}
        </nav>
        {brief && <BriefNotes sheet={sheet} />}
      </div>
      <TitleBlock block={sheet.title} formal={!brief} {...block} />
    </header>
  );
}

function BriefNotes({ sheet }: { sheet: Sheet }) {
  return (
    <>
      <div className={cx(text.cap, styles.notesCap)}>notes</div>
      <ol className={styles.general}>
        {sheet.general.map((runs, i) => (
          <li key={i}>
            {runs.map((run, j) => (
              <Fragment key={j}>{run.tone === 'revision' ? <span className={text.diff}>{run.text}</span> : run.text}</Fragment>
            ))}
          </li>
        ))}
      </ol>
      <nav className={styles.toc} aria-label="contents">
        {sheet.documents.map((document) => {
          const first = document.sections[0];
          return first ? (
            <PageLink key={document.number} to={first.id}>
              {document.number} {document.name}
            </PageLink>
          ) : null;
        })}
        <span className={styles.separator} />
        {LISTS.map((list) => (
          <PageLink key={list.id} to={list.id}>
            {list.id}
          </PageLink>
        ))}
      </nav>
    </>
  );
}
