import { unfollowed } from '../../../../library/src/wording.mjs';
import { Assumptions } from './components/Assumptions.tsx';
import { SubjectLink } from './components/links.tsx';
import { Filters, ids, sections, theoryLabel, visible } from './Filters.tsx';
import type { Sheet, Subject, Theory } from '../domain/reading.ts';
import { partAt, partName, representation } from '../domain/system.ts';
import { Empty, Evidence, Fold, Label, Missing, Passage, Pick, Rule, To } from './primitives.tsx';
import { modelAt, position, systemAt, type Go, type Route } from './route.ts';

// A model names an assumption without its type. Both lists bring a term
// into every experiment that starts from the model.
function relies(m: Theory['models'][number], id: string) {
  return !!m.uses?.includes(id) || !!m.assumes?.some((name) => 'assumption:' + name === id);
}

function Details({ t, s, sheet }: { t: Theory; s: Subject; sheet: Sheet }) {
  const meanings = sheet.subjects.find((v) => v.id === s.id)?.meanings;
  const term = meanings?.find((v) => v.theory === t.key);
  const others = meanings?.filter((v) => v.theory !== t.key);
  const experiments = t.experiments.filter((q) => term?.experiments.includes(q.id));
  const models = t.models.filter((m) => relies(m, s.id));
  return <Passage margin={<>
    {s.bindings?.map((b, i) => {
      const m = t.models.find((m) => m.file === b.file);
      const lines = m?.source?.split(/\r?\n/).flatMap((l, n) => l.includes(b.term) ? [n + 1] : []) ?? [];
      return <div key={i}>
        <h4>Source binding</h4>
        <To to={{ theory: t.key, view: 'models', model: m?.id, subject: s.id }}>{b.file}</To>
        <p><code>{b.term}</code> · {lines.length ? <span className="jumps">{lines.map((n) =>
          <To key={n} to={{ theory: t.key, view: 'models', model: m?.id, subject: s.id, line: String(n) }}>line {n}</To>)}</span> :
          'term unavailable'}</p>
        {b.experiments && <p>For {b.experiments.join(', ')}</p>}
      </div>;
    })}
    {models.length > 0 && <><h4>Models using this subject</h4>
      {models.map((m) => <p key={m.id}><To to={{ theory: t.key, view: 'models', model: m.id, subject: s.id }}>
        {m.id}</To></p>)}</>}
    {experiments.length > 0 && <><h4>Used by</h4>
      {experiments.map(({ id, run, outcome, restrictions }) => <Evidence key={id} theory={t.key} {...{ id, run, outcome, restrictions }} />)}</>}
    {term?.consumers.map((c) => <div key={c.theory}>
      <h4>Imported by <span className="exactPath">{theoryLabel(c.theory)}</span></h4>
      {c.experiments.map((id) => <Evidence key={id} theory={c.theory} id={id} />)}
    </div>)}
    {s.watch?.length ? <><h4>Watched files</h4>{s.watch.map((file) => {
      const path = file.startsWith('project:') ? file.slice(8) : t.area.slice(0, -'forma'.length) + file;
      return <code key={file} className="path">{sheet.files.some((v) => v.path === path) ?
        <To to={{ view: 'files', file: path }}>{path}</To> : path}</code>;
    })}</> : null}
  </>}>
    <h3>{s.id}</h3><p>{s.meaning}</p>
    {s.refersTo && <SubjectLink system={sheet.system} address={s.refersTo} />}
    {s.failsWhen && <p><strong>Fails when</strong> {s.failsWhen}</p>}
    {sheet.gaps.filter((g) => ['assumption', 'property'].includes(g.kind) && g.id === s.id && (g.owner ?? g.theory) === t.key)
      .map((g) => <p className="asideText" key={g.message}>{g.message}</p>)}
    {s.dependsOn?.map((key) => <p key={key}>Depends on <To to={{ theory: t.key, view: 'models', subject: key }}>{key}</To></p>)}
    {!!others?.length && <>
      <h4>Meanings elsewhere</h4>
      {others.map((v) => <p key={v.theory}><To to={{ theory: v.theory, view: 'models', subject: s.id }}>{theoryLabel(v.theory)}</To> · {v.meaning}</p>)}
    </>}
  </Passage>;
}

