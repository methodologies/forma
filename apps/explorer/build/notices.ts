import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

// An offline export carries this script without the rest of the npm package.
function notices(moduleIds: string[]) {
  const folders = new Set<string>();
  for (const path of moduleIds) {
    const at = path.lastIndexOf('/node_modules/');
    if (at < 0) continue;
    const root = path.slice(0, at + '/node_modules/'.length).replace(/^\0/, '');
    const rest = path.slice(at + '/node_modules/'.length);
    folders.add(root + rest.split('/').slice(0, rest.startsWith('@') ? 2 : 1).join('/'));
  }
  const packages = new Map<string, string>();
  for (const folder of folders) {
    const { name, version, license } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
    const file = readdirSync(folder).find((file) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(file));
    if (!file) throw new Error('Missing package licence for ' + name);
    packages.set(name + ' ' + version + ' · ' + license, readFileSync(join(folder, file), 'utf8').trim());
  }
  const texts = new Map<string, string[]>();
  for (const title of [...packages.keys()].sort()) {
    const text = packages.get(title)!;
    texts.set(text, [...texts.get(text) ?? [], title]);
  }
  const banner = [...texts].map(([text, titles]) => titles.join('\n') + '\n\n' + text).join('\n\n');
  return '/*!\n' + banner.replaceAll('*/', '* /') + '\n*/';
}

export const licenceNotices: Plugin = {
  name: 'forma-explorer-notices',
  generateBundle(_, bundle) {
    for (const file of Object.values(bundle)) {
      if (file.type !== 'chunk') continue;
      const banner = notices(Object.keys(file.modules));
      const start = file.code.startsWith('#!') ? file.code.indexOf('\n') + 1 : 0;
      file.code = file.code.slice(0, start) + banner + '\n' + file.code.slice(start);
    }
  },
};
