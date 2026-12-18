import { accountRows } from './accounts.mjs';
import { tables } from './schema.mjs';

export function rowsOf(map, subjects) {
  const rows = Object.fromEntries(Object.keys(tables).map((name) => [name, []]));
  accountRows(rows, map);
  for (const s of [...map.system.participants, ...map.system.interactions]) {
    if (s.kind) rows.participants.push([s.id, s.kind, s.name, s.within ?? '', s.source]);
    else rows.interactions.push([s.id, s.from, s.to, s.title, s.source]);
    for (const { path, available } of s.files) rows.context_files.push([s.id, path, String(available)]);
    for (const { root, record, title, path } of s.intent) rows.context_records.push([s.id, root, record, title, path]);
    for (const key of s.theories) rows.system_members.push([s.id, key]);
  }
  for (const t of map.theories) {
    const k = t.key;
    for (const key of t.about ?? []) rows.about.push([key, k, 'theory', '']);
    for (const v of t.transitions) rows.transitions.push([k, v.from, v.action, v.to, v.when ?? '']);
    rows.theories.push([k, t.area, t.title, t.topic ?? '']);
    for (const m of t.models) {
      for (const key of m.about ?? []) rows.about.push([key, k, 'model', m.id]);
      rows.models.push([k, m.id, m.role, k + '/' + m.file, m.meaning]);
      for (const ref of m.imports) rows.model_imports.push([k, m.id, ...ref.split('#')]);
    }
    for (const q of t.experiments) {
      rows.experiments.push([k, q.id, q.operation, q.model, q.target, q.definition, q.state, q.outcome ?? '', q.run ?? '']);
      const program = q.observation?.program;
      if (program) rows.about.push([program, k, 'program', q.id]);
      if (q.represents || program) rows.predictions.push([k, q.id, q.represents ?? '', program ?? '']);
      if (q.refinement) {
        const { against, spec, via } = q.refinement;
        rows.refinements.push([k, q.id, ...against.split('#'), spec, via]);
      }
    }
    for (const f of t.findings) {
      rows.findings.push([k, f.id, f.conclusion, f.reopen, f.state]);
      for (const v of f.from ?? []) rows.citations.push([k, f.id, v.theory, v.id]);
      for (const e of f.evidence) rows.evidence.push([k, 'finding', f.id, e.id]);
    }
    for (const l of t.links) {
      rows.check_links.push([k, l.id, l.root, l.check, l.state]);
      for (const id of l.experiments) rows.evidence.push([k, 'link', l.id, id]);
    }
  }
  for (const { id, meanings } of subjects) {
    for (const { theory, meaning, experiments, consumers, ...rest } of meanings) {
      rows.meanings.push([id, theory, meaning, JSON.stringify(rest)]);
      for (const experiment of experiments) rows.subject_uses.push([id, theory, theory, experiment]);
      for (const c of consumers) {
        for (const experiment of c.experiments) rows.subject_uses.push([id, theory, c.theory, experiment]);
      }
    }
  }
  for (const f of map.files) {
    rows.files.push([f.path]);
    for (const v of f.accounts ?? []) rows.account_files.push([f.path, v.component, v.kind, v.id, v.title]);
    for (const q of f.experiments) {
      for (const role of q.roles) rows.experiment_files.push([f.path, q.theory, q.id, role, q.effect]);
    }
    for (const v of f.findings) rows.finding_files.push([f.path, v.theory, v.id, JSON.stringify(v.via), JSON.stringify(v.experiments)]);
    for (const l of f.links) for (const role of l.roles) rows.check_files.push([f.path, l.theory, l.id, role]);
    for (const d of f.declarations) rows.declarations.push([f.path, d.file, d.id, d.field]);
  }
  for (const { path, parent, name, theories } of map.view.branches) {
    rows.branches.push([path, parent, name]);
    for (const key of theories) rows.branch_members.push([path, key]);
  }
  for (const [page, groups] of Object.entries(map.view.pages)) {
    for (const group of groups) for (const item of group.items) {
      rows.items.push([page, item.id, group.name, item.label, item.detail, item.search]);
      for (const theory of item.theories) rows.members.push([page, item.id, theory]);
    }
  }
  for (const field of ['issues', 'unresolved']) {
    for (const item of map[field]) rows.problems.push([field, JSON.stringify(item)]);
  }
  return rows;
}
