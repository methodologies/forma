// The CLI can ask for a single subject or a few paths. The Explorer
// gets the same relationships in one pass for the whole project.
import { connectParticipants } from '../accounts/meaning.mjs';
import { componentAccounts } from './accounts.mjs';

export function queries(db, project) {
  const read = (sql, ...args) => db.prepare(sql).all(...args);
  function problems(kind) {
    return read('SELECT details FROM problems WHERE kind = ? ORDER BY position', kind).map((r) => JSON.parse(r.details));
  }
  function sections(name) {
    return read('SELECT DISTINCT section FROM items WHERE page=?', name).map((v) => v.section);
  }
  function branches() {
    const rows = [];
    for (const item of read(`SELECT b.path, b.parent, b.name, m.theory
      FROM branches b LEFT JOIN branch_members m ON m.path=b.path
      ORDER BY b.position, m.position`)) {
      const { path, parent, name, theory } = item;
      if (rows.at(-1)?.path !== path) rows.push({ path, parent, name, theories: [] });
      if (theory !== null) rows.at(-1).theories.push(theory);
    }
    return rows;
  }
  function page(name, theory, under) {
    const result = read(`SELECT i.item, i.section, i.label, i.detail, i.terms, m.theory
      FROM items i LEFT JOIN members m ON m.page=i.page AND m.item=i.item
      WHERE i.page=? AND (? IS NULL OR EXISTS (
        SELECT 1 FROM members s WHERE s.theory=? AND s.page=i.page AND s.item=i.item
      )) AND (? IS NULL OR EXISTS (
        SELECT 1 FROM members s JOIN branch_members b ON b.theory=s.theory
        WHERE s.page=i.page AND s.item=i.item AND b.path=?
      )) ORDER BY i.position, m.position`, name, theory ?? null, theory ?? null, under ?? null, under ?? null);
    const groups = [];
    for (const r of result) {
      if (groups.at(-1)?.name !== r.section) groups.push({ name: r.section, items: [] });
      const { items } = groups.at(-1);
      if (items.at(-1)?.id !== r.item) {
        items.push({ id: r.item, label: r.label, detail: r.detail, search: r.terms, theories: [] });
      }
      if (r.theory !== null) items.at(-1).theories.push(r.theory);
    }
    return groups;
  }

  // Two model declarations can describe different aspects of one file.
  function models() {
    return read('SELECT theory, model, role, path, meaning FROM models ORDER BY position');
  }

  function subjects(id) {
    const args = id === undefined ? [] : [id];
    const where = id === undefined ? '' : ' WHERE subject = ?';
    const records = new Map(), meanings = new Map();
    for (const r of read('SELECT * FROM meanings' + where + ' ORDER BY position', ...args)) {
      if (!records.has(r.subject)) records.set(r.subject, { id: r.subject, meanings: [] });
      const item = { ...JSON.parse(r.attributes), theory: r.origin, meaning: r.meaning, experiments: [], consumers: [] };
      records.get(r.subject).meanings.push(item);
      meanings.set(r.origin + '#' + r.subject, item);
    }
    for (const r of read('SELECT * FROM subject_uses' + where + ' ORDER BY position', ...args)) {
      const item = meanings.get(r.origin + '#' + r.subject);
      if (r.theory === r.origin) item.experiments.push(r.experiment);
      else {
        const { consumers } = item;
        if (consumers.at(-1)?.theory !== r.theory) consumers.push({ theory: r.theory, experiments: [] });
        consumers.at(-1).experiments.push(r.experiment);
      }
    }
    return [...records.values()];
  }

  function files(paths) {
    const rows = new Map();
    const select = (table) => paths === undefined ? read('SELECT * FROM ' + table + ' ORDER BY position') :
      read('SELECT * FROM ' + table + ' WHERE path IN (SELECT value FROM json_each(?)) ORDER BY position', JSON.stringify(paths));
    for (const { path } of select('files')) rows.set(path, { path, experiments: [], links: [], findings: [], declarations: [] });
    function add(list, row, id) {
      if (list.at(-1)?.theory !== row.theory || list.at(-1)?.id !== id) {
        list.push({ theory: row.theory, id, roles: [], ...(row.effect && { effect: row.effect }) });
      }
      list.at(-1).roles.push(row.role);
    }
    for (const r of select('account_files')) {
      (rows.get(r.path).accounts ??= []).push({ component: r.component, kind: r.kind, id: r.entry, title: r.title });
    }
    for (const r of select('experiment_files')) add(rows.get(r.path).experiments, r, r.experiment);
    for (const r of select('check_files')) add(rows.get(r.path).links, r, r.link);
    for (const r of select('finding_files')) rows.get(r.path).findings.push({
      theory: r.theory, id: r.finding, via: JSON.parse(r.via), experiments: JSON.parse(r.experiments),
    });
    for (const r of select('declarations')) rows.get(r.path).declarations.push({ file: r.source, id: r.owner, field: r.field });
    return [...rows.values()];
  }

  // Only the summaries needed to explain the selected files' effects.
  function affected(files) {
    const theories = new Map(), owners = new Map();
    for (const f of files) for (const { theory: key } of [...f.experiments, ...f.findings, ...f.links]) {
      theories.set(key, { key, experiments: [], findings: [], links: [] });
    }
    const select = (table) => read('SELECT * FROM ' + table + ' WHERE theory IN (SELECT value FROM json_each(?)) ORDER BY position',
      JSON.stringify([...theories.keys()]));
    for (const r of select('experiments')) theories.get(r.theory).experiments.push({ id: r.experiment, operation: r.operation, state: r.state });
    for (const r of select('findings')) {
      const f = { id: r.finding, conclusion: r.conclusion, reopen: r.reopen, state: r.state, pins: [] };
      theories.get(r.theory).findings.push(f);
      owners.set(r.theory + '#finding#' + f.id, f);
    }
    for (const r of select('check_links')) {
      const l = { id: r.link, check: r.check_id, root: r.root, state: r.state, pins: [] };
      theories.get(r.theory).links.push(l);
      owners.set(r.theory + '#link#' + l.id, l);
    }
    for (const r of select('evidence')) owners.get(r.theory + '#' + r.kind + '#' + r.owner).pins.push({ id: r.experiment });
    return [...theories.values()];
  }

  function system() {
    const byId = new Map();
    function item({ id, source, ...data }) {
      const entry = { id, ...data, source, files: [], intent: [], theories: [] };
      byId.set(id, entry);
      return entry;
    }
    const participants = read('SELECT * FROM participants ORDER BY position').map(({ id, kind, name, parent, source }) =>
      item({ id, kind, name, ...(parent && { within: parent }), source }));
    const interactions = read('SELECT * FROM interactions ORDER BY position').map(({ id, sender, recipient, title, source }) =>
      item({ id, from: sender, to: recipient, title, source }));
    for (const r of read('SELECT * FROM context_files ORDER BY position'))
      byId.get(r.owner).files.push({ path: r.path, available: r.available === 'true' });
    for (const { owner, root, record, title, path } of read('SELECT * FROM context_records ORDER BY position'))
      byId.get(owner).intent.push({ root, record, title, path });
    for (const r of read('SELECT * FROM system_members ORDER BY position')) byId.get(r.owner).theories.push(r.theory);
    const accounts = componentAccounts(project, read);
    return connectParticipants(participants, interactions, accounts);
  }

  // A participant includes its descendants and incident interactions.
  // Follow declarations to the exact models and programs in those scopes.
  function connections(id) {
    const result = new Map();
    for (const r of read(`WITH RECURSIVE scope(id) AS (
        SELECT ? UNION SELECT p.id FROM participants p JOIN scope s ON p.parent=s.id
      ), places(id) AS (
        SELECT id FROM scope UNION SELECT id FROM interactions
          WHERE sender IN scope OR recipient IN scope
      )
      SELECT t.theory, t.title, a.kind, a.local, a.owner, e.operation, e.state, e.model, e.target, e.outcome, e.run,
        p.represents, m.role FROM about a JOIN theories t ON t.theory=a.theory
      LEFT JOIN models m ON a.kind='model' AND a.theory=m.theory AND a.local=m.model
      LEFT JOIN experiments e ON a.kind='program' AND a.theory=e.theory AND a.local=e.experiment
      LEFT JOIN predictions p ON p.theory=e.theory AND p.experiment=e.experiment
      WHERE a.owner IN places ORDER BY t.position, a.position`, id)) {
      if (!result.has(r.theory)) result.set(r.theory, { key: r.theory, title: r.title, via: [] });
      const observation = r.operation && {
        operation: r.operation, state: r.state, model: r.model, target: r.target,
        ...(r.represents && { represents: r.represents }), ...(r.run && { run: r.run, outcome: r.outcome }),
      };
      result.get(r.theory).via.push({ kind: r.kind, id: r.local, about: r.owner, ...(r.role && { role: r.role }), ...observation });
    }
    return [...result.values()];
  }

  function counts() {
    const accountTables = read('SELECT 1 FROM accounts LIMIT 1').length ? ['accounts', 'behaviours', 'properties', 'assumptions'] : [];
    return Object.fromEntries([...accountTables, 'participants', 'interactions', 'theories', 'models', 'experiments', 'findings', 'check_links', 'meanings', 'files'].map((name) =>
      [name, db.prepare('SELECT count(*) n FROM ' + name).get().n]));
  }
  return { system, connections, sections, branches, page, files, models, subjects, affected, counts, issues: problems('issues'), unresolved: problems('unresolved') };
}
