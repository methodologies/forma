import { Fragment } from 'react';
import { theoryOf } from '../../../../library/src/browse.mjs';
import { prediction } from '../../../../library/src/wording.mjs';
import type { Group, Sheet } from '../domain/reading.ts';
import { Empty, Fold, Missing, Passage, Rule, State, To } from './primitives.tsx';
import { GroupTitle, type Page, theoryLabel } from './Filters.tsx';
import { partName } from '../domain/system.ts';
import { experimentAt, systemAt, topicAt, type Route } from './route.ts';

type FileEntry = Sheet['files'][number];
type ProjectPage = Page & { groups: readonly Group[] };

function FilePath({ path }: { path: string }) {
  return path.split('/').map((part, i) => <Fragment key={i}>{i > 0 && <>/<wbr /></>}{part}</Fragment>);
}

function Count({ label, value }: { label: string; value: number }) {
  return <td data-zero={!value || undefined}><span aria-hidden="true">{label} </span>{value || '·'}</td>;
}

function Directory({ sheet, groups, route }: ProjectPage) {
  const files = new Map(sheet.files.map((f) => [f.path, f]));
  return <>
    {!groups.length && <p className="empty">No declared file matches this path.</p>}
    {groups.map((group) => <section className="fileGroup" key={group.name}>
      <GroupTitle group={group} />
      <table className="files" aria-label={group.name}>
        <thead><tr><th scope="col">File</th><th scope="col">Rerun</th><th scope="col">Review</th><th scope="col">Findings</th><th scope="col">Links</th></tr></thead>
        <tbody>{group.items.map((item) => {
          const f = files.get(item.id)!;
          const rerun = f.experiments.filter((q) => q.effect === 'rerun').length;
          return <tr key={f.path}>
            <th scope="row"><To to={{ view: 'files', file: f.path, scope: route.scope, under: route.under }}><FilePath path={item.label} /></To>
              {!f.experiments.length && !f.findings.length && !f.links.length && <div className="caption">No experiments linked</div>}
            </th>
            <Count label="Rerun" value={rerun} /><Count label="Review" value={f.experiments.length - rerun} />
            <Count label="Findings" value={f.findings.length} /><Count label="Links" value={f.links.length} />
          </tr>;
        })}</tbody>
      </table>
    </section>)}
    <p className="more asideText">Counts refer to experiments to rerun, experiments to review, distinct findings to revisit and direct Check links.
      Only declared dependencies appear here.</p>
  </>;
}

type Declaration = FileEntry['declarations'][number];

function declarationRoute(sheet: Sheet, { file, field, id }: Declaration): Route | undefined {
  const theory = theoryOf(file);
  if (!theory || !sheet.theories.some((t) => t.key === theory)) return;
  if (field === 'file') return { theory, view: 'models', model: id };
  if (id.includes(':')) return { theory, view: 'models', subject: id };
  return experimentAt(theory, id);
}

function Declarations({ file, sheet }: { file: FileEntry; sheet: Sheet }) {
  const alone = !file.experiments.length && !file.findings.length && !file.links.length;
  if (!file.declarations.length && !alone) return null;
  const fields = new Map<string, Declaration[]>();
  for (const d of file.declarations) {
    const group = fields.get(d.file) ?? [];
    group.push(d);
    fields.set(d.file, group);
  }
  const details = <>
    <dl className="inputLocations">
      {[...fields].map(([path, entries]) => <div key={path}>
        <dt><code><FilePath path={path} /></code></dt>
        <dd className="caption">{entries.map((d, i) => {
          const route = declarationRoute(sheet, d);
          return <Fragment key={i}>{i > 0 && ', '}{route ? <To to={route}>{d.id}</To> : d.id} · {d.field}</Fragment>;
        })}</dd>
      </div>)}
    </dl>
    {file.declarations.some((entry) => entry.field === 'driver') &&
      <p>The Spock test’s <code>entry</code> must match the driver path. Replay needs the original path.</p>}
  </>;
  if (!alone) return <Fold title="Declared in Forma" id={'declared:' + file.path}>{details}</Fold>;
  const owner = sheet.theories.find((t) => t.key === theoryOf(file.path));
  return <section>
    <Rule>Declared in Forma</Rule>
    <p>No experiments are linked to this file in this reading.
      {owner && <> <To to={{ theory: owner.key, view: 'models' }}>{theoryLabel(owner.key)} · Models and vocabulary</To></>}</p>
    {!!fields.size && details}
  </section>;
}

