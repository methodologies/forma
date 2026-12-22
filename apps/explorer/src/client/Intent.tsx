import { paragraphs, readAt } from '../../../../library/src/wording.mjs';
import type { Link, Theory } from '../domain/reading.ts';
import { Filters, ids, visible, type Page } from './Filters.tsx';
import { collection, Empty, Evidence, Fold, Label, Missing, Notices, Passage, Raw, ReviewNote, State, To } from './primitives.tsx';
import { CheckTopics } from './components/links.tsx';

function Commitment({ context, root }: { context: NonNullable<Link['context']>; root: string }) {
  const file = (name: string) => {
    const path = root === '.' ? name : root + '/' + name;
    return <To to={{ view: 'files', file: path }}><code>{path}</code></To>;
  };
  return <dl>
    <Label title="Owner">{context.owner.title} · {file(context.owner.file)}
      {!context.section.prose.trim() && context.section.name && ' · ' + context.section.name}
      {context.owner.summary && <p>{context.owner.summary}</p>}</Label>
    {context.section.prose.trim() && <Label title={context.section.name ?? 'Context'}>
      {paragraphs(context.section.prose).map((part, i) => <p key={i}>{part}</p>)}</Label>}
    <Label title="Holds when">{context.check.holdsWhen}</Label>
    <Label title="Fails when">{context.check.failsWhen}</Label>
    <Label title="Evidence">{context.check.evidence}</Label>
    <Label title="Check limits">{context.check.limits}</Label>
    <Label title="Method">{context.check.appliedBy ?? 'Undeclared'} · effective {context.method}</Label>
    {context.tests.map((v, i) => <Label key={i} title="Test">{file(v.path)} · {v.test}</Label>)}
    {context.records?.map((v) => <Label key={v.id} title="Relies on">{v.id} · {file(v.file)}</Label>)}
  </dl>;
}

export function Intent({ t, route, go, sheet }: Page & { t: Theory }) {
  const groups = visible(sheet.view.pages.checks, { scope: t.key });
  const keep = ids(visible(groups, route));
  const list = t.links.filter((l) => route.link ? l.id === route.link || l.root + '#' + l.check === route.link : keep.has(l.id));
  return <>
    <Filters {...{ groups, route, go }} label="linked Checks" />
    {route.link && !list.length ? <Missing item="Check" to={{ theory: t.key, view: 'intent' }}>All connections</Missing> :
      !t.links.length ? <Empty title="No linked Checks">
        <p>Use <code>forma checks</code> to inspect an Intent collection or <code>forma propose</code> to draft a change from a finding.</p>
        <p>A theory can also stand alone.</p>
      </Empty> : !list.length && <p className="empty">No matching Checks.</p>}
    {list.map((link) => <Passage key={link.id} margin={<>
      <h4>Connection</h4><p>{link.because}</p>
      <h4>Left open</h4><p>{link.limits}</p>
      <h4>Experiments</h4>
      {link.pins.map((p) => {
        const q = t.experiments.find((q) => q.id === p.id);
        return <Evidence key={p.id} theory={t.key} id={p.id} run={q?.run} outcome={q?.outcome ?? q?.state} restrictions={q?.restrictions} />;
      })}
      <p><To to={{ view: 'checks', link: link.id }}>Across theories</To></p>
    </>}>
      <div className="eyeline"><span className="exactPath">{collection(link.root)}{link.check}</span> · <State state={link.state} /></div>
      <h2>{link.current?.check.claim ?? link.claim}</h2>
      <CheckTopics sheet={sheet} check={link} />
      <Notices {...link} then={readAt.link} />
      <ReviewNote item={link} />
      {link.current ? <>
        <Commitment context={link.current} root={link.root} />
      </> : <p className="notice">The Check is unavailable. This is the saved wording.</p>}
      {!!link.relies.length && !link.context?.records?.length && <p>Relies on {link.relies.join(', ')}</p>}
      {link.context && link.state !== 'current' && (link.current ?
        <Fold title="Check at the time of linking" id={link.id}>
          <p>{link.context.check.claim}</p>
          <Commitment context={link.context} root={link.root} />
        </Fold> :
        <Commitment context={link.context} root={link.root} />)}
      {link.context && <Raw title="Saved basis" id={'basis-' + link.id} value={link.context} />}
    </Passage>)}
    {route.link && <div className="more"><To to={{ theory: t.key, view: 'intent' }}>All connections</To></div>}
  </>;
}
