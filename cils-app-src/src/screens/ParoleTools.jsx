/*
 * Parole's tools in the plain top bar, each fitting one screen:
 *
 *   VisivoHome   the rooms as photo tiles in three views (Casa, Città, Cibo);
 *                a room still opens on its own screen (#visivo-<id>)
 *   VisivoRoom   that screen: the top bar over the room from app.js
 *   Dizionario   one box: the study words match as you type, in Italian or
 *                English; a word the app doesn't know is looked up online
 *   Scopri       one big photo button; the explorer itself is unchanged
 */
import { useEffect, useMemo, useState } from 'react';
import { PhotoExplorer, VisualDictionary, isSpeechSupported, speakLine, stopSpeech } from '../app.js';
import decks from '../data/flashcard-decks.json';
import scenes from '../data/visual-dictionary-scenes.json';
import { useEnglish } from '../shell/english.jsx';
import { IconClose, IconSearch, IconSpeaker } from '../shell/icons.jsx';
import ToolTop, { Segments } from '../shell/ToolTop.jsx';

/* ---------- Visivo ---------- */

const ROOM_VIEWS = [
  { id: 'casa', label: 'Casa', ids: ['soggiorno', 'camera', 'cucina', 'bagno', 'persona'] },
  { id: 'citta', label: 'Città', ids: ['strada', 'stazione', 'ufficio', 'classe', 'biblioteca', 'parco', 'medico'] },
  { id: 'cibo', label: 'Cibo', ids: ['supermercato', 'bar', 'salumeria', 'pizza', 'pasta', 'sugo', 'dolci'] },
];
const SCENES = Array.isArray(scenes) ? scenes : scenes.scenes || [];
const sceneOf = (id) => SCENES.find((s) => s.id === id);
// "La Camera da Letto" → "La camera da letto"
const sentence = (t) => (t ? t.charAt(0) + t.slice(1).toLowerCase() : t);
let lastRoomView = 'casa';

