// A saved design concern has a reading of its own, even without sources, operations or external links.
import { canCompare } from '../../../domain/derive/formal.ts';
import type { Edition, Examination } from '../../../domain/intent.ts';
import { plural } from '../../../domain/words.ts';
import { questionId, type Place } from '../../app/address.ts';
import { Fold } from '../../ui/Fold.tsx';
import { PageLink } from '../../ui/PageLink.tsx';
import text from '../../ui/text.module.css';
import { ReadingLink, useReadingSheet } from '../sheet/ReadingLink.tsx';
import { LinkedChecks } from './CheckReading.tsx';
import { Question } from './Question.tsx';
import { Finding, RecordedTime, Subjects, Title, Tool } from './ReadingParts.tsx';
import { SourceFile } from './Source.tsx';
import { Declarations } from './Subjects.tsx';
import { Transitions } from './Transitions.tsx';
import styles from './Checks.module.css';

type ExamPlace = Extract<Place, { kind: 'examination' }>;

export function Examinations({ place, selected }: { place: ExamPlace; selected?: string }) {
  const { formal } = useReadingSheet();
  const exam = formal.examinations.find((e) => e.name === selected);
  if (!exam) return selected ? (
    <><Title>Examination missing from this reading</Title><p>{selected}</p></>
  ) : (
    <>
      <Title>No examinations saved</Title>
      <p>Start with a design concern. Add a model and its questions when you have them.</p>
      <pre className={text.pre}>forma init NAME "Design concern"</pre>
    </>
  );
  const revision = place.revision;
  const edition = revision === undefined ? exam : [exam, ...exam.history].find((e) => String(e.revision) === String(revision));
  if (!edition) return (
    <>
      <Title>Revision missing from this reading</Title>
      <p>{exam.name} · revision {revision}</p>
      <ReadingLink to={{ kind: 'examination', id: exam.name }}>Open current revision</ReadingLink>
    </>
  );
  const historical = edition !== exam;
  const shared = historical ? [] : formal.subjects.filter((s) => s.meanings.length > 1 && s.meanings.some((m) => m.name === exam.name));
  const compare = canCompare(formal.examinations);
  const reviews = edition.subjects.filter((s) => s.review.length);
  const links = historical ? [] : exam.links.filter((l) => l.status !== 'current');
  const files = Object.keys(edition.files);
  return (
    <div key={edition.revision}>
      <div className={styles.eyebrow}>Examination · {exam.name} · {historical && 'earlier '}revision {edition.revision}</div>
      <Title words>{edition.question}</Title>
      <div className={styles.identifier}>Saved <RecordedTime at={edition.at} /></div>
      {exam.history.length > 0 && <Revisions exam={exam} edition={edition} />}
      {place.question && !edition.questions.some((q) => q.id === place.question) && (
        <p role="status">Question {place.question} is absent from revision {edition.revision}.</p>
      )}
      {place.declaration && !edition.subjects.some((s) => s.id === place.declaration) && (
        <p role="status">Subject {place.declaration} is absent from revision {edition.revision}.</p>
      )}
      {place.transition && !edition.transitions.length && (
        <p role="status">Revision {edition.revision} has no declared transitions.</p>
      )}
      {shared.length > 0 && (
        <div className={styles.shared}>
          <span className={text.cap}>Shared subjects </span><Subjects ids={shared.map((s) => s.id)} />
        </div>
      )}
      {reviews.length > 0 && <p className={styles.review}>
        <PageLink to="declarations">{plural(reviews.length, 'design reference')} to review</PageLink>
      </p>}
      {links.length > 0 && <p className={styles.review}>
        <PageLink to="linked-checks">{plural(links.length, 'Intent link')} to review</PageLink>
      </p>}
      {edition.questions.length ? <Findings edition={edition} name={exam.name} /> : <p>No native questions in this revision.</p>}
      <nav aria-label="In this examination" className={styles.jump}>
        {edition.transitions.length > 0 && <PageLink to="transitions">{plural(edition.transitions.length, 'declared transition')}</PageLink>}
        {edition.subjects.length > 0 && <PageLink to="declarations">{plural(edition.subjects.length, 'subject')}</PageLink>}
        {files.length > 0 && <PageLink to="all-files">{plural(files.length, 'native file')}</PageLink>}
        {!historical && exam.links.length > 0 && <PageLink to="linked-checks">{plural(exam.links.length, 'Intent Check')}</PageLink>}
      </nav>
      {edition.transitions.length > 0 && <Transitions key={place.transition} edition={edition} selected={place.transition} />}
      <Declarations edition={edition} historical={historical} />
      {!historical && <LinkedChecks exam={exam} />}
      {edition.questions.map((question) => (
        <Question key={question.id} question={question} exam={exam} edition={edition} compare={compare} />
      ))}
      {files.length > 0 && (
        <section className={styles.exam}>
          <h3 id="all-files" tabIndex={-1} className={text.cap}>All native files · revision {edition.revision}</h3>
          {files.map((file) => (
            <Fold key={file} summary={file}>{() => <SourceFile edition={edition} file={file} />}</Fold>
          ))}
        </section>
      )}
    </div>
  );
}

function Revisions({ exam, edition }: { exam: Examination; edition: Edition }) {
  return (
    <nav aria-label="Revisions" className={styles.revisions}>
      {[exam, ...exam.history.toReversed()].map((saved) => (
        <ReadingLink key={saved.revision} current={saved === edition}
          to={{ kind: 'examination', id: exam.name, revision: saved === exam ? undefined : saved.revision }}>
          {saved === exam && 'Current · '}Revision {saved.revision}
        </ReadingLink>
      ))}
    </nav>
  );
}

function Findings({ edition, name }: { edition: Edition; name: string }) {
  return (
    <nav className={styles.findings} aria-label="Findings">
      <h3 className={text.cap}>Findings</h3>
      <ul>
        {edition.questions.map((question) => (
          <li key={question.id}>
            <PageLink to={questionId(question.id)}>{name} / {question.id}</PageLink>
            <span><Tool question={question} /></span>
            <span><Finding question={question} revision={edition.revision} /></span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
