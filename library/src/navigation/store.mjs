import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { inside } from '../project.mjs';
import { sha256 } from '../record/json.mjs';
import { application, format, schema, tables } from './schema.mjs';

export const file = 'forma/.index/forma.sqlite';
const stat = (path) => lstatSync(path, { throwIfNoEntry: false });

function ordinary(path) {
  const info = stat(path);
  if (info && (!info.isFile() || info.nlink !== 1)) throw new Error('Unsafe index path.');
  return info;
}

export function location(project) {
  if (project.area || process.env.FORMA_INDEX === 'off') return null;
  if (!stat(inside(project.root, 'forma/view.json'))?.isFile()) return null;
  const dir = inside(project.root, 'forma/.index');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  // Ignore the directory's whole contents, even for a hand-written view
  // or an interrupted first build. Never edit an author's ignore file.
  const ignore = join(dir, '.gitignore');
  if (!ordinary(ignore)) {
    try { writeFileSync(ignore, '*\n', { flag: 'wx' }); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
  }
  if (ordinary(ignore).size > 10 || readFileSync(ignore, 'utf8').trim() !== '*') return null;
  const path = join(dir, 'forma.sqlite');
  for (const suffix of ['', '-journal', '-wal', '-shm']) ordinary(path + suffix);
  return path;
}

function pragma(db, key) {
  return db.prepare('PRAGMA ' + key).get()[key];
}

// Only a Forma cache has the reading marker and a position on every
// derived row. Refuse the entire file before dropping a single table.
function discardIndex(db) {
  const objects = db.prepare("SELECT name, type FROM sqlite_schema WHERE type != 'index'").all();
  const columns = db.prepare('SELECT name, type, "notnull" AS required FROM pragma_table_info(?) ORDER BY cid');
  const recognised = objects.some((o) => o.name === 'reading') && objects.every(({ name, type }) => {
    if (type !== 'table' || !/^[a-z][a-z0-9_]*$/.test(name)) return false;
    const fields = columns.all(name);
    if (name === 'reading') return fields.map((f) => f.name).join() === 'id,inputs,checksum';
    return fields[0]?.name === 'position' && fields.every((f, i) =>
      f.required && f.type === (i === 0 ? 'INTEGER' : 'TEXT'));
  });
  if (!recognised) throw new Error('Unrecognised index tables.');
  for (const { name } of objects) db.exec('DROP TABLE ' + name);
}

function initialise(db) {
  db.exec('BEGIN IMMEDIATE');
  // Another process may have populated the index while we waited.
  const owner = pragma(db, 'application_id');
  const version = pragma(db, 'user_version');
  if (version !== format) {
    if (owner === application && version > 0 && version < format) discardIndex(db);
    else if (owner || version || db.prepare('SELECT 1 FROM sqlite_schema').get()) throw new Error('Unrecognised database.');
    db.exec(schema);
  }
  db.exec('COMMIT');
}

function open(path) {
  const db = new DatabaseSync(path ?? ':memory:', { timeout: 1200 });
  try {
    db.exec('PRAGMA trusted_schema = OFF; PRAGMA secure_delete = ON');
    if (pragma(db, 'user_version') !== format) initialise(db);
    if (pragma(db, 'application_id') !== application ||
      db.prepare("SELECT 1 FROM sqlite_schema WHERE type IN ('trigger','view')").get()) {
      throw new Error('Unrecognised Forma index.');
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

// Check the row contents too. An interrupted restore or a stray SQL
// edit must not turn an empty result into a statement about the project.
function checksum(db) {
  const digests = [];
  for (const table of Object.keys(tables)) {
    const statement = db.prepare('SELECT * FROM ' + table + ' ORDER BY position');
    statement.setReturnArrays(true);
    digests.push(sha256(JSON.stringify(statement.all())));
  }
  return sha256(digests.join(''));
}

function replace(db, inputs, rows) {
  db.exec('BEGIN IMMEDIATE');
  db.exec('DELETE FROM reading');
  for (const [table, entries] of Object.entries(rows)) {
    db.exec('DELETE FROM ' + table);
    if (!entries.length) continue;
    const values = Array(entries[0].length + 1).fill('?').join(',');
    const put = db.prepare('INSERT INTO ' + table + ' VALUES (' + values + ')');
    entries.forEach((row, i) => put.run(i, ...row));
  }
  db.prepare('INSERT INTO reading VALUES (1, ?, ?)').run(inputs, checksum(db));
}

export function transact(path, inputs, build, read, rebuild) {
  const db = open(path);
  try {
    db.exec('BEGIN');
    const prior = path && !rebuild && inputs && db.prepare('SELECT * FROM reading WHERE id=1').get();
    const hit = prior && prior.inputs === inputs && prior.checksum === checksum(db);
    if (!hit) {
      db.exec('ROLLBACK');
      // No writer lock while reading a potentially long history.
      const rows = build();
      replace(db, inputs, rows);
    }
    const answer = read(db, { file: path ? file : null, format, state: !path ? 'memory' : hit ? 'reused' : 'refreshed' });
    db.exec('COMMIT');
    return answer;
  } finally {
    db.close();
  }
}
