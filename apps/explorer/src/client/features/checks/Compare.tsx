// Pair two operations by explicit choice. Each keeps its own scope, bindings and clock.
import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { boundSubjects, questionKey } from '../../../domain/derive/formal.ts';
import { nativeRows } from '../../../domain/derive/nativeState.ts';
import { nativePaths, type NativePath } from '../../../domain/derive/nativeTrace.ts';
import type { Edition, Examination, FormalQuestion } from '../../../domain/intent.ts';
import { address, type Place } from '../../app/address.ts';
import { Fold } from '../../ui/Fold.tsx';
import { PageLink } from '../../ui/PageLink.tsx';
import text from '../../ui/text.module.css';
import { ReadingLink, useReadingSheet } from '../sheet/ReadingLink.tsx';
import { type Position, type Side, usePosition } from './comparisonVisit.ts';
import { Finding, Lines, RecordedTime, reused, Review, RunLink, Title, Tool } from './ReadingParts.tsx';
import { Binding } from './Source.tsx';
import styles from './Checks.module.css';
import pair from './Compare.module.css';

type Choice = { key: string; exam: Examination; edition: Edition; question: FormalQuestion };
type ComparePlace = Extract<Place, { kind: 'compare' }>;

export function Compare({ place }: { place: ComparePlace }) {
  const { formal, standing } = useReadingSheet();
  const navigate = useNavigate();
  const subject = formal.subjects.find((s) => s.id === place.id);
  // Subject membership describes current revisions. The unrestricted picker
  // also offers earlier questions, including those since removed or renamed.
  const choices = formal.examinations.flatMap((exam) => {
    const editions = place.id ? [exam] : [exam, ...exam.history.toReversed()];
    return editions.flatMap((edition) => edition.questions.flatMap((question) => {
      if (place.id && !subject?.questions.some((q) => q.name === exam.name && q.id === question.id)) return [];
      return [{ key: questionKey(exam.name, edition, question.id), exam, edition, question }];
    }));
  });
  const initial = (key: string | undefined, other?: Choice) => {
    if (key) return choices.find((c) => c.key === key);
    const remaining = choices.filter((c) => c !== other);
    // Prefer a second examination. Where possible, start with two paths the reader can step through.
    const otherExams = remaining.filter((c) => c.exam !== other?.exam);
    const latest = remaining.filter((c) => c.exam === c.edition);
    const candidates = otherExams.length ? otherExams : latest.length ? latest : remaining;
    return candidates.find((c) => (c.question.result?.steps.length ?? 0) > 1) ?? candidates[0];
  };
  const left = initial(place.left, place.right ? initial(place.right) : undefined);
  const right = initial(place.right, left);
  const choose = (a: string, b: string) => navigate(address(standing, { ...place, left: a, right: b }));
  return (
    <article className={styles.detail} aria-labelledby="reading-title">
      <Title>Compare questions</Title>
      {place.id && (
        <p>
          Bound to <ReadingLink to={{ kind: 'subject', id: place.id }}>{place.id}</ReadingLink>
          {' · '}<ReadingLink to={{ kind: 'compare' }}>All questions</ReadingLink>
        </p>
      )}
      {left && right ? (
        <Comparison
          left={left} right={right}
          picker={(side, choice) => (
            <label className={pair.picker}>
              <span className={text.cap}>{side} question</span>
              <select value={choice.key} onChange={(event) => {
                const key = event.target.value;
                if (side === 'Left') choose(key, right.key);
                else choose(left.key, key);
              }}>
                {choices.map(({ key, exam, edition, question }) => (
                  <option key={key} value={key}>revision {edition.revision} · {exam.name} / {question.id}{exam === edition ? ' (current)' : ''}</option>
                ))}
              </select>
            </label>
          )}
        />
      ) : (
        <>
          <p>{place.left || place.right ? 'A selected question is missing from this reading.' : 'A comparison needs two questions.'}</p>
          {choices.length > 1
            ? <ReadingLink to={{ kind: 'compare', id: place.id }}>Choose again</ReadingLink>
            : <ReadingLink to={{ kind: 'examination' }}>Examinations</ReadingLink>}
        </>
      )}
    </article>
  );
}

