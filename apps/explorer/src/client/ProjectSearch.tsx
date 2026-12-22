import { useState } from 'react';
import { Button, Checkbox, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { kinds, kindTitle, lists, termsOf, type Entry } from '../domain/accounts.ts';
import type { Sheet } from '../domain/reading.ts';
import { partName } from '../domain/system.ts';
import { matches, theoryLabel } from '../../../../library/src/browse.mjs';
import { prediction } from '../../../../library/src/wording.mjs';
import { Search, To, Unread } from './primitives.tsx';
import { experimentAt, systemAt, topicAt, type Route } from './route.ts';

type Hit = { to: Route; title: string; detail?: string };
type Results = Map<string, Hit[]>;

function wordsOf(entry: Entry): (string | undefined)[] {
  if ('description' in entry) return [entry.description, ...(entry.transitions ?? []).flatMap((t) => [t.action, t.when, t.effect])];
  return [entry.statement, entry.rationale, 'origin' in entry ? entry.origin : entry.failsWhen];
}

function search(sheet: Sheet, query: string, needs: boolean) {
  const results: Results = new Map();
  const related: Results = new Map();
  const all = !query.trim();
  const included = new Set(sheet.theories.filter((t) => !needs || t.review.length).map((t) => t.key));
  const allowed = (keys: readonly string[]) => !needs || keys.some((key) => included.has(key));
  function add(section: string, to: Route, title: string, detail?: string, via?: string) {
    const target = via ? related : results;
    if (!target.has(section)) target.set(section, []);
    target.get(section)!.push({ to, title, detail: via ? 'Via ' + via + ' · ' + detail : detail });
  }
  const accounts = new Map(sheet.system.accounts?.map((a) => [a.component, a]));
  if (!all) for (const p of sheet.system.participants) {
    const parent = p.within && partName(sheet.system, p.within);
    if (allowed(p.theories) && matches(query, p.id, p.name, parent, accounts.get(p.id)?.responsibility)) {
      const kind = p.kind === 'actor' ? 'Actor' : p.kind === 'external' ? 'External system' : 'Component';
      add('System', systemAt(p.id), partName(sheet.system, p.id), parent ? kind + ' in ' + parent : kind);
    }
  }
  if (!all) for (const a of accounts.values()) {
    const owner = partName(sheet.system, a.component);
    for (const kind of kinds) for (const entry of a[lists[kind]]) {
      const theories = [...entry.treatments, ...('assumedIn' in entry ? entry.assumedIn : [])].map((v) => v.theory);
      if (!allowed(theories)) continue;
      const words = wordsOf(entry);
      if (matches(query, a.component, owner, entry.id, entry.title, ...words,
        ...entry.intent.flatMap((ref) => [ref.record, ref.check, ref.current?.claim, ref.saved?.claim]))) {
        add(kindTitle[kind], topicAt(kind, a.component + '/' + entry.id), entry.title, owner + ' · ' + words[0]);
      }
    }
    const theories = sheet.system.participants.find((p) => p.id === a.component)?.theories ?? [];
    // A component keeps its words on the pages of the entries that use them.
    const pages = kinds.flatMap((kind) => a[lists[kind]].map((entry) => ({ to: topicAt(kind, a.component + '/' + entry.id), terms: termsOf(entry, a) })));
    for (const term of a.subjects) if (allowed(theories) && matches(query, term.id, term.title, term.meaning))
      add('Subjects', pages.find(({ terms }) => terms.includes(term))?.to ?? systemAt(a.component), term.title ?? term.id, owner + ' · ' + term.meaning);
  }
  if (!all) for (const i of sheet.system.interactions) {
    const endpoints = partName(sheet.system, i.from) + ' → ' + partName(sheet.system, i.to);
    if (allowed(i.theories) && matches(query, i.id, i.title, endpoints))
      add('Interactions', systemAt(i.id), partName(sheet.system, i.id), endpoints);
  }
  if (!all) for (const branch of sheet.view.branches) {
    if (allowed(branch.theories) && matches(query, branch.name, branch.path))
      add('Views', { under: branch.path }, branch.path, branch.theories.length + (branch.theories.length === 1 ? ' theory' : ' theories'));
  }
  const uses = new Map<string, string>();
  if (!all) for (const row of sheet.view.pages.files.flatMap((g) => g.items)) {
    if (allowed(row.theories) && matches(query, row.label, row.id)) {
      add('Files', { view: 'files', file: row.id }, row.label, row.detail);
      uses.set(row.id, row.label);
    }
  }
  const experiments = new Map<string, string>(), findings = new Map<string, string>(), links = new Map<string, string>();
  for (const file of sheet.files) if (uses.has(file.path)) {
    for (const [entries, ids] of [[file.experiments, experiments], [file.findings, findings], [file.links, links]] as const)
      for (const e of entries) ids.set(e.theory + '#' + e.id, uses.get(file.path)!);
  }
  for (const t of sheet.theories) {
    const theory = t.key, label = theoryLabel(theory);
    if (!included.has(theory)) continue;
    if (all || matches(query, label, theory, t.title, t.context, t.topic))
      add('Theories', { theory }, label, t.title);
    if (all) continue;
    for (const f of t.findings) {
      const direct = matches(query, f.id, f.conclusion, f.reopen);
      const via = findings.get(theory + '#' + f.id);
      if (direct || via) add('Findings', { theory, view: 'findings', finding: f.id },
        f.conclusion, label + ' · ' + f.state, direct ? undefined : via);
    }
    for (const q of t.experiments) {
      const direct = matches(query, q.id, q.statement, q.model, q.target, q.scope, q.definition, ...q.limits,
        q.control?.name, q.refinement?.via, q.observation?.path, ...q.observation?.files ?? []);
      const via = experiments.get(theory + '#' + q.id);
      if (direct || via) add('Experiments', experimentAt(theory, q.id, q.run), q.id,
        label + ' · ' + prediction(q) + ' · ' + q.statement, direct ? undefined : via);
    }
    for (const m of t.models) if (matches(query, m.id, m.file, m.meaning))
      add('Models', { theory, view: 'models', model: m.id }, m.file, label + ' · ' + m.id + ' · ' + m.meaning);
    for (const l of t.links) {
      const direct = matches(query, l.root, l.check, l.claim, l.savedClaim, l.because, l.limits);
      const via = links.get(theory + '#' + l.id);
      if (direct || via) add('Checks', { theory, view: 'intent', link: l.id }, (l.unavailable ? 'Saved · ' : '') + l.claim,
        label + ' · ' + l.check, direct ? undefined : via);
    }
    for (const s of t.subjects) if (matches(query, s.id, s.meaning))
      add('Subjects', { view: 'subjects', subject: s.id }, s.id, label + ' · ' + s.meaning);
    for (const entry of [...t.review, ...t.gaps]) {
      const detail = 'reasons' in entry ? entry.reasons.join(' · ') : entry.message;
      if (matches(query, entry.kind, entry.id, detail))
        add('Review', { theory, view: 'review' }, label + ' · ' + entry.id, detail);
    }
  }
  // What cannot be read has no theory of its own to be found in.
  for (const { theory, kind, id, state, reasons } of sheet.issues) if (all || matches(query, theory, theoryLabel(theory), kind, id, ...reasons))
    add('Review', { view: 'review' }, theoryLabel(theory) + ' · ' + state, reasons.join(' · '));
  const ordered: Results = new Map();
  for (const name of ['System', 'Behaviours', 'Properties', 'Assumptions', 'Theories', 'Interactions', 'Views', 'Findings', 'Models', 'Files', 'Checks', 'Experiments', 'Subjects', 'Review']) {
    if (results.has(name)) ordered.set(name, results.get(name)!);
  }
  for (const [name, rows] of related) ordered.set('Related ' + name.toLowerCase(), rows);
  return ordered;
}

function Results({ sheet, query, needs, close }: {
  sheet: Sheet; query: string; needs: boolean; close: () => void;
}) {
  const [expanded, expand] = useState<string[]>([]);
  if (!query.trim() && !needs) return <p className="asideText">
    Search this project across all branches. Try a component name, a finding or a file path.</p>;
  const hits = search(sheet, query, needs);
  return <>{!hits.size && <p role="status">No matching entries.</p>}{[...hits].map(([name, rows]) => {
    const limit = expanded.includes(name) ? rows.length : 5;
    return <section key={name} className="hits">
      <h3>{name} <span className="caption">{rows.length}</span></h3>
      {rows.slice(0, limit).map(({ to, title, detail }, i) => <div key={i} className="searchHit">
        <To onFollow={close} to={to}>{title}</To>{detail && <p>{detail}</p>}
      </div>)}
      {rows.length > limit && <Button className="plain" onPress={() => expand([...expanded, name])}>
        Show all {rows.length} {name.toLowerCase()}</Button>}
    </section>;
  })}<Unread sheet={sheet} onFollow={close} /></>;
}

export function ProjectSearch({ sheet }: { sheet: Sheet }) {
  const [query, setQuery] = useState('');
  const [needs, setNeeds] = useState(false);
  return <DialogTrigger>
    <Button className="tool">Search</Button>
    <ModalOverlay isDismissable className="veil"><Modal className="overlay">
      <Dialog className="dialog">{({ close }) => <>
        <div className="row"><Heading slot="title">Search this project</Heading><Button className="tool" onPress={close}>Close</Button></div>
        <div onKeyDownCapture={(e) => {
          if (e.key === 'Escape' && !e.nativeEvent.isComposing) { e.preventDefault(); e.stopPropagation(); close(); }
        }}>
          <Search label="Search project" value={query} change={setQuery} autoFocus />
        </div>
        <Checkbox className="check" isSelected={needs} onChange={setNeeds}>
          <span aria-hidden="true" />Only theories needing review</Checkbox>
        <Results key={query + String(needs)} {...{ sheet, query, needs, close }} />
      </>}</Dialog>
    </Modal></ModalOverlay>
  </DialogTrigger>;
}
