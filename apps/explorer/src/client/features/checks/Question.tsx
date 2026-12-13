import { compareQuestion } from '../../../domain/derive/formal.ts';
import type { Edition, Examination, FormalQuestion } from '../../../domain/intent.ts';
import { questionId } from '../../app/address.ts';
import { Fold } from '../../ui/Fold.tsx';
import { PageLink } from '../../ui/PageLink.tsx';
import text from '../../ui/text.module.css';
import { ReadingLink } from '../sheet/ReadingLink.tsx';
import { NativeEvidence } from './NativeEvidence.tsx';
import { Finding, Lines, RecordedTime, reused, RunLink, Tool } from './ReadingParts.tsx';
import { SourceFile } from './Source.tsx';
import { QuestionBindings } from './Subjects.tsx';
import styles from './Checks.module.css';

export function Question({ exam, edition, question, compare }: {
  exam: Examination;
  edition: Edition;
  question: FormalQuestion;
  compare: boolean;
}) {
  const { name } = exam;
  const id = questionId(question.id);
  const { previous } = question;
  // Spock receives all modules from this revision. The other adapters receive the named files.
  const files = question.engine === 'spock'
    ? Object.keys(edition.files).filter((name) => name.endsWith('.spock')).sort()
    : [question.file, question.config];
  return (
    <section id={id} tabIndex={-1} aria-labelledby={id + '.ask'} className={styles.operation}>
      <div className={styles.identifier}>
        <span className={text.cap}>Question</span> {question.id}
        {compare && <> · <ReadingLink to={{ kind: 'compare', ...compareQuestion(exam, edition, question.id) }}>Compare this question</ReadingLink></>}
      </div>
      <h3 id={id + '.ask'} className={styles.ask}>{question.ask}</h3>
      <div className={styles.outcome}>
        <span className={text.cap}>Finding</span> <Finding question={question} revision={edition.revision} name={name} />
      </div>
      {reused(question, edition.revision) && (
        <p>The executable inputs match. Compare the original wording, scope, assumptions and limits with this revision.</p>
      )}
      {question.result && !question.current && <p>The Forma build has changed since this run.</p>}
      {question.result?.detail && <p className={styles.explanation}>{question.result.detail}</p>}
      <dl className={styles.facts}>
        <dt>Tool</dt>
        <dd>
          <Tool question={question} /> · <PageLink to={id + '.sources'}>
            {question.file}{question.config && ' · ' + question.config}
          </PageLink>
        </dd>
        <dt>Scope</dt><dd className={styles.words}>{question.scope}</dd>
        <dt>Assumptions</dt>
        <dd className={question.assumptions.length ? styles.words : undefined}><Lines lines={question.assumptions} /></dd>
        <dt>Limits</dt><dd className={styles.words}><Lines lines={question.limits} /></dd>
      </dl>
      <RecordedRun name={name} revision={edition.revision} question={question} />
      {previous.length > 0 && (
        <Fold summary={'Earlier runs · ' + previous.length}>
          {() => previous.map((run, i) => (
            <RecordedRun key={i} name={name} revision={edition.revision} earlier={i + 1} question={{ ...question, ...run, previous: [] }} />
          ))}
        </Fold>
      )}
      <div id={id + '.sources'} tabIndex={-1} role="group" aria-label="Question sources">
        <Fold summary={question.config ? 'native model and configuration' : 'native model'}>
          {() => files.map((file) => file && <SourceFile key={file} edition={edition} file={file} />)}
        </Fold>
        <QuestionBindings edition={edition} id={question.id} />
      </div>
    </section>
  );
}

// Earlier executions have their own tool and Forma versions. Only the latest answer has a currency judgement.
function RecordedRun({ name, revision, question, earlier }: {
  name: string; revision: number; question: FormalQuestion; earlier?: number;
}) {
  const { result, fromRevision, at, forma, basis } = question;
  if (!result) return null;
  return (
    <div className={styles.result}>
      {earlier && (
        <>
          <div className={styles.outcome}>
            <span className={text.cap}>Earlier run {earlier}</span> {result.outcome} · <Tool question={question} />
          </div>
          {result.detail && <p className={styles.explanation}>{result.detail}</p>}
        </>
      )}
      <div className={text.sub}>
        {at && <>Recorded <RecordedTime at={at} /></>}
        {fromRevision && !reused(question, revision) && <> · <RunLink name={name} question={question} /></>}
        {forma && ' · Forma ' + forma}
      </div>
      {basis && <Fold summary="Run basis">{basis}</Fold>}
      <NativeEvidence question={question} />
      <Fold summary="native result">
        {() => <pre className={text.pre}>{typeof result.native === 'string' ? result.native : JSON.stringify(result.native, null, 2)}</pre>}
      </Fold>
    </div>
  );
}
