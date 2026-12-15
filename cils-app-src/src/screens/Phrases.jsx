/*
 * Parole · Frasi: ready-made phrases to listen to.
 *
 *   Phrases      the groups as photo tiles in three views (Ogni giorno,
 *                Fuori casa, Tempi), and a search behind the magnifier
 *   PhraseList   one group's phrases, on its own screen (#frasi-<id>), so a
 *                tap on a group opens it right there and "back" returns here
 *
 * Same data as before: phrases-by-situation.json and phrases-by-tense.json.
 * Tempi shows the tenses differently: see Tempi.jsx.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { isSpeechSupported, speakLine, stopSpeech } from '../app.js';
import situations from '../data/phrases-by-situation.json';
import tenses from '../data/phrases-by-tense.json';
import { En } from '../shell/english.jsx';
import { IconClose, IconSearch, IconSpeaker } from '../shell/icons.jsx';
import ToolTop, { Segments } from '../shell/ToolTop.jsx';
import PhraseTalk, { talkFor, talkPhrases } from './PhraseTalk.jsx';
import { Marked, SITUATIONS, TENSES, TenseHead, TenseStrip, forWho } from './Tempi.jsx';

// One photo per situation, like every place in the app (no drawings).
// Credits for the newer photos are in data/photo-credits.json.
const img = (path) => `${import.meta.env.BASE_URL}img/${path}`;
const PHOTO_OF = {
  presentarsi: img('scenes/presentarsi.webp'),
  quotidiana: img('scenes/via-negozi.webp'),
  casa: img('scenes/soggiorno.webp'),
  cortesia: img('scenes/cortesia.webp'),
  pasti: img('scenes/pizza.webp'),
  amici: img('scenes/aperitivo.webp'),
  'lavoro-small': img('scenes/colleghi.webp'),
  lavoro: img('scenes/ufficio.webp'),
  medico: img('scenes/medico.webp'),
  comune: img('scenes/municipio.webp'),
  trasporti: img('scenes/stazione.webp'),
  telefono: img('scenes/telefono.webp'),
  shopping: img('scenes/salumeria.webp'),
  turismo: img('regions/lazio.webp'),
};

// Short names that fit a tile on one line.
const SHORT = {
  presentarsi: 'Presentarsi',
  quotidiana: 'Vita quotidiana',
  casa: 'Casa e quartiere',
  cortesia: 'Cortesia',
  pasti: 'A tavola',
  amici: 'Con gli amici',
  telefono: 'Al telefono',
  lavoro: 'Cercare lavoro',
  'lavoro-small': 'Al lavoro',
  medico: 'Dal medico',
  comune: 'Al comune',
  trasporti: 'Trasporti',
  shopping: 'Nei negozi',
  turismo: 'In città',
  presente: 'Presente',
  passato: 'Passato prossimo',
  imperfetto: 'Imperfetto',
  condizionale: 'Condizionale',
  futuro: 'Futuro',
};

const VIEWS = [
  { id: 'giorno', label: 'Ogni giorno', ids: ['presentarsi', 'quotidiana', 'casa', 'cortesia', 'pasti', 'amici', 'telefono'] },
  { id: 'fuori', label: 'Fuori casa', ids: ['lavoro', 'lavoro-small', 'medico', 'comune', 'trasporti', 'shopping', 'turismo'] },
  { id: 'tempi', label: 'Tempi', ids: tenses.map((t) => t.id) },
];

const photoFor = (id) => PHOTO_OF[id] || null;
export const shortTitle = (id, fallback) => SHORT[id] || fallback;

// Lower case without accents, so "perche" finds "perché".
const fold = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const LISTED = [
  ...situations.flatMap((group) => group.phrases.map((p) => ({ ...p, group: group.label }))),
  ...tenses.flatMap((group) => group.phrases.map((p) => ({ ...p, group: group.label }))),
];
// The conversations' and monologues' lines too; every phrase once.
const seen = new Set();
const EVERY_PHRASE = [...LISTED, ...talkPhrases()]
  .filter((p) => !seen.has(fold(p.it)) && seen.add(fold(p.it)))
  .map((p) => ({ ...p, key: fold(`${p.it} ${p.en}`) }));

// What a group's own screen needs: its title, photo or colour, phrases.
export function phraseGroup(id) {
  const situation = situations.find((g) => g.id === id);
  if (situation) {
    return { id, kind: 'situation', title: shortTitle(id, situation.label), photo: photoFor(id), phrases: situation.phrases };
  }
  const tense = tenses.find((g) => g.id === id);
  if (tense) {
    return { id, kind: 'tense', title: shortTitle(id, tense.label), phrases: tense.phrases };
  }
  return null;
}

// The view a group belongs to, so "back" from a group opens the same view.
const viewOf = (id) => (VIEWS.find((v) => v.ids.includes(id)) || VIEWS[0]).id;
let lastView = 'giorno';

// One phrase: the Italian (a tense's verb in its colour), its English while EN is on, and a speaker.
function PhraseRow({ phrase, tone }) {
  const canSpeak = isSpeechSupported();
  const say = () => {
    stopSpeech();
    speakLine(forWho(phrase.it));
  };
  return (
    <li className="pt-ph-row">
      <button type="button" className="pt-ph-say" onClick={say} disabled={!canSpeak} aria-label={`Ascolta: ${phrase.it}`}>
        <span className="pt-ph-text" style={tone ? { '--tc': tone } : undefined}>
          <b lang="it">{phrase.mark ? <Marked text={phrase.mark} /> : phrase.it}</b>
          <En it={phrase.it} en={phrase.en} />
        </span>
        <span className="pt-ph-icon" aria-hidden="true">
          <IconSpeaker size={19} />
        </span>
      </button>
    </li>
  );
}

// One group of phrases on its own screen.
export function PhraseList({ group, onBack }) {
  useEffect(() => {
    lastView = viewOf(group.id);
    return () => stopSpeech();
  }, [group.id]);
  if (talkFor(group.id)) return <PhraseTalk id={group.id} title={group.title} photo={photoFor(group.id)} onBack={onBack} />;
  return (
    <div className="im-page pt">
      <ToolTop title={group.title} onBack={onBack} />
      {group.kind === 'tense' && TENSES[group.id] && <TenseHead t={group.id} />}
      <ul className="pt-ph-list">
        {group.phrases.map((p, i) => (
          <PhraseRow key={i} phrase={p} tone={group.kind === 'tense' && TENSES[group.id] ? TENSES[group.id].color : null} />
        ))}
      </ul>
    </div>
  );
}

// The Frasi screen: three views of photo tiles; the magnifier searches every phrase.
export default function Phrases({ onOpen, onBack }) {
  const [view, setView] = useState(lastView);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const field = useRef(null);
  const q = fold(query.trim());
  const results = useMemo(() => (q.length < 2 ? [] : EVERY_PHRASE.filter((p) => p.key.includes(q))), [q]);
  useEffect(() => () => stopSpeech(), []);
  useEffect(() => {
    if (searching && field.current) field.current.focus();
  }, [searching]);

  const pick = (id) => {
    lastView = id;
    setView(id);
  };
  const close = () => {
    setQuery('');
    setSearching(false);
  };
  const current = VIEWS.find((v) => v.id === view) || VIEWS[0];

  return (
    <div className="im-page pt">
      <ToolTop title="Frasi" onBack={onBack}>
        {!searching && (
          <button type="button" className="pt-icon" onClick={() => setSearching(true)} aria-label="Cerca una frase">
            <IconSearch size={19} />
          </button>
        )}
      </ToolTop>

      {searching ? (
        <>
          <label className="pt-search">
            <IconSearch size={18} />
            <input
              ref={field}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca una frase"
              aria-label="Cerca una frase, in italiano o in inglese"
            />
            <button type="button" onClick={close} aria-label="Chiudi la ricerca">
              <IconClose size={16} />
            </button>
          </label>
          {q.length >= 2 && (
            <ul className="pt-ph-list found" aria-live="polite">
              {results.length === 0 ? (
                <li className="pt-none">Nessuna frase</li>
              ) : (
                results.slice(0, 40).map((p, i) => <PhraseRow key={i} phrase={p} />)
              )}
            </ul>
          )}
        </>
      ) : (
        <>
          <Segments items={VIEWS} value={view} onChange={pick} label="Frasi" />
          {view === 'tempi' ? (
            <div key="tempi">
              <TenseStrip onOpen={onOpen} />
              <div className="pt-tiles tc-tiles">
                {SITUATIONS.map((s) => (
                  <button key={s.id} type="button" className="im-tile" onClick={() => onOpen(`tempo-${s.id}`)}>
                    <img src={img(s.img)} alt="" />
                    <span className="im-scrim" aria-hidden="true" />
                    <span className="im-tile-text">
                      <b lang="it">{s.title}</b>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
          <div className="pt-tiles" key={view}>
            {current.ids.map((id) => (
              <button key={id} type="button" className="im-tile" onClick={() => onOpen(id)}>
                <img src={photoFor(id)} alt="" />
                <span className="im-scrim" aria-hidden="true" />
                <span className="im-tile-text">
                  <b>{shortTitle(id, id)}</b>
                </span>
              </button>
            ))}
          </div>
          )}
        </>
      )}
    </div>
  );
}
