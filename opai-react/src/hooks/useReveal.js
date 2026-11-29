import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion.js';

/*
 * One shared IntersectionObserver for every revealed element on the page.
 * Each element registers a callback; once it fires the element is released.
 */
let observer = null;
const callbacks = new WeakMap();

function getObserver() {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const done = callbacks.get(entry.target);
          callbacks.delete(entry.target);
          observer.unobserve(entry.target);
          if (done) done();
        });
      },
      { threshold: 0.12 }
    );
  }
  return observer;
}

/** Returns [ref, shown]. `shown` flips to true the first time the element scrolls into view. */
export default function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
      setShown(true);
      return undefined;
    }

    const io = getObserver();
    callbacks.set(el, () => setShown(true));
    io.observe(el);
    return () => {
      io.unobserve(el);
      callbacks.delete(el);
    };
  }, []);

  return [ref, shown];
}
