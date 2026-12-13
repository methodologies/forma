// A binding identifies exact, case-sensitive text in one edition, even before a question uses it.
import { Fragment, useState } from 'react';
import { sourceWindow } from '../../../domain/derive/formal.ts';
import type { Edition, Subject } from '../../../domain/intent.ts';
import { questionId } from '../../app/address.ts';
import { Fold } from '../../ui/Fold.tsx';
import { PageLink } from '../../ui/PageLink.tsx';
import text from '../../ui/text.module.css';
import { ReadingLink } from '../sheet/ReadingLink.tsx';
import styles from './Checks.module.css';

export function SourceFile({ edition, file }: { edition: Edition; file: string }) {
  return (
    <div className={styles.source}>
      {file}
      <pre className={text.pre}>{Object.hasOwn(edition.files, file) ? edition.files[file] : 'File missing from this reading.'}</pre>
    </div>
  );
}

export function Binding({ edition, name, binding }: {
  edition: Edition;
  name?: string;
  binding: Subject['bindings'][number];
}) {
  const [at, setAt] = useState(0);
  const [part, setPart] = useState(0);
  const { term, file, questions, lines } = binding;
  const source = Object.hasOwn(edition.files, file) ? edition.files[file] : undefined;
  const excerpt = source === undefined ? [] : sourceWindow(source, binding, at, part);
  const partsOnLine = excerpt.find((line) => line.selected)?.clip?.count ?? 0;
  return (
    <div className={styles.binding}>
      <div className={styles.occurrence}>
        <span><code>{term}</code> · {file}{lines[at] && ':' + lines[at]}</span>
        <Pages label={'Occurrences of ' + term + ' in ' + file} unit="Matching line" at={at} count={lines.length}
          select={(next) => { setAt(next); setPart(0); }} />
      </div>
      <Pages label={'Matches on line ' + lines[at]} unit="Excerpt" at={part} count={partsOnLine} select={setPart} />
      {excerpt.length ? (
        <pre className={styles.excerpt} aria-label={'Source around ' + file + ':' + lines[at]}>
          {excerpt.map(({ line, selected, parts, clip }) => (
            <span key={line} className={selected ? styles.located : undefined}>
              <span className={styles.lineNo}>{line}</span>
              <code>
                {clip?.before && '…'}
                {parts.map((part, i) => <Fragment key={i}>{i > 0 && <mark>{term}</mark>}{part}</Fragment>)}
                {clip?.after && '…'}
              </code>
            </span>
          ))}
        </pre>
      ) : <p>No source lines in this reading.</p>}
      {questions.length ? (
        <div>
          <span className={text.cap}>Bound to </span>
          {questions.map((id, i) => (
            <Fragment key={id}>
              {i > 0 && ', '}
              {name ? (
                <ReadingLink to={{ kind: 'examination', id: name, revision: edition.revision, question: id }}>{name} / {id}</ReadingLink>
              ) : <PageLink to={questionId(id)}>{id}</PageLink>}
            </Fragment>
          ))}
        </div>
      ) : <p>No question bound to this term.</p>}
      <Fold summary={'Full source · ' + file}>{() => <SourceFile edition={edition} file={file} />}</Fold>
    </div>
  );
}

function Pages({ label, unit, at, count, select }: {
  label: string; unit: string; at: number; count: number; select(index: number): void;
}) {
  if (count < 2) return null;
  return (
    <div role="group" aria-label={label} className={styles.pages}>
      <button disabled={at === 0} onClick={() => select(at - 1)}>Previous</button>
      <span aria-live="polite">{unit} {at + 1} of {count}</span>
      <button disabled={at === count - 1} onClick={() => select(at + 1)}>Next</button>
      {count > 5 && (
        <input type="range" aria-label={unit} min={1} max={count} value={at + 1}
          onChange={(event) => select(event.target.valueAsNumber - 1)} />
      )}
    </div>
  );
}
