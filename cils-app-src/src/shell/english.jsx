/*
 * The EN button, top right on every screen: while it is on, the main Italian
 * text of a screen (an exercise's questions, a title) shows its English
 * underneath. Press and hold (shell/translate.js) still works on any text.
 *
 * The choice is kept on the device. English we already have (a paper's
 * "Listening") is shown as is; anything else is translated once by the
 * gatekeeper and kept, so a second visit is instant and free.
 */
import { useEffect, useState } from 'react';
import { translateText } from './translate.js';

const KEY = 'allora_en';
const EVENT = 'allora-en-change';

function read() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function useEnglish() {
  const [on, setOn] = useState(read);
  useEffect(() => {
    const sync = () => setOn(read());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  const set = (value) => {
    try {
      localStorage.setItem(KEY, value ? '1' : '0');
    } catch {
      /* no storage: the choice lasts until the app closes */
    }
    setOn(value);
    window.dispatchEvent(new Event(EVENT));
  };
  return [on, set];
}

export function EnToggle({ className = '' }) {
  const [on, setOn] = useEnglish();
  return (
    <button
      type="button"
      className={`im-en${on ? ' on' : ''}${className ? ` ${className}` : ''}`}
      aria-pressed={on}
      aria-label={on ? 'Nascondi l’inglese' : 'Mostra l’inglese'}
      onClick={() => setOn(!on)}
    >
      EN
    </button>
  );
}

// The English of one line of Italian, while EN is on. `en` when we already have it.
export function En({ it, en, className = '' }) {
  const [on] = useEnglish();
  const [text, setText] = useState(en || null);
  useEffect(() => {
    if (!on || en) {
      setText(en || null);
      return undefined;
    }
    let live = true;
    translateText(it).then((english) => live && setText(english));
    return () => {
      live = false;
    };
  }, [on, it, en]);
  if (!on || !text) return null;
  return (
    <small className={`im-en-line${className ? ` ${className}` : ''}`} lang="en">
      {text}
    </small>
  );
}
