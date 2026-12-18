import * as Redacted from 'effect/Redacted';
import * as Atom from 'effect/reactivity/Atom';
import { readingAtoms } from './atoms.ts';
import { browserSource } from './live.ts';
import { offlineSource } from './source.ts';

function takeLaunch(host: Window, key: string) {
  const fragment = new URLSearchParams(host.location.hash.slice(1));
  const launch = fragment.get('token');
  if (!launch) return;
  fragment.delete('token');
  host.history.replaceState(null, '', host.location.pathname + (fragment.size ? '#' + fragment.toString() : ''));
  try { host.sessionStorage.setItem(key, launch); } catch { /* Storage can be disabled. */ }
  return Redacted.make(launch);
}

function stored(host: Window, key: string) {
  try {
    const token = host.sessionStorage.getItem(key);
    return token ? Redacted.make(token) : undefined;
  } catch { return undefined; }
}

export function snapshotSession(document: Document) {
  const json = document.getElementById('forma-snapshot')?.textContent ?? '';
  return Atom.make(readingAtoms(offlineSource(json), true));
}

export function liveSession(host: Window) {
  const origin = host.location.origin;
  const key = 'forma-' + origin;
  const initial = takeLaunch(host, key) ?? stored(host, key);
  return Atom.readable((get) => {
    // Pasting another launch URL into the same tab may change only the
    // fragment, even after the first request failed to open a sheet.
    const reopen = () => {
      const token = takeLaunch(host, key);
      if (token) get.setSelf(readingAtoms(browserSource(origin, token), false));
    };
    host.addEventListener('hashchange', reopen);
    get.addFinalizer(() => host.removeEventListener('hashchange', reopen));
    return readingAtoms(browserSource(origin, initial), false);
  });
}
