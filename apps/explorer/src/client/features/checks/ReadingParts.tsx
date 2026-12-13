import { Fragment, type ReactNode } from 'react';
import type { FormalQuestion } from '../../../domain/intent.ts';
import { say } from '../../../domain/words.ts';
import text from '../../ui/text.module.css';
import { ReadingLink } from '../sheet/ReadingLink.tsx';
import styles from './Checks.module.css';

const tools = { tlc: 'TLC', alloy: 'Alloy', spock: 'Spock', quint: 'Quint' };

export function Title({ children, words }: { children: ReactNode; words?: boolean }) {
  return <h2 id="reading-title" tabIndex={-1} className={words ? styles.claim : styles.empty}>{children}</h2>;
}

export function Lines({ lines }: { lines: string[] }) {
  if (lines.length < 2) return <>{lines[0] ?? 'none stated'}</>;
  return <ul className={text.plain}>{lines.map((line, i) => <li key={i}>{line}</li>)}</ul>;
}

export function Subjects({ ids }: { ids: string[] }) {
  return ids.map((id, i) => (
    <Fragment key={id}>{i > 0 && ', '}<ReadingLink to={{ kind: 'subject', id }}>{id}</ReadingLink></Fragment>
  ));
}

export function Review({ reasons, title }: { reasons: string[]; title: string }) {
  if (!reasons.length) return null;
  return <div className={styles.review}><b>{title}</b><Lines lines={reasons} /></div>;
}

export function Tool({ question }: { question: FormalQuestion }) {
  return <>{say(tools, question.engine)}{question.result && ' ' + question.result.version} · {question.operation} {question.target}</>;
}

export function reused(question: FormalQuestion, revision: number) {
  return question.result !== null && question.fromRevision !== undefined && question.fromRevision !== revision;
}

export function RunLink({ name, question }: { name: string; question: FormalQuestion }) {
  return (
    <ReadingLink to={{ kind: 'examination', id: name, revision: question.fromRevision, question: question.id }}>
      Run from revision {question.fromRevision}
    </ReadingLink>
  );
}

/** Keep the run's origin beside its finding, even in a short list with no detail open. */
export function Finding({ question, revision, name }: { question: FormalQuestion; revision: number; name?: string }) {
  if (!question.result) return <>not run</>;
  return (
    <>
      {!question.current && <strong>run due again · recorded </strong>}{question.result.outcome}
      {reused(question, revision) && (
        <> · question at revision {revision} · {name
          ? <RunLink name={name} question={question} />
          : <>run from revision {question.fromRevision}</>}</>
      )}
    </>
  );
}

export function RecordedTime({ at }: { at: string }) {
  return <time dateTime={at}>{at.replace('T', ' ').replace(/Z$/, ' UTC')}</time>;
}
