import { useCallback, useLayoutEffect, useState } from 'react';
import { lists, type Kind } from '../domain/accounts.ts';
import { address, readAddress, type Route } from '../domain/address.ts';

export { address, readAddress, type Route, type View } from '../domain/address.ts';
export type Go = (next: Route, mode?: 'visit' | 'adjust' | 'reveal' | 'dismiss') => void;

export function position(value: string | undefined, start = 0) {
  return value === undefined ? start : /^[1-9]\d*$/.test(value) ? Number(value) - 1 : -1;
}

interface Place {
  top?: number;
  focus?: number;
  trigger?: string;
  panels?: string[];
  offsets?: [number, number][];
}

function savePlace(): Place {
  const focus = [...document.querySelectorAll('a,button,input,textarea,[tabindex]')].indexOf(document.activeElement!);
  const panels = [...document.querySelectorAll<HTMLElement>('[data-fold][data-expanded]')].map((el) => el.dataset.fold!);
  const offsets = [...document.querySelectorAll('main pre, main [data-scroll]')].map((el): [number, number] => [el.scrollLeft, el.scrollTop]);
  return { top: window.scrollY, focus, panels, offsets };
}

const read = () => readAddress(location.hash);
const current = (): Place => history.state?.place ?? {};

// Only visits create another page. A slider, playback or a new alignment
// changes this address. Back should return to the page we came here from.
export function useRoute() {
  const [page, setPage] = useState(() => ({ route: read(), place: current(), visit: 0 }));
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual';
    const change = () => setPage((prev) => {
      const route = read();
      // A fresh visit can open System. An explicit project link always
      // opens Theories, even when both otherwise have empty addresses.
      if (route.view === prev.route.view && address(route) === address(prev.route)) return prev;
      return { route, place: current(), visit: prev.visit + 1 };
    });
    window.addEventListener('popstate', change);
    window.addEventListener('hashchange', change);
    return () => {
      window.removeEventListener('popstate', change);
      window.removeEventListener('hashchange', change);
    };
  }, []);
  const go: Go = useCallback((route: Route, mode = 'visit') => {
    const target = address(route);
    if (target === location.hash) return;
    const replace = mode === 'adjust';
    const previous = read();
    const place: Place = mode === 'dismiss' ? { trigger: previous.inset + '#' + previous.experiment } : {};
    if (replace) history.replaceState(history.state, '', target);
    else if (mode === 'dismiss') history.replaceState({ place }, '', target);
    else if (mode === 'reveal' && previous.inset && previous.theory === route.theory) {
      // Switch the open evidence in place. Back returns to the passage
      // where this reading began, including its scroll and focus.
      history.replaceState({ ...history.state, place }, '', target);
    } else {
      history.replaceState({ ...history.state, place: savePlace() }, '');
      history.pushState({ place, origin: address(previous), inset: mode === 'reveal' }, '', target);
    }
    setPage((prev) => replace ? { ...prev, route } : { route, place, visit: prev.visit + 1 });
  }, []);
  const navigate = useCallback((href: string) => go(readAddress(href)), [go]);
  const remember = useCallback(() => {
    // Refresh replaces the detail component. Restore its disclosures
    // and position, without focusing the now absent refresh button.
    const place = { ...savePlace(), focus: undefined };
    history.replaceState({ ...history.state, place }, '');
    setPage((prev) => ({ ...prev, place }));
  }, []);
  return { ...page, go, navigate, remember };
}

export function usePlace(visit: number, ready: boolean, place: Place) {
  useLayoutEffect(() => {
    if (!ready) return;
    let open = true;
    function settle() {
      if (!open) return;
      if (place.top !== undefined) {
        const controls = document.querySelectorAll<HTMLElement>('a,button,input,textarea,[tabindex]');
        if (place.focus !== undefined) controls[place.focus]?.focus({ preventScroll: true });
        document.querySelectorAll('main pre, main [data-scroll]').forEach((el, i) => {
          const xy = place.offsets?.[i];
          if (xy) el.scrollTo(...xy);
        });
        window.scrollTo(0, place.top);
      } else {
        const trigger = place.trigger && [...document.querySelectorAll<HTMLElement>('[data-citation]')]
          .find((el) => el.dataset.citation === place.trigger);
        const to = trigger || document.querySelector<HTMLElement>('[data-destination]');
        // A fresh project opens at the first control in document order.
        // On navigation, move to the reading or to the cited passage.
        if (!to && !visit && !location.hash) return;
        (to ?? document.querySelector('main'))?.focus({ preventScroll: true });
        if (to) to.scrollIntoView({ block: to.dataset.destination === 'start' ? 'start' : 'nearest' });
        else window.scrollTo(0, 0);
      }
    }
    // Make the next gesture safe immediately. A delayed focus move can
    // steal an Enter key between the press and the release.
    settle();
    const target = document.activeElement;
    const y = window.scrollY;
    if (document.fonts.status !== 'loaded') void document.fonts.ready.then(() => {
      if (target === document.activeElement && y === window.scrollY) settle();
    });
    return () => { open = false; };
  }, [visit, ready, place]);
}

export function wasOpen(id: string) {
  return current().panels?.includes(id) ?? false;
}

export const experimentAt = (theory: string, experiment: string, run?: string): Route =>
  ({ theory, view: 'experiments', experiment, run });
export const systemAt = (part?: string): Route => ({ view: 'system', part });
export function topicAt(kind: Kind, ref: string): Route {
  const [part, id] = ref.split('/');
  return { ...systemAt(part), group: lists[kind], [kind]: id };
}
export const modelAt = (ref: string): Route => {
  const index = ref.lastIndexOf('#');
  return { theory: ref.slice(0, index), view: 'models', model: ref.slice(index + 1) };
};