export function Models({ t, sheet, route, go }: { t: Theory; sheet: Sheet; route: Route; go: Go }) {
  const termsByName = new Map(t.subjects.map((s) => [s.id, s]));
  const groups = [
    ...sections(t.models, (m) => m.id, () => 'Source files', (m) => [m.file, m.meaning, ...m.sources ?? []]),
    ...sheet.view.pages.subjects.map((group) => ({ ...group,
      items: group.items.filter((row) => termsByName.has(row.id)).map((row) => {
        const s = termsByName.get(row.id)!;
        return { ...row, detail: s.meaning, search: [s.failsWhen, ...s.dependsOn ?? [],
          ...s.bindings?.flatMap((b) => [b.term, b.file]) ?? []].join(' ') };
      }),
    })).filter((group) => group.items.length),
  ];
  const keep = ids(visible(groups, route));
  const filtering = !!route.group || !!route.filter;
  const list = t.subjects.filter((s) => keep.has(s.id));
  const models = t.models.filter((m) => keep.has(m.id));
  const named = route.subject ? termsByName.get(route.subject) : undefined;
  const focus = named ?? (filtering && !models.length ? list[0] : undefined);
  const here = { theory: t.key, view: 'models', part: route.part } as const;
  // A subject can have a precise source binding, a model-level use, both or neither.
  const bound = focus?.bindings?.map((b) => t.models.find((m) => m.file === b.file)).find((m) => m);
  const linked = bound ?? (focus && t.models.find((m) => relies(m, focus.id)));
  const m = route.model ? t.models.find((m) => m.id === route.model) : focus ? linked : models[0];
  const filters = <Filters {...{ groups, route, go }} label="models and subjects" />;
  if (route.subject && !named) return <>{filters}<Missing item="Subject" to={here}>Read this theory’s vocabulary</Missing></>;
  if (route.model && !m) return <>{filters}<Missing item="Model" to={here}>Read this theory’s models</Missing></>;
  if (named && m && !named.bindings?.some((b) => b.file === m.file) && !relies(m, named.id)) {
    return <>{filters}<Missing item="Model connection" to={{ ...here, subject: named.id }}>Read {named.id}</Missing></>;
  }
  if (filtering && !keep.size) return <>{filters}<p className="empty">No matching models or subjects.</p></>;
  const chosen = focus ?? list.find((s) => s.bindings?.some((b) => b.file === m?.file))
    ?? list.find((s) => m && relies(m, s.id)) ?? (!m ? list[0] : undefined);
  const lines = m?.source?.split(/\r?\n/);
  const terms = chosen?.bindings?.filter((b) => b.file === m?.file).map((b) => b.term) ?? [];
  const requested = position(route.line, -1);
  if (route.line && (lines?.[requested] === undefined || (route.subject && !terms.some((term) => lines[requested]?.includes(term))))) {
    return <>{filters}<Missing item="Source line" to={{ ...route, line: undefined }}>Read the current source</Missing></>;
  }
  return <>
    {filters}
    {list.length > 0 && <>
      <div className="preface"><h2>Vocabulary</h2></div>
      <nav className="localLinks" aria-label="Subjects">{list.map((s) => <To key={s.id} current={s.id === chosen?.id}
        to={{ ...here, subject: s.id, filter: route.filter, group: route.group }}>{s.id}</To>)}</nav>
      {chosen && <Details s={chosen} t={t} sheet={sheet} />}
    </>}
    {!filtering && !!t.transitions.length && <div className="transitions">
      <Fold title="Declared transitions">
        <p className="asideText">These steps describe the design. See a recorded history for a reached step.</p>
        {t.transitions.map((v, i) => <p key={i}><code>{v.from} → {v.action} → {v.to}</code> {v.when}</p>)}
      </Fold>
    </div>}
    {focus && !m && t.models.length > 0 && <p className="asideText">
      No binding or direct use connects this subject to a current model. <To to={here}>Browse the theory’s models</To>
    </p>}
    {m ? <>
      <Rule>Current source</Rule>
      <div className="fileSource">
        <div className="row"><h3>{m.file}</h3>
          <Pick label="Model" value={m.id} choices={t.models.map((m) => [m.id, m.id + ' · ' + m.file])}
            select={(model) => go({ ...here, model })} /></div>
        <p>{m.meaning}</p>
        {m.represents && <p className="caption">Model · {representation[m.represents]}</p>}
        {m.variants && Object.entries(m.variants).map(([target, variant]) =>
          <p className="caption" key={target}>Target <code>{target}</code> · {representation[variant]}</p>)}
        {!!m.about?.length && <p className="caption">System <span className="jumps">{m.about.map((id) =>
          partAt(sheet.system, id) ? <To key={id} to={systemAt(id)}>{partName(sheet.system, id)}</To> :
            <span key={id}>{id} · unavailable</span>)}</span></p>}
        {!!m.uses?.length && <p className="caption">Uses <span className="jumps">{m.uses.map((id) =>
          <To key={id} to={{ ...here, model: m.id, subject: id }}>{id}</To>)}</span></p>}
        {!!m.sources?.length && <p className="caption">Imported sources · <span className="jumps">{m.sources.map((ref) =>
          <To key={ref} to={modelAt(ref)}>{theoryLabel(ref)}</To>)}</span></p>}
        {(!!m.assumptions?.length || m.incomplete) && <dl><Label title="Built into the model">
          <Assumptions items={m.assumptions ?? []} theory={t.key} system={sheet.system} />
          {m.incomplete && <p>{unfollowed}</p>}</Label></dl>}
        {lines ? <pre tabIndex={0} className="source numbered">{lines.map((line, i) =>
          <span key={i} data-destination={i === requested ? '' : undefined} tabIndex={i === requested ? -1 : undefined}
            className={i === requested || terms.some((term) => line.includes(term)) ? 'bound' : ''}>
            <i aria-hidden="true">{i + 1}</i>{line}{'\n'}</span>)}</pre> : <p>Source unavailable. <To to={{ theory: t.key, view: 'review' }}>Read review</To></p>}
      </div>
    </> : !t.models.length && <Empty title="No model yet">Start with the smallest behaviour that can distinguish the alternatives.</Empty>}
  </>;
}
