/*
 * "Mentre carica…": an Italian phrase to pick up while something loads (the AI
 * examiner marking, Scopri reading a photo). Everyday phrases, proverbs and
 * famous lines, each with its meaning and when to use it, or who said it.
 * A long wait shows the next one every few seconds; each wait starts on a
 * phrase not seen yet in this visit.
 *
 * This module does not import app.js (app.js uses it too): the caller passes
 * the app's own speech function, so the voice is the learner's chosen one.
 */
import { useEffect, useState } from 'react';
import PHRASES from '../data/loading-phrases.json';
import { IconSpeaker } from './icons.jsx';

const KIND = { frase: 'Frase utile', proverbio: 'Proverbio', citazione: 'Citazione' };
const NEXT = 'allora_phrase_next';
const EVERY_MS = 8000;

// The same shuffled order for the whole visit, so phrases do not repeat early.
const ORDER = (() => {
  const order = PHRASES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
})();

function takeNext() {
  let at = 0;
  try {
    at = Number(sessionStorage.getItem(NEXT)) || 0;
    sessionStorage.setItem(NEXT, String((at + 1) % ORDER.length));
  } catch {
    /* without storage, start anywhere */
    at = Math.floor(Math.random() * ORDER.length);
  }
  return at % ORDER.length;
}

export default function LoadingPhrase({ say, canSay = false }) {
  const [at, setAt] = useState(takeNext);

  useEffect(() => {
    const timer = setInterval(() => setAt(takeNext()), EVERY_MS);
    return () => clearInterval(timer);
  }, []);

  const phrase = PHRASES[ORDER[at]];
  return (
    <aside className="im-lp" aria-label="Una frase mentre aspetti">
      <div className="im-lp-head">
        <span className="im-lp-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="im-overline">Mentre carica · {KIND[phrase.kind]}</span>
      </div>
      <div className="im-lp-body" key={at}>
        <p className="im-lp-it" lang="it">
          {phrase.it}
        </p>
        <p className="im-lp-en">{phrase.en}</p>
        {phrase.who && <p className="im-lp-who">— {phrase.who}</p>}
        <p className="im-lp-note">{phrase.note}</p>
      </div>
      {say && canSay && (
        <button type="button" className="im-lp-say" onClick={() => say(phrase.it)} aria-label={`Ascolta: ${phrase.it}`}>
          <IconSpeaker size={20} />
        </button>
      )}
    </aside>
  );
}
