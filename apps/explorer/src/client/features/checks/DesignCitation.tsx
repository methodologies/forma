import { Fragment } from 'react';
import type { Subject } from '../../../domain/intent.ts';
import { Fold } from '../../ui/Fold.tsx';
import text from '../../ui/text.module.css';
import { ReadingLink, useReadingSheet } from '../sheet/ReadingLink.tsx';
import { Review } from './ReadingParts.tsx';
import styles from './Checks.module.css';

export function Citation({ subject }: { subject: Subject }) {
  const { documents, designPages } = useReadingSheet();
  const section = documents.find((doc) => doc.path === subject.design)?.sections[0];
  const page = designPages.find((p) => p.path === subject.design);
  return (
    <>
      {subject.design && (
        <div className={styles.citation}>
          <span className={text.cap}>Design </span>
          {section ? <ReadingLink to={{ kind: 'brief', id: section.id }}>{subject.design}</ReadingLink> : subject.design}
          {page?.entries.map(({ id, name, first }) => first && (
            <div key={id}>
              <ReadingLink to={{ kind: 'brief', id: first.sectionId }}>{name} in the brief · {first.heading}</ReadingLink>
            </div>
          ))}
          {page?.text != null && (
            <Fold summary="Current design page">{() => <pre className={text.pre}>{page.text}</pre>}</Fold>
          )}
          {subject.designHash && <Fold summary="Hash at save">{subject.designHash}</Fold>}
        </div>
      )}
      <Review title="Design reference needs review" reasons={subject.review} />
    </>
  );
}

/** A citation names the page. An entry on that page gains no standing from the examination. */
export function CitedBy({ path, entry }: { path: string; entry?: never } | { path?: never; entry: string }) {
  const { formal, designPages } = useReadingSheet();
  const page = path ?? designPages.find((p) => p.entries.some((e) => e.id === entry))?.path;
  if (!page) return null;
  const citations = formal.examinations.flatMap(({ name, subjects }) =>
    subjects.filter((s) => s.design === page).map((s) => ({ name, id: s.id, review: s.review.length > 0 })));
  if (!citations.length) return null;
  return (
    <div className={styles.cited}>
      <span className={text.cap}>Subjects citing {path ? 'this document' : page}</span>
      {citations.map(({ name, id, review }, i) => (
        <Fragment key={name + '/' + id}>
          {i > 0 && ', '}
          <ReadingLink to={{ kind: 'examination', id: name, declaration: id }}>{name} / {id}</ReadingLink>
          {review && ' · review citation'}
        </Fragment>
      ))}
    </div>
  );
}
