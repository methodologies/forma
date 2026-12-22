// The seal covers the exact UTF-8 representation. A fingerprint compares JSON
// meanings independently of object member order. See spec/evidence.md.
import { createHash } from 'node:crypto';

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const compare = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));
export const sortedBy = (items, key = (item) => item) => [...items].sort((a, b) => compare(key(a), key(b)));
export const jsonText = (value) => JSON.stringify(value, null, 2) + '\n';
export const fingerprint = (value) => sha256(JSON.stringify(value, (_, item) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(sortedBy(Object.keys(item)).map((k) => [k, item[k]]))
    : item));

export function sealed(record) {
  const open = { ...record, digest: '' };
  return { ...open, digest: sha256(jsonText(open)) };
}

export function unseal(text, label) {
  // Exact re-encoding below also rejects duplicate keys and alternative
  // spellings. Editable files and native reports need a separate check.
  let value;
  try { value = JSON.parse(text); }
  catch (error) { throw new Error(`${label} is damaged. ${error.message}. Restore the original file from version control.`); }
  if (typeof value?.digest !== 'string' || jsonText(sealed(value)) !== text) {
    throw new Error(`${label} has changed. Its digest does not hold. Restore the original file from version control.`);
  }
  return value;
}
