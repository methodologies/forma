// In a packet or tool report two spellings of the same field can hide an operation.
// JSON.parse resolves escapes and keeps only the last spelling. Count its surviving
// fields against the key separators outside strings in the already parsed input.
export function uniqueJSON(source, number) {
  let fields = 0;
  const parsed = JSON.parse(source, (_, value, context) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) fields += Object.keys(value).length;
    return number && typeof value === 'number' ? number(value, context.source) : value;
  });
  for (const [token] of source.matchAll(/"(?:[^"\\]|\\.)*"|:/g)) if (token === ':') fields--;
  if (fields !== 0) throw new SyntaxError('Duplicate JSON field. Give each field only once.');
  return parsed;
}

// The saved form uses a tag so JSON readers preserve the digits. The printed
// state and the arguments of a step use the model's integer notation.
export function modelText(value) {
  return JSON.stringify(value, (_, v) => {
    if (v && typeof v === 'object' && Object.keys(v).length === 1 && typeof v['#bigint'] === 'string' &&
        /^-?[1-9]\d*$/.test(v['#bigint'])) return JSON.rawJSON(v['#bigint']);
    return v;
  });
}
