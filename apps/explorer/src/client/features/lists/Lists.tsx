// The four lists after the documents (presentation.md §explorer, The lists), each thing once, as ruled
// schedules. A name in a list opens under that list, one at a time.
import type { ReactNode } from 'react';
import type { Sheet } from '../../../domain/reading.ts';
import { cx } from '../../ui/cx.ts';
import { OpenedThings } from '../../ui/opening/OpenedThings.tsx';
import { TargetContext, useOpenings } from '../../ui/opening/targets.ts';
import { PageLink } from '../../ui/PageLink.tsx';
import { Ref } from '../../ui/Ref.tsx';
import text from '../../ui/text.module.css';
import styles from './Lists.module.css';

type Lists = Sheet['lists'];

/** The lists, by the id each has on the page and the title it stands under. */
export const LISTS = [
  { id: 'claims', title: 'Claims' },
  { id: 'assumptions', title: 'Assumptions' },
  { id: 'examination', title: 'Examination' },
  { id: 'limits', title: 'Limits' },
] as const;

export function ListsAtTheEnd({ lists }: { lists: Lists }) {
  const [claims, assumptions, examination, limits] = LISTS;
  return (
    <>
      <List {...claims}>
        <ClaimSchedule groups={lists.claims} />
      </List>
      <List {...assumptions}>
        <AssumptionSchedule schedule={lists.assumptions} />
      </List>
      <List {...examination}>
        <ExaminationSchedules examination={lists.examination} />
      </List>
      <List {...limits}>
        <ul className={styles.limits}>
          {lists.limits.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
      </List>
    </>
  );
}

function List({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const openings = useOpenings(true);
  return (
    <section className={styles.list} id={id}>
      <h2 className={cx(text.forma, styles.title)}>{title}</h2>
      <div className={cx(text.forma, styles.body)}>
        <TargetContext value={openings.target}>{children}</TargetContext>
      </div>
      <OpenedThings openings={openings} placement="start" />
    </section>
  );
}

type Column = { label: string; num?: boolean };

function Head({ columns }: { columns: Column[] }) {
  return (
    <thead>
      <tr>
        {columns.map(({ label, num }) => (
          <th key={label} scope="col" className={cx(text.cap, num && styles.num)}>
            {label}
          </th>
        ))}
      </tr>
    </thead>
  );
}

/** Repeat the column name beside each value on narrow sheets. */
function Row({ columns, cells }: { columns: Column[]; cells: ReactNode[] }) {
  return (
    <tr>
      {columns.map(({ label }, i) => (
        <td key={label} className={typeof cells[i] === 'number' ? styles.num : undefined}>
          {cells[i] != null && (
            <>
              <span aria-hidden="true" className={cx(text.cap, styles.label)}>{label}</span>
              <span>{cells[i]}</span>
            </>
          )}
        </td>
      ))}
    </tr>
  );
}

function ClaimSchedule({ groups }: { groups: Lists['claims'] }) {
  const columns = [{ label: 'claim' }, { label: 'standing' }, { label: 'section' }];
  return (
    <table className={styles.schedule} aria-label="Claims">
      <Head columns={columns} />
      <tbody>
        {groups.map((group) => [
          <tr key={group.title} className={styles.group}>
            <th colSpan={3}>
              {group.title}
              {group.span && ' · span'}
              {group.shared && ` · each ${group.shared}`}
            </th>
          </tr>,
          ...group.rows.map((row) => (
            <Row key={row.ref.id} columns={columns} cells={[
              <Ref to={row.ref} />,
              row.says,
              row.section && <PageLink to={row.section.sectionId}>{row.section.heading}</PageLink>,
            ]} />
          )),
        ])}
      </tbody>
    </table>
  );
}

function AssumptionSchedule({ schedule }: { schedule: Lists['assumptions'] }) {
  const columns = [{ label: 'assumption' }, { label: 'answered by' }, { label: 'claims', num: true }];
  return (
    <table className={styles.schedule} aria-label="Assumptions">
      <Head columns={columns} />
      <tbody>
        {schedule.rows.map((row) => (
          <Row key={row.ref.id} columns={columns} cells={[<Ref to={row.ref} />, row.provider, row.claims]} />
        ))}
        {schedule.bounds.map((group) => [
          <tr key={group.model.id} className={styles.group}>
            <th colSpan={3}>
              beyond the bounds of <Ref to={group.model} />
              {group.bounds && (
                <>
                  {' · '}
                  <span className={styles.plain}>{group.bounds}</span>
                </>
              )}
              {` · taken on for ${group.taken} of ${group.rows.length}`}
            </th>
          </tr>,
          ...group.rows.map((row) => (
            <Row key={row.ref.id} columns={columns} cells={[<Ref to={row.ref} />, row.provider, 1]} />
          )),
        ])}
      </tbody>
    </table>
  );
}

function ExaminationSchedules({ examination }: { examination: Lists['examination'] }) {
  const models = [{ label: 'model' }, { label: 'engine' }, { label: 'covers' }, { label: 'established', num: true }];
  const corrections = [{ label: 'correction' }, { label: 'on' }];
  const decisions = [{ label: 'decisions' }, { label: 'by, as declared' }];
  return (
    <>
      <table className={styles.schedule} aria-label="Models">
        <Head columns={models} />
        <tbody>
          {examination.models.map((model) => (
            <Row key={model.ref.id} columns={models} cells={[
              <Ref to={model.ref} />, model.engine, model.covers, model.established,
            ]} />
          ))}
        </tbody>
      </table>
      {examination.corrections.length > 0 && (
        <table className={styles.schedule} aria-label="Corrections">
          <Head columns={corrections} />
          <tbody>
            {examination.corrections.map((correction) => (
              <Row key={correction.ref.id} columns={corrections} cells={[correction.kind, <Ref to={correction.ref} />]} />
            ))}
          </tbody>
        </table>
      )}
      <table className={styles.schedule} aria-label="Decisions">
        <Head columns={decisions} />
        <tbody>
          {examination.decisions.map((maker) => (
            <Row key={maker.by} columns={decisions} cells={[maker.count, maker.by]} />
          ))}
        </tbody>
      </table>
    </>
  );
}
