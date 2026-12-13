// Build both designs once before timing browser interactions. On a cold cache
// computing Paperclip’s graph alone can take longer than the browser test.
import { mkdir, writeFile } from 'node:fs/promises';
import { cache, EXAMPLES, exampleSnapshot } from '../examples.ts';
import { snapshotPath } from './snapshot-page.ts';

export default async function setup() {
  await mkdir(cache, { recursive: true });
  for (const example of EXAMPLES) {
    await writeFile(snapshotPath(example), JSON.stringify(await exampleSnapshot(example)));
  }
}
