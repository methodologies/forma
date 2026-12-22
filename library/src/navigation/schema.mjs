// Navigation belongs to one project root. Addresses are relative to it.
// There is no table for native reports, source text, runs or recordings.
export const format = 8;
export const application = 0x464f524d; // FORM

// Insertion order preserves the order of the reading. Use explicit ordinals
// so vacuuming the database cannot change the order of a list.
const structure = {
  participants: 'id, kind, name, parent, source, PRIMARY KEY (id)',
  interactions: 'id, sender, recipient, title, source, PRIMARY KEY (id)',
  context_files: 'owner, path, available, PRIMARY KEY (owner, path)',
  context_records: 'owner, root, record, title, path, PRIMARY KEY (owner, root, record)',
  about: 'owner, theory, kind, local, PRIMARY KEY (owner, theory, kind, local)',
  system_members: 'owner, theory, PRIMARY KEY (owner, theory)',
  predictions: 'theory, experiment, represents, program, PRIMARY KEY (theory, experiment)',
  transitions: 'theory, before_state, action, after_state, condition',
};

const byEndpoint = [
  'CREATE INDEX by_sender ON interactions(sender);',
  'CREATE INDEX by_recipient ON interactions(recipient);',
  'CREATE INDEX by_parent ON participants(parent);',
  'CREATE INDEX by_component ON system_members(theory, owner);',
];

// The index stores addresses and edges. Open the account itself for the
// words, the reviewed Intent context and the meaning of an individual term.
// An address in assumed or property is a full COMPONENT/ID.
const accounts = {
  accounts: 'component, folder, PRIMARY KEY (component)',
  behaviours: 'component, id, title, source, PRIMARY KEY (component, id)',
  properties: 'component, id, title, origin, source, PRIMARY KEY (component, id)',
  assumptions: 'component, id, title, fails_when, source, PRIMARY KEY (component, id)',
  property_behaviours: 'component, property, behaviour, PRIMARY KEY (component, property, behaviour)',
  property_assumes: 'component, property, assumed, PRIMARY KEY (component, property, assumed)',
  assumption_support: 'component, assumption, property, PRIMARY KEY (component, assumption, property)',
  entry_parts: 'component, kind, entry, part, PRIMARY KEY (component, kind, entry, part)',
  behaviour_steps: 'component, behaviour, before_state, action, after_state',
  account_terms: 'component, kind, entry, subject, PRIMARY KEY (component, kind, entry, subject)',
  account_records: 'component, owner, relationship, root, record, check_id, state',
  account_files: 'path, component, kind, entry, title, PRIMARY KEY (path, component, kind, entry)',
  treatments: 'component, kind, entry, role, theory, experiment, PRIMARY KEY (component, kind, entry, role, theory, experiment)',
  judgements: 'component, entry, theory, finding, relationship, state, PRIMARY KEY (component, entry, theory, finding)',
};
const byAccount = [
  'CREATE INDEX by_treatment ON treatments(theory, experiment);',
  'CREATE INDEX by_commitment ON account_records(root, record, check_id);',
  'CREATE INDEX by_behaviour ON property_behaviours(component, behaviour);',
  'CREATE INDEX by_assumed ON property_assumes(assumed);',
  'CREATE INDEX by_part ON entry_parts(part);',
];

export const tables = {
  ...structure,
  ...accounts,
  theories: 'theory, area, title, topic, PRIMARY KEY (theory)',
  models: 'theory, model, role, path, meaning, PRIMARY KEY (theory, model)',
  model_imports: 'theory, model, origin, imported, PRIMARY KEY (theory, model, origin, imported)',
  experiments: 'theory, experiment, operation, model, target, path, state, outcome, run, PRIMARY KEY (theory, experiment)',
  refinements: 'theory, experiment, origin, model, spec, via, PRIMARY KEY (theory, experiment)',
  findings: 'theory, finding, conclusion, reopen, state, PRIMARY KEY (theory, finding)',
  citations: 'theory, finding, origin, cited, PRIMARY KEY (theory, finding, origin, cited)',
  check_links: 'theory, link, root, check_id, state, PRIMARY KEY (theory, link)',
  evidence: 'theory, kind, owner, experiment, PRIMARY KEY (theory, kind, owner, experiment)',
  meanings: 'subject, origin, meaning, attributes, PRIMARY KEY (subject, origin)',
  subject_uses: 'subject, origin, theory, experiment, PRIMARY KEY (subject, origin, theory, experiment)',
  files: 'path, PRIMARY KEY (path)',
  experiment_files: 'path, theory, experiment, role, effect, PRIMARY KEY (path, theory, experiment, role)',
  finding_files: 'path, theory, finding, via, experiments, PRIMARY KEY (path, theory, finding)',
  check_files: 'path, theory, link, role, PRIMARY KEY (path, theory, link, role)',
  declarations: 'path, source, owner, field, PRIMARY KEY (path, source, owner, field)',
  branches: 'path, parent, name, PRIMARY KEY (path)',
  branch_members: 'path, theory, PRIMARY KEY (path, theory)',
  items: 'page, item, section, label, detail, terms, PRIMARY KEY (page, item)',
  members: 'page, item, theory, PRIMARY KEY (page, item, theory)',
  problems: 'kind, details',
};

function createTable([name, definition]) {
  const [parts, key] = definition.split(', PRIMARY KEY ');
  const columns = parts.split(', ').map((name) => name + ' TEXT NOT NULL');
  if (key) columns.push('PRIMARY KEY ' + key);
  return 'CREATE TABLE ' + name + ' (position INTEGER NOT NULL UNIQUE, ' + columns.join(', ') + ') STRICT;';
}

export const schema = [
  'CREATE TABLE reading (id INTEGER PRIMARY KEY CHECK (id = 1), inputs TEXT, checksum TEXT NOT NULL) STRICT;',
  ...Object.entries(tables).map(createTable),
  ...byEndpoint,
  ...byAccount,
  'CREATE INDEX by_check ON check_links(root, check_id);',
  'CREATE INDEX by_theory ON members(theory, page, item);',
  'CREATE INDEX by_section ON items(page, section, position);',
  'CREATE INDEX by_experiment ON evidence(theory, experiment);',
  'CREATE INDEX by_origin ON citations(origin, cited);',
  'CREATE INDEX by_import ON model_imports(origin, imported);',
  'CREATE INDEX used_files ON experiment_files(theory, experiment, path);',
  'PRAGMA application_id = ' + application + ';',
  'PRAGMA user_version = ' + format + ';',
].join('\n');