function Consequences({ file, sheet, scope, under }: { file: FileEntry; sheet: Sheet; scope?: string; under?: string }) {
  const indirect = file.findings.filter((f) => f.via.length);
  const byKey = new Map(sheet.theories.map((t) => [t.key, t]));
  const experiments = {
    rerun: file.experiments.filter((q) => q.effect === 'rerun'),
    review: file.experiments.filter((q) => q.effect === 'review'),
  };
  return <>
    <div className="preface"><code><FilePath path={file.path} /></code><To to={{ view: 'files', scope, under }}>All files</To></div>
    {!!file.accounts?.length && <div className="fileAccounts">
      <Fold title="Component accounts" id={file.path + '#accounts'}>
        {file.accounts.map(({ component, kind, id, title }) => <p key={[component, kind, id].join('/')}>
          {kind === 'component' ? <To to={systemAt(component)}>{title}</To> :
            <><To to={topicAt(kind, component + '/' + id)}>{partName(sheet.system, component)} · {title}</To> · {kind}</>}
        </p>)}
      </Fold>
    </div>}
    <Declarations file={file} sheet={sheet} key={file.path} />
    {(['rerun', 'review'] as const).map((effect) => !!experiments[effect].length && <section key={effect}>
      <Rule>{effect === 'rerun' ? 'Rerun if this changes' : 'Review the interpretation if this changes'}</Rule>
      {experiments[effect].map(({ theory, id, roles }) => {
        const t = byKey.get(theory)!;
        const q = t.experiments.find((v) => v.id === id)!;
        const findings = t.findings.filter((f) => f.evidence.some((e) => e.id === id));
        const links = t.links.filter((l) => l.experiments.includes(id));
        return <Passage className="fileReading" key={theory + '#' + id} margin={<>
          {findings.length > 0 && <h4>Findings</h4>}
          {findings.map((f) => <p key={f.id}><To to={{ theory, view: 'findings', finding: f.id }}>{f.conclusion}</To></p>)}
          {links.length > 0 && <h4>Check links</h4>}
          {links.map((l) => <p key={l.id}><To to={{ theory, view: 'intent', link: l.id }}>{l.check}</To></p>)}
          {!findings.length && !links.length && <p className="asideText">No finding or Check cites this experiment.</p>}
        </>}>
          <div className="eyeline">{theoryLabel(theory)} · {id} · <State state={q.state} /></div>
          <h3><To to={experimentAt(theory, id, q.run)}>{q.statement}</To></h3>
          <p className="caption">{prediction(q)} · {roles.join(', ')} · {q.operation} · {q.target}</p>
          {q.observation && <p>Required fields · <code>{q.observation.fields.join(', ')}</code></p>}
        </Passage>;
      })}
    </section>)}
    {!!indirect.length && <section>
      <Rule>Findings that depend on the result</Rule>
      {indirect.map(({ theory, id, via }) => {
        const f = byKey.get(theory)!.findings.find((v) => v.id === id)!;
        return <Passage className="fileReading" key={theory + '#' + id} margin={<><h4>Reopen if</h4><p>{f.reopen}</p></>}>
          <div className="eyeline">{theoryLabel(theory)} · {id} · <State state={f.state} /></div>
          <h3><To to={{ theory, view: 'findings', finding: id }}>{f.conclusion}</To></h3>
          <p className="caption">Cites <code>{via.map(theoryLabel).join(', ')}</code></p>
        </Passage>;
      })}
    </section>}
    {!!file.links.length && <section>
      <Rule>Review these Check links directly</Rule>
      {file.links.map(({ theory, id, roles }) => {
        const link = byKey.get(theory)!.links.find((v) => v.id === id)!;
        return <Passage className="fileReading" key={theory + '#' + id} margin={<><h4>Left open</h4><p>{link.limits}</p></>}>
          <div className="eyeline">{theoryLabel(theory)} · {roles.join(', ')} · <State state={link.state} /></div>
          <h3><To to={{ theory, view: 'intent', link: id }}>{link.check}</To></h3>
          <p>{link.because}</p>
        </Passage>;
      })}
    </section>}
  </>;
}

export function Files(props: ProjectPage) {
  const { route, sheet } = props;
  const file = sheet.files.find((f) => f.path === route.file);
  if (route.file !== undefined && !file) return <Missing item="File" to={{ view: 'files' }}>All declared files</Missing>;
  if (!sheet.files.length && !sheet.unresolved.length) return <Empty title="No dependencies declared">
    An experiment connects its sources, drivers and recordings. Declare other files in <code>watch</code>.</Empty>;
  return <>
    {sheet.unresolved.length > 0 && <div className="notice">
      <p>Some dependencies could not be resolved.</p>
      {sheet.unresolved.map((u) => <p key={u.theory + '#' + u.experiment}>
        <To to={experimentAt(u.theory, u.experiment)}>{theoryLabel(u.theory)} · {u.experiment}</To> · {u.reason}</p>)}
    </div>}
    {file ? <Consequences file={file} sheet={sheet} scope={route.scope} under={route.under} /> : <Directory {...props} />}
  </>;
}