export function VisivoHome({ onOpen, onBack }) {
  const [view, setView] = useState(lastRoomView);
  const current = ROOM_VIEWS.find((v) => v.id === view) || ROOM_VIEWS[0];
  const pick = (id) => {
    lastRoomView = id;
    setView(id);
  };
  return (
    <div className="im-page pt">
      <ToolTop title="Visivo" onBack={onBack} />
      <Segments items={ROOM_VIEWS} value={view} onChange={pick} label="Visivo" />
      <div className="pt-tiles" key={view}>
        {current.ids.map(sceneOf).filter(Boolean).map((s) => (
          <button key={s.id} type="button" className="im-tile" onClick={() => onOpen(s.id)}>
            <img src={s.img} alt="" />
            <span className="im-scrim" aria-hidden="true" />
            <span className="im-tile-text">
              <b>{sentence(s.title)}</b>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// One room: the same top bar; the room's photo, its words, and Esplora / Quiz from app.js.
// Its English shows only while EN is on: the photo already says what each word is.
export function VisivoRoom({ sceneId, onScene, onBack }) {
  const [en] = useEnglish();
  const scene = sceneOf(sceneId);
  return (
    <div className={`im-page pt pt-room${en ? ' en-on' : ''}`}>
      <ToolTop title={scene ? sentence(scene.title) : 'Visivo'} onBack={onBack} />
      <VisualDictionary sceneId={sceneId} onScene={onScene} />
    </div>
  );
}

/* ---------- Dizionario ---------- */

const ARTICLE = /^(l'|lo |la |il |i |gli |le |un |una |uno |un')/i;
const fold = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

// Every flashcard word once, with its English: the dictionary that works offline.
const WORDS = (() => {
  const seen = new Set();
  const out = [];
  for (const deck of decks) {
    if (deck.id.startsWith('prova-') || deck.id === 'frasi-utili') continue; // tasks and whole sentences, not words
    for (const c of deck.cards) {
      if (!c.it || !c.en || seen.has(c.it) || c.it.length > 40) continue;
      seen.add(c.it);
      out.push({ it: c.it, en: c.en, ex: c.ex, keyIt: fold(c.it.replace(ARTICLE, '')), keyEn: fold(c.en.replace(/^(to |the |a |an )/i, '')) });
    }
  }
  return out;
})();

// The word itself first, then words that start with what was typed, then words that contain it.
function search(q) {
  if (q.length < 2) return [];
  const exact = [];
  const starts = [];
  const contains = [];
  for (const w of WORDS) {
    if (w.keyIt === q || w.keyEn === q) exact.push(w);
    else if (w.keyIt.startsWith(q) || w.keyEn.startsWith(q)) starts.push(w);
    else if (w.keyIt.includes(q) || w.keyEn.includes(q)) contains.push(w);
  }
  return [...exact, ...starts, ...contains].slice(0, 7);
}
const isExact = (w, q) => w && (w.keyIt === q || w.keyEn === q);

// Italian or English? Accents, Italian endings and short Italian words say Italian.
function looksItalian(text) {
  const t = text.trim().toLowerCase();
  if (/[àèéìòù]/.test(t)) return true;
  if ((t.match(/[a-z]+/g) || []).some((w) => w.length >= 5 && /(zione|mente|aggio|etto|etta|ino|ina|issim[oa]|ier[oa]|ell[ao]|one|oni|are|ere|ire)$/.test(w))) return true;
  return /\b(il|lo|la|gli|un|una|di|da|che|non|sono|ho|ciao|grazie|prego|buongiorno|buonasera)\b/.test(t) || /zz|gli|gni/.test(t);
}

// The last words looked up and heard, shown while the box is empty (kept for this visit).
let lastWords = [];
const remember = (w) => {
  lastWords = [w, ...lastWords.filter((x) => x.it !== w.it)].slice(0, 5);
};

function WordRow({ it, en }) {
  const say = () => {
    remember({ it, en });
    stopSpeech();
    speakLine(it);
  };
  return (
    <li>
      <button type="button" className="pt-word" onClick={say} disabled={!isSpeechSupported()} aria-label={`Ascolta: ${it}`}>
        <span className="pt-word-text">
          <b lang="it">{it}</b>
          <small lang="en">{en}</small>
        </span>
        <span className="pt-ph-icon" aria-hidden="true">
          <IconSpeaker size={19} />
        </span>
      </button>
    </li>
  );
}

export function Dizionario({ onBack }) {
  const [query, setQuery] = useState('');
  const [online, setOnline] = useState(null); // { query, it, en } or { query, none: true }
  const q = fold(query);
  const found = useMemo(() => search(q), [q]);
  useEffect(() => () => stopSpeech(), []);

  // The word itself isn't a study word: after a short pause, ask the free translation service
  // both ways. A word that comes back unchanged one way is in that way's target language.
  const exact = isExact(found[0], q);
  useEffect(() => {
    if (q.length < 2 || exact) return undefined;
    const text = query.trim();
    const timer = setTimeout(async () => {
      const ask = async (pair) => {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${pair}`;
        const data = await (await fetch(url)).json();
        return data && data.responseStatus === 200 ? data.responseData.translatedText : null;
      };
      try {
        const [toEn, toIt] = await Promise.all([ask('it|en'), ask('en|it')]);
        const same = (a) => !a || fold(a) === fold(text);
        const italian = same(toIt) && !same(toEn) ? true : same(toEn) && !same(toIt) ? false : looksItalian(text);
        const out = italian ? toEn : toIt;
        setOnline(out && !same(out) ? { query: text, it: italian ? text : out, en: italian ? out : text } : { query: text, none: true });
      } catch {
        setOnline({ query: text, none: true, offline: true });
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [q, exact, query]);

  const fromService = online && online.query === query.trim() ? online : null;
  return (
    <div className="im-page pt">
      <ToolTop title="Dizionario" onBack={onBack} />
      <label className="pt-search big">
        <IconSearch size={20} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca una parola" aria-label="Cerca una parola, in italiano o in inglese" />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Cancella">
            <IconClose size={16} />
          </button>
        )}
      </label>
      <ul className="pt-words" aria-live="polite">
        {q.length < 2 && lastWords.map((w) => <WordRow key={w.it} it={w.it} en={w.en} />)}
        {q.length >= 2 && !exact && fromService && !fromService.none && <WordRow it={fromService.it} en={fromService.en} />}
        {found.map((w) => (
          <WordRow key={w.it} it={w.it} en={w.en} />
        ))}
        {q.length >= 2 && !found.length && fromService && fromService.none && (
          <li className="pt-none">{fromService.offline ? 'Serve la connessione per questa parola' : 'Nessuna parola trovata'}</li>
        )}
      </ul>
    </div>
  );
}

/* ---------- Scopri ---------- */

export function Scopri({ onBack }) {
  return (
    <div className="im-page pt pt-scopri" style={{ '--scopri-photo': `url(${import.meta.env.BASE_URL}img/scenes/strada.webp)` }}>
      <ToolTop title="Scopri" onBack={onBack} />
      <PhotoExplorer />
    </div>
  );
}
