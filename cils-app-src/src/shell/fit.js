/*
 * Nothing on an exercise screen may be cut off and nothing may scroll, on any
 * phone and with EN on. When the content does not fit, the screen gives way
 * one step at a time (fit-1, fit-2 …, defined in the screen's styles) until it
 * does: useFit returns how many steps it took. `over` says how much is left
 * over: a card's own height (cardOver), or the exercise screen's (screenOver).
 * Steps start again from nothing whenever one of `deps` changes.
 */
import { useEffect, useLayoutEffect, useState } from 'react';

export function useFit(ref, over, steps, deps) {
  const [fit, setFit] = useState(0);
  const [fonts, setFonts] = useState(0);
  useLayoutEffect(() => setFit(0), deps);
  // A font that arrives late changes the sizes: look again once they are in.
  useEffect(() => {
    let live = true;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => live && setFonts((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);
  useLayoutEffect(() => {
    if (ref.current && fit < steps && over(ref.current) > 1) setFit(fit + 1);
  }, [fit, fonts, ...deps]);
  return fit;
}

export const cardOver = (el) => el.scrollHeight - el.clientHeight;

export const screenOver = (el) => {
  const scroller = el.closest('.im-task-scroll');
  return scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
};

// " fit-1 fit-2 …" for a className.
export const fitClasses = (fit, prefix = 'fit') => [...Array(fit).keys()].map((i) => ` ${prefix}-${i + 1}`).join('');
