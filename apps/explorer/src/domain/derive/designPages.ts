// A subject can cite a page before any native operation exists. Follow only that page's explicit links.
import type { Sheet } from '../reading.ts';
import type { Context } from './context.ts';
import { passageLink } from './document.ts';

export function designPages({ graph, g, order }: Context): Sheet['designPages'] {
  const paths = new Set<string>();
  for (const exam of graph.formal.examinations) {
    for (const edition of [exam, ...exam.history]) {
      for (const { design } of edition.subjects) {
        // The brief already has a reading, which omits front matter and supplied sources.
        if (design?.startsWith('design/') && !design.startsWith('design/brief/')) paths.add(design);
      }
    }
  }
  return [...paths].flatMap((path) => {
    const file = g.find('file', path);
    if (!file) return [];
    const entries = g.into(file.id, 'reads').flatMap((n) => {
      if ((n.kind !== 'entry' && n.kind !== 'boundary') || n.data.page !== path) return [];
      const first = order.firstMet.get(n.id);
      return [{ id: n.id, name: n.name, first: first ? passageLink(first) : null }];
    });
    return [{ path, text: file.data.text, entries }];
  });
}
