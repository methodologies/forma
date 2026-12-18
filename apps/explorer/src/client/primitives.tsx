import { useState, type ReactNode } from 'react';
import {
  Button, Disclosure, DisclosurePanel, Input, Link, ListBox, ListBoxItem,
  Popover, SearchField, Select, SelectValue,
} from 'react-aria-components';
import type { Entry, Experiment, Run, Theory, Work } from '../domain/reading.ts';
import { address, experimentAt, wasOpen, type Route } from './route.ts';
import compass from './compass.svg';

export function NextStep({ work }: { work: Work }) {
  return <>
    <p>{work.action}</p>
    {work.command && <>
      <p className="caption">From the project root</p>
      <pre tabIndex={0} className="source">{work.command}</pre>
    </>}
  </>;
}

export function ReviewNote({ item }: { item: PickReview }) {
  const note = item.confirmation;
  if (!note) return null;
  const at = (note.at ?? item.at)?.slice(0, 10);
  return <div className="reviewNote">
    <div className="eyeline">{item.state && item.state !== 'current' ? 'Previously confirmed' : 'Confirmed'}
      {note.by && ' by ' + note.by}{at && ' · ' + at}</div>
    <p>{note.because}</p>
    <div className="caption">Reviewed · {note.changes.join(' · ')}</div>
  </div>;
}
type PickReview = { at?: string; state?: string; confirmation?: Experiment['confirmation'] };

export function Reopen({ when }: { when: string }) {
  return <div className="reopen"><div className="caption">Reopen condition</div><p>{when}</p></div>;
}

export function Mark() {
  return <img alt="" className="compass" width="28" height="28" src={compass} />;
}

export function To({ to, children, current, className, label, onFollow }: {
  to: Route; children: ReactNode; current?: boolean; className?: string; label?: string; onFollow?: () => void;
}) {
  return <Link href={address(to)} aria-current={current ? 'page' : undefined}
    aria-label={label} className={className ?? 'ref'} onPress={onFollow}>{children}</Link>;
}

export function Passage({ children, margin, className = '' }: { children: ReactNode; margin?: ReactNode; className?: string }) {
  return <div className={'passage ' + className}>
    <div className="writing">{children}</div>
    <div className="margin">{margin}</div>
  </div>;
}

export function Rule({ children }: { children: ReactNode }) {
  return <h2 className="rule">{children}</h2>;
}

export function Search({ label, value, change, autoFocus }: {
  label: string; value: string; change: (text: string) => void; autoFocus?: boolean;
}) {
  return <SearchField aria-label={label} value={value} onChange={change} autoFocus={autoFocus} className="search">
    <Input placeholder={label} />
    <Button className="plain" aria-label="Clear search">Clear</Button>
  </SearchField>;
}

export function Pick({ label, value, choices, select }: {
  label: string; value?: string; choices: [string, string][]; select: (value: string) => void;
}) {
  return <Select aria-label={label} className="pick" selectedKey={value ?? null} placeholder={label}
    onSelectionChange={(key) => { if (key != null && String(key) !== value) select(String(key)); }}>
    <Button className="picker"><SelectValue /><span aria-hidden="true">▾</span></Button>
    <Popover className="choices" placement="bottom start">
      <ListBox>{choices.map(([key, name]) => <ListBoxItem key={key} id={key} textValue={name}>{name}</ListBoxItem>)}</ListBox>
    </Popover>
  </Select>;
}

export function Fold({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  const name = id ?? title;
  const [open, setOpen] = useState(() => wasOpen(name));
  return <Disclosure className="fold" data-fold={name} isExpanded={open} onExpandedChange={setOpen}>
    <Button slot="trigger" className="turn"><span aria-hidden="true">{open ? '▾' : '▸'}</span>{title}</Button>
    <DisclosurePanel className="foldBody">{open && children}</DisclosurePanel>
  </Disclosure>;
}

export function State({ state, children }: { state: string; children?: ReactNode }) {
  return <span className={'stateWord ' + state}>{children ?? state.replaceAll('-', ' ')}</span>;
}

export function Outcome({ q }: { q: Entry }) {
  const expectedFailure = q.state === 'current' && (q.outcome === 'counterexample' || q.outcome === 'diverges');
  return <>
    <State state={q.outcome ?? q.state} />{expectedFailure && ' as expected'}
    {q.run && ' · run ' + q.run}{q.run && q.state !== 'current' && ' · ' + q.state}
  </>;
}

export function Notices({ reasons }: { reasons: readonly string[] }) {
  return reasons.length ? <div className="notice">{reasons.map((s, i) => <p key={i}>{s}</p>)}</div> : null;
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty"><h2>{title}</h2><div>{children}</div></div>;
}

export function Missing({ item, to, children }: { item: string; to: Route; children: ReactNode }) {
  return <div className="empty"><h2>{item} unavailable</h2>
    <p>This address has no matching {item.toLowerCase()} in this reading.</p>
    <To to={to}>{children}</To></div>;
}

export function Label({ title, children }: { title: string; children: ReactNode }) {
  return <div className="labelled"><dt>{title}</dt><dd>{children}</dd></div>;
}

export function Evidence({ theory, id, run, outcome, children }: {
  theory: string; id: string; run?: string; outcome?: string; children?: ReactNode;
}) {
  return <div className="citation">
    <To to={experimentAt(theory, id, run)}>{children ?? id}</To>
    {run && <span>run {run}</span>}
    {outcome && <State state={outcome} />}
  </div>;
}

export function format(value: unknown, space = 0): string {
  if (value === undefined) return '—';
  const json = JSON as typeof JSON & { rawJSON?: (s: string) => unknown };
  return JSON.stringify(value, (_, v: unknown) => {
    if (v && typeof v === 'object' && '#bigint' in v && Object.keys(v).length === 1 && typeof v['#bigint'] === 'string' &&
        /^-?[1-9]\d*$/.test(v['#bigint'])) return json.rawJSON?.(v['#bigint']) ?? v['#bigint'];
    return v;
  }, space);
}

export function Raw({ title, value, id }: { title: string; value: unknown; id?: string }) {
  return <Fold title={title} id={id}><Code value={value} /></Fold>;
}
function Code({ value }: { value: unknown }) {
  return <pre tabIndex={0} className="source">{format(value, 2)}</pre>;
}

export function optionsFor(t: Theory) {
  return [...new Set([...t.experiments.map((q) => q.id), ...t.runs.flatMap((r) => r.answers.map((a) => a.id))])];
}

export function selection(t: Theory, qid?: string, rid?: string) {
  const id = qid ?? t.experiments[0]?.id ?? t.runs[0]?.answers[0]?.id;
  const q = t.experiments.find((q) => q.id === id);
  const runs = t.runs.filter((r) => r.answers.some((a) => a.id === id)).reverse();
  const names = t.runChoices.find((entry) => entry.id === id)?.names ?? [];
  const ambiguous = rid === undefined && names.length > 1;
  const run = ambiguous ? undefined : runs.find((r) => r.id === (rid ?? names[0]));
  const answer = run?.answers.find((a) => a.id === id);
  return { q, id, runs, run, answer, ambiguous };
}

export function RunSelect({ runs, run, q, select, label = 'Run' }: {
  runs: readonly Run[]; run?: Run; q?: Experiment; select: (id: string) => void; label?: string;
}) {
  return <Pick label={label} value={run?.id} select={select}
    choices={runs.map((r) => [r.id, 'Run ' + r.id + ' · ' + r.at.slice(0, 10) + (r.id === q?.run ? ' · same execution inputs' : '')])} />;
}
