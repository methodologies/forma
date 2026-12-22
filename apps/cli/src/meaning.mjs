import { assumed } from '../../../library/src/accounts/assumed.mjs';
import { theoryLabel } from '../../../library/src/browse.mjs';
import { inForm } from '../../../library/src/definition.mjs';
import { otherForm, unassumed } from '../../../library/src/wording.mjs';
import { indent, takenLines } from './summary.mjs';

const name = (s, owner) => (s.theory && s.theory !== owner ? theoryLabel(s.theory) + ' · ' : '') + s.id;

// The words that applied to an answer, or to today's files where there is
// none. What has changed since stands above them with both versions. A line
// can be copied without that, so it is marked where today's words are others.
export function interpretation(theory, current, saved, input, shown = []) {
  const q = saved ?? current;
  if (!q) return [];
  const owner = input?.models[0].theory ?? theory;
  const line = (label, text, same) => label + (saved && !same ? ' as run' : '') + ' · ' + indent(text);
  const today = takenLines(current ?? {}, theory);
  const taken = !input ? today : assumed(input).flatMap((a) => {
    const [text] = takenLines({ assumptions: [a] }, owner);
    return today.includes(text) ? [text] : takenLines({ assumptions: [a] }, owner, ' as run');
  });
  // A property already stands over the lines that state it.
  const above = new Set(shown.map((s) => name(s, owner)));
  const meanings = new Map((input?.subjects ?? current?.subjects ?? []).filter((s) => !s.id.startsWith('assumption:'))
    .map((s) => [name(s, owner), s.meaning]).filter(([id]) => !above.has(id)));
  const now = new Map((current?.subjects ?? []).map((s) => [name(s, theory), s.meaning]));
  return ['', line('Scope', q.scope, current?.scope === q.scope),
    ...(taken.length ? taken : [line('Assumes', input && !inForm(input) ? otherForm : unassumed, !today.length)]), ...q.limits.map((s) => line('Limit', s, current?.limits.includes(s))),
    ...(meanings.size ? ['', 'Meanings', ...Array.from(meanings, ([id, meaning]) => '  ' + line(id, meaning, now.get(id) === meaning))] : [])];
}
