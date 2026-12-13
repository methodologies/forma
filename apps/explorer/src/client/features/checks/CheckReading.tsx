// Intent supplies context for a live examination. Each link retains its own original claim and reasons.
import { checksIn } from '../../../domain/derive/formal.ts';
import type { Examination, IntentCheck } from '../../../domain/intent.ts';
import text from '../../ui/text.module.css';
import { ReadingLink, useReadingSheet } from '../sheet/ReadingLink.tsx';
import { Finding, Lines, Title, Tool } from './ReadingParts.tsx';
import styles from './Checks.module.css';

const status = { current: 'Link current', review: 'Link needs review', missing: 'Check missing', unavailable: 'Intent unavailable' };

function Connection({ exam, link, reverse }: {
  exam: Examination;
  link: Examination['links'][number];
  reverse?: boolean;
}) {
  return (
    <div className={styles.connection}>
      {reverse ? (
        <h4 className={styles.ask}>
          <ReadingLink to={{ kind: 'examination', id: exam.name }}>{exam.name}</ReadingLink> · {exam.question}
        </h4>
      ) : (
        <ReadingLink to={{ kind: 'check', id: link.check }}>{link.check}</ReadingLink>
      )}
      <div className={link.status === 'current' ? text.sub : styles.review}>
        <b>{status[link.status]}</b>
        {link.review.length > 0 && <Lines lines={link.review} />}
      </div>
      <dl className={styles.facts}>
        <dt>Claim at link</dt><dd className={styles.words}>{link.claim}</dd>
        <dt>Reason</dt><dd className={styles.words}>{link.because}</dd>
        {link.relies.length > 0 && <><dt>Relies on</dt><dd>{link.relies.join(', ')}</dd></>}
        <dt>Linked at</dt>
        <dd>
          <ReadingLink to={{ kind: 'examination', id: exam.name, revision: link.revision }}>
            {exam.name} · revision {link.revision}
          </ReadingLink>
        </dd>
      </dl>
      {reverse && (
        exam.questions.length ? (
          <ul className={styles.bound}>
            {exam.questions.map((question) => (
              <li key={question.id}>
                <ReadingLink to={{ kind: 'examination', id: exam.name, question: question.id }}>
                  {exam.name} / {question.id}
                </ReadingLink>
                {' · '}<Tool question={question} /> · <Finding question={question} revision={exam.revision} />
                <div className={styles.words}>{question.scope}</div>
              </li>
            ))}
          </ul>
        ) : <p>No native questions in this examination.</p>
      )}
    </div>
  );
}

export function LinkedChecks({ exam }: { exam: Examination }) {
  const { formal: { intent } } = useReadingSheet();
  if (!exam.links.length) return null;
  return (
    <section className={styles.exam} aria-labelledby="linked-checks">
      <h3 className={text.cap} id="linked-checks" tabIndex={-1}>Linked Intent Checks</h3>
      {intent.problem && <p className={styles.explanation}>{intent.problem}</p>}
      {exam.links.map((link) => <Connection key={link.check} exam={exam} link={link} />)}
    </section>
  );
}

export function CheckReading({ selected }: { selected?: string }) {
  const { formal } = useReadingSheet();
  const { status, problem } = formal.intent;
  const { check, connections = [] } = checksIn(formal).find((entry) => entry.id === selected) ?? {};
  const absent = status === 'available' ? (selected ? 'Check missing from Intent' : 'No Checks in Intent')
    : status === 'absent' ? 'No Intent project' : 'Intent unavailable';
  return (
    <>
      <Title words={!!check}>{check?.claim ?? absent}</Title>
      {selected && <div className={styles.identifier}>{selected}</div>}
      {problem && <p className={styles.explanation}>{problem}</p>}
      {check && <CheckDetails check={check} />}
      {connections.length ? (
        <section className={styles.exam}>
          <h3 className={text.cap}>Linked examinations</h3>
          {connections.map(({ exam, link }) => <Connection key={exam.name} exam={exam} link={link} reverse />)}
        </section>
      ) : check && <p>No examination links to this Check.</p>}
    </>
  );
}

function CheckDetails({ check }: { check: IntentCheck }) {
  return (
    <dl className={styles.facts}>
      <dt>Source</dt>
      <dd>{check.record}{check.section && ' · ' + check.section} · {check.file}:{check.line}</dd>
      <dt>Record</dt>
      <dd className={styles.words}>{check.title}{check.summary && <div>{check.summary}</div>}</dd>
      {check.holdsWhen && <><dt>Holds when</dt><dd className={styles.words}>{check.holdsWhen}</dd></>}
      {check.failsWhen && <><dt>Fails when</dt><dd className={styles.words}>{check.failsWhen}</dd></>}
      {check.evidence && <><dt>Evidence</dt><dd className={styles.words}>{check.evidence}</dd></>}
      {check.limits && <><dt>Limits</dt><dd className={styles.words}>{check.limits}</dd></>}
      <dt>Applied by</dt>
      <dd>declared <b>{check.method || 'not stated'}</b> · effective <b>{check.effective}</b></dd>
      <dt>Tests</dt>
      <dd>{check.tests.length ? check.tests.map((test) => <div key={test}>{test}</div>) : 'none active'}</dd>
      <dt>Check hash</dt><dd>{check.hash}</dd>
    </dl>
  );
}
