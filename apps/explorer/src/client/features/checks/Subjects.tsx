import { Fragment } from 'react';
import { boundSubjects } from '../../../domain/derive/formal.ts';
import type { Edition } from '../../../domain/intent.ts';
import { plural } from '../../../domain/words.ts';
import { declarationId } from '../../app/address.ts';
import { Fold } from '../../ui/Fold.tsx';
import { PageLink } from '../../ui/PageLink.tsx';
import text from '../../ui/text.module.css';
import { ReadingLink, useReadingSheet } from '../sheet/ReadingLink.tsx';
import { Citation } from './DesignCitation.tsx';
import { Finding, Subjects, Title, Tool } from './ReadingParts.tsx';
import { Binding } from './Source.tsx';
import styles from './Checks.module.css';

export function LocalSubjects({ ids }: { ids: string[] }) {
  return ids.map((id, i) => (
    <Fragment key={id}>{i > 0 && ', '}<PageLink to={declarationId(id)}>{id}</PageLink></Fragment>
  ));
}

/** The local definition stays with the saved wording, dependencies, bindings and source for this revision. */
export function Declarations({ edition, historical }: { edition: Edition; historical: boolean }) {
  const { formal } = useReadingSheet();
  if (!edition.subjects.length) return null;
  return (
    <section className={styles.exam} aria-labelledby="declarations">
      <h3 id="declarations" tabIndex={-1} className={text.cap}>Subjects in this revision</h3>
      {edition.subjects.map((subject) => {
        const { id, meaning, dependsOn, bindings } = subject;
        const summary = !historical && formal.subjects.find((s) => s.id === id);
        return (
          <div className={styles.declaration} id={declarationId(id)} key={id} tabIndex={-1}>
            <div>
              {summary ? <ReadingLink to={{ kind: 'subject', id }}>{id}</ReadingLink> : <b>{id}</b>}
              {summary && summary.meanings.length > 1 && (
                <div className={text.sub}>
                  {plural(summary.meanings.length, 'examination')}{summary.varies && ' · wording differs'}
                </div>
              )}
            </div>
            <div>
              <div className={styles.words}>{meaning}</div>
              {dependsOn.length > 0 && <div>Depends on <LocalSubjects ids={dependsOn} /></div>}
              <Citation subject={subject} />
              {bindings.map((binding, i) => (
                <Fold key={i} summary={<>{binding.file} · <code>{binding.term}</code> · {plural(binding.lines.length, 'line')}</>}>
                  {() => <Binding edition={edition} binding={binding} />}
                </Fold>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

/** Only the subjects bound to this question in this edition, even when several questions share an input. */
export function QuestionBindings({ edition, id }: { edition: Edition; id: string }) {
  const subjects = boundSubjects(edition, id);
  if (!subjects.length) return null;
  return (
    <dl className={styles.facts}>
      <dt>Source bindings</dt>
      <dd>
        {subjects.map(({ subject, bindings }) => (
          <div key={subject.id}>
            <LocalSubjects ids={[subject.id]} />
            {bindings.map((binding, i) => (
              <Fold key={i} summary={<>{binding.file} · <code>{binding.term}</code></>}>
                {() => <Binding edition={edition} binding={binding} />}
              </Fold>
            ))}
          </div>
        ))}
      </dd>
    </dl>
  );
}

export function SubjectReading({ selected }: { selected?: string }) {
  const { formal } = useReadingSheet();
  const summary = formal.subjects.find((s) => s.id === selected);
  if (!summary) return selected ? (
    <><Title>Subject missing from this reading</Title><p>{selected}</p></>
  ) : (
    <>
      <Title>No subjects declared</Title>
      <p>A subject names an entity, state, action, claim, premise or model in an examination.</p>
      <ReadingLink to={{ kind: 'examination' }}>Examinations</ReadingLink>
    </>
  );
  const { id, meanings, dependsOn, usedBy, questions } = summary;
  return (
    <>
      <div className={text.cap}>Subject · {plural(meanings.length, 'examination')}</div>
      <Title>{id}</Title>
      {summary.varies ? (
        <div className={styles.difference}>
          The wording differs between examinations.
          <ul className={styles.meanings} aria-label="Declared meanings">
            {meanings.map(({ name, meaning }) => (
              <li key={name}>
                <PageLink to={'meaning-' + name}>{name}</PageLink>
                <div className={styles.words}>{meaning}</div>
              </li>
            ))}
          </ul>
        </div>
      ) : <p className={styles.question}>{meanings[0]?.meaning}</p>}
      <dl className={styles.facts}>
        {dependsOn.length > 0 && <><dt>Depends on</dt><dd><Subjects ids={dependsOn} /></dd></>}
        {usedBy.length > 0 && <><dt>Used by</dt><dd><Subjects ids={usedBy} /></dd></>}
        <dt>Questions</dt>
        <dd>
          {questions.length ? questions.map(({ name, id: question }) => (
            <div key={name + '/' + question}>
              <ReadingLink to={{ kind: 'examination', id: name, question }}>{name} / {question}</ReadingLink>
            </div>
          )) : 'No question bound to this subject.'}
          {questions.length > 1 && <ReadingLink to={{ kind: 'compare', id }}>Compare bound questions</ReadingLink>}
        </dd>
      </dl>
      {meanings.map(({ name }) => {
        const exam = formal.examinations.find((e) => e.name === name);
        const subject = exam?.subjects.find((s) => s.id === id);
        const bound = questions.filter((q) => q.name === name);
        return (
          <section key={name} className={styles.exam} aria-labelledby={'meaning-' + name}>
            <h3 className={styles.identifier} id={'meaning-' + name} tabIndex={-1}>
              <ReadingLink to={{ kind: 'examination', id: name, declaration: id }}>{name}</ReadingLink>
              {exam && ' · revision ' + exam.revision}
            </h3>
            {exam && subject && (
              <>
                <p className={styles.question}>{exam.question}</p>
                {subject.dependsOn.length > 0 && <p>Depends on <Subjects ids={subject.dependsOn} /></p>}
                <Citation subject={subject} />
                {exam.transitions.some((t) => t.action === id || t.from === id || t.to === id) && (
                  <ReadingLink to={{ kind: 'examination', id: name, transition: id }}>
                    Declared transitions involving {id}
                  </ReadingLink>
                )}
                {bound.length > 0 && (
                  <ul className={styles.bound}>
                    {bound.map(({ id: qid }) => {
                      const q = exam.questions.find((q) => q.id === qid);
                      return q && (
                        <li key={qid}>
                          <ReadingLink to={{ kind: 'examination', id: name, question: qid }}>{name} / {qid}</ReadingLink>
                          {' · '}<Tool question={q} /> · <Finding question={q} revision={exam.revision} />
                          <div className={styles.words}>{q.ask}</div>
                          <div className={styles.words}><span className={text.cap}>Scope </span>{q.scope}</div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {subject.bindings.length ? subject.bindings.map((binding, i) => (
                  <Binding key={i} edition={exam} name={name} binding={binding} />
                )) : <p>No source binding in this examination.</p>}
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
