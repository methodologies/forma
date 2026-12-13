// A link within the page moves there and leaves the page's address as it is (presentation.md §explorer,
// Use): the address's hash is the router's, and a live page's launch came through it.
import { useEffect } from 'react';
import { scrollBehavior } from '../ui/motion.ts';

/** A pending diagram can move every later section when its layout arrives. Scroll after it settles. */
export function reveal(target: HTMLElement, force = true, behavior = scrollBehavior()) {
  target.focus({ preventScroll: true });
  const scroll = () => {
    const top = target.getBoundingClientRect().top;
    if (force || top < 0 || top > window.innerHeight / 2) target.scrollIntoView({ block: 'start', behavior });
  };
  const drawing = document.querySelector('[data-diagram][aria-busy="true"]');
  if (!drawing || !(drawing.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) {
    scroll();
    return;
  }
  const done = () => {
    observer.disconnect();
    target.removeEventListener('blur', done);
  };
  const observer = new MutationObserver(() => {
    if (drawing.getAttribute('aria-busy') === 'true') return;
    done();
    if (document.activeElement === target) scroll();
  });
  target.addEventListener('blur', done);
  observer.observe(drawing, { attributes: true, attributeFilter: ['aria-busy'] });
}

export function useInPageLinks() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]:not([href^="#/"])') : null;
      if (!link || event.defaultPrevented) return;
      event.preventDefault();
      const id = link.getAttribute('href')?.slice(1) ?? '';
      const target = document.getElementById(id);
      if (target) reveal(target);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
}
