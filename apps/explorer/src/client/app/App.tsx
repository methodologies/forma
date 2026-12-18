import { Component, type ReactNode } from 'react';
import { Button } from 'react-aria-components';
import { useAtomValue } from '@effect/atom-react';
import type * as Atom from 'effect/reactivity/Atom';
import { Mark } from '../primitives.tsx';
import type { Reader } from '../reading/atoms.ts';
import { useSheet } from '../reading/hooks.ts';
import { Workspace } from './Workspace.tsx';

export function App({ session }: { session: Atom.Atom<Reader> }) {
  const reader = useAtomValue(session);
  const current = useSheet(reader);
  if (current.sheet) return <Workspace reader={reader} {...current} sheet={current.sheet} />;
  return <div className="boot">
    <Mark />
    {current.error ? <>
      <p role="alert">{current.error}</p>
      {!reader.offline && <Button className="tool" onPress={current.refresh}>Try again</Button>}
    </> : <p role="status">Reading theories…</p>}
  </div>;
}

// Boundary for rendering defects, separate from expected reading failures.
export class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    if (!this.state.failed) return this.props.children;
    return <div className="boot"><Mark /><p role="alert">This passage could not be displayed.</p>
      <Button className="tool" onPress={() => { location.hash = ''; location.reload(); }}>Open the project again</Button>
    </div>;
  }
}