function Comparison({ left, right, picker }: { left: Choice; right: Choice; picker(side: Side, choice: Choice): ReactNode }) {
  const choices = [left, right];
  // Each saved question has one latest matching execution through a given revision.
  const sameRun = left.exam === right.exam && left.question.id === right.question.id &&
    left.question.result && right.question.result && left.question.fromRevision !== undefined &&
    left.question.fromRevision === right.question.fromRevision;
  const row = (label: string, show: (choice: Choice) => ReactNode) => (
    <div className={pair.row}>
      <h3 className={text.cap}>{label}</h3>
      {choices.map((choice, i) => <div key={i}>{show(choice)}</div>)}
    </div>
  );
  const bound = choices.map(({ edition, question }) => boundSubjects(edition, question.id));
  const { formal } = useReadingSheet();
  const shared = bound[0]!.filter(({ subject }) => bound[1]!.some((b) => b.subject.id === subject.id));
  return (
    <>
      <div className={pair.together}>
        {picker('Left', left)}
        {picker('Right', right)}
      </div>
      <nav aria-label="In this comparison" className={styles.jump}>
        <PageLink to="comparison-bindings">Source bindings</PageLink>
        <PageLink to="comparison-states">Recorded states</PageLink>
      </nav>
      {row('Examination', ({ exam, edition, question }) => (
        <>
          <ReadingLink to={{ kind: 'examination', id: exam.name, revision: edition.revision, question: question.id }}>
            {exam.name} / {question.id}
          </ReadingLink> · {edition === exam ? 'current' : 'earlier'} revision {edition.revision}
          <div className={styles.words}>{edition.question}</div>
        </>
      ))}
      {row('Operation', ({ question }) => (
        <>
          <div className={styles.words}><strong>{question.ask}</strong></div>
          <Tool question={question} />
          <div className={text.sub}>{question.file}{question.config && ' · ' + question.config}</div>
        </>
      ))}
      {row('Finding', ({ exam, edition, question }) => (
        <>
          <strong><Finding question={question} revision={edition.revision} name={exam.name} /></strong>
          {question.result && <div className={styles.explanation}>{question.result.detail}</div>}
          {question.fromRevision && (
            <div className={text.sub}>
              {!reused(question, edition.revision) && (
                <><RunLink name={exam.name} question={question} />{question.at && ' · '}</>
              )}
              {question.at && <RecordedTime at={question.at} />}
            </div>
          )}
        </>
      ))}
      {sameRun && <p>Both sides show the same run from revision {left.question.fromRevision}.</p>}
      {row('Scope', ({ question }) => <div className={styles.words}>{question.scope}</div>)}
      {row('Assumptions', ({ question }) => <div className={styles.words}><Lines lines={question.assumptions} /></div>)}
      {row('Limits', ({ question }) => <div className={styles.words}><Lines lines={question.limits} /></div>)}
      {choices.some(({ exam, edition }) => edition === exam && exam.links.length) && row('Intent links', ({ exam, edition }) =>
        edition !== exam ? 'Links belong to the current revision.' : exam.links.length ? exam.links.map((link) => (
          <div key={link.check} className={link.status === 'current' ? undefined : styles.review}>
            <ReadingLink to={{ kind: 'check', id: link.check }}>{link.check}</ReadingLink> · {link.status}
            {link.review.length > 0 && <div><Lines lines={link.review} /></div>}
          </div>
        )) : 'No linked Check.')}
      <div className={pair.section}>
        <h3 id="comparison-bindings" tabIndex={-1} className={text.cap}>Source bindings</h3>
        {shared.length === 0 && <p>These questions share no bound subject.</p>}
        {[...new Set(bound.flatMap((items) => items.map(({ subject }) => subject.id)))].map((id) => (
          <div key={id} className={pair.row}>
            <div>{formal.subjects.some((s) => s.id === id)
              ? <ReadingLink to={{ kind: 'subject', id }}>{id}</ReadingLink>
              : id}</div>
            {choices.map(({ key, exam, edition }, i) => {
              const local = bound[i]!.find((b) => b.subject.id === id);
              if (!local) return <div key={i}>No binding to this question.</div>;
              return (
                <div key={i}>
                  <div className={styles.words}>{local.subject.meaning}</div>
                  <Review title="Design reference needs review" reasons={local.subject.review} />
                  {local.bindings.map((binding, j) => (
                    <Fold key={key + '/' + j} summary={<>{binding.file} · <code>{binding.term}</code></>}>
                      {() => <Binding edition={edition} name={exam.name} binding={binding} />}
                    </Fold>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className={pair.section}>
        <h3 id="comparison-states" tabIndex={-1} className={text.cap}>Recorded states</h3>
        <p>Choose each step independently. The same name or step number can mean different things in each model.</p>
        <div className={pair.together}>
          <History key={'left/' + left.key} side="Left" choice={left} />
          <History key={'right/' + right.key} side="Right" choice={right} />
        </div>
      </div>
    </>
  );
}

function History({ side, choice }: { side: Side; choice: Choice }) {
  const { exam, edition, question } = choice;
  const { position, move, origin, remember } = usePosition(side);
  const index = position.path;
  const paths = useMemo(() => question.result && question.operation !== 'prove'
    ? nativePaths(question.engine, question.result) : [], [question]);
  const path = paths[index];
  const label = (path: NativePath) => [path.title, path.subject, path.kind].filter(Boolean).join(' · ');
  return (
    <div role="group" aria-label={side + ' history'} className={styles.history}>
      <div className={pair.intro}>
        <div className={pair.legend}>
          <ReadingLink id={origin} onFollow={remember}
            to={{ kind: 'examination', id: exam.name, revision: edition.revision, question: question.id }}>
            {exam.name} / {question.id} · revision {edition.revision}
          </ReadingLink>
          {reused(question, edition.revision) && <> · run from revision {question.fromRevision}</>}
          {question.result && !question.current && <> · run due again</>}
        </div>
        {paths.length > 1 && (
          <select aria-label={side + ' path'} value={index} onChange={(event) => move({ path: Number(event.target.value), field: '' })}>
            {paths.map((p, i) => <option key={i} value={i}>{label(p)}</option>)}
          </select>
        )}
        {path ? <strong>{label(path)}</strong> : 'No recorded states.'}
        {path?.qualification && <p>{path.qualification}</p>}
      </div>
      {path && <RecordedState key={index} side={side} path={path} engine={question.engine} position={position} move={move} />}
    </div>
  );
}

function RecordedState({ side, path, engine, position, move }: {
  side: Side; path: NativePath; engine: string; position: Position; move(next: Position): void;
}) {
  const { steps, loop } = path;
  const last = steps.length - 1;
  const { step: at = last, field } = position;
  const setAt = (step: number) => move({ ...position, step });
  const step = steps[at]!;
  const rows = nativeRows(step, undefined, engine);
  // Keep the reader's choice visible even if this step omits it.
  const values = new Map(rows.map(({ name, value }) => [name, value]));
  if (field && !values.has(field)) values.set(field, undefined);
  const start = Math.min(Math.max(at - 2, 0), Math.max(last - 4, 0));
  return (
    <>
      <div className={pair.steps}>
        {last > 0 && (
          <div className={styles.path}>
            {start > 0 && <button onClick={() => setAt(0)}>First step</button>}
            {steps.slice(start, start + 5).map((item, i) => (
              <button key={start + i} aria-pressed={start + i === at} onClick={() => setAt(start + i)}>
                {start + i} · {item.label}
              </button>
            ))}
            {start + 4 < last && <button onClick={() => setAt(last)}>Last step</button>}
          </div>
        )}
      </div>
      <div aria-live="polite">
        {last > 0 && (
          <input type="range" min={0} max={last} value={at} aria-label={side + ' step'}
            aria-valuetext={at + ' of ' + last + ' · ' + step.label}
            onChange={(event) => setAt(event.target.valueAsNumber)} />
        )}
        {step.label}{step.source && ' · ' + step.source}
        {loop && <p>{loop.stuttering ? 'The last state stutters.' : (loop.action ?? 'The last state') + ' returns to step ' + loop.at + '.'}</p>}
      </div>
      <select aria-label={side + ' value'} value={field} onChange={(event) => move({ ...position, field: event.target.value })}>
        <option value="">All values</option>
        {Array.from(values.keys(), (name) => <option key={name} value={name}>{name}</option>)}
      </select>
      <dl className={pair.values} aria-label={side + ' state'}>
        {Array.from(field ? [field] : values.keys(), (name) => (
          <div key={name}>
            <dt>{name}</dt><dd>{values.get(name) ?? <i>absent</i>}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
