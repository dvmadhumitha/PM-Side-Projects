/*
 * Parole · Frasi: ready-made phrases to listen to.
 *
 *   Phrases      the list of groups: situations (with their photos) and verb
 *                tenses, plus a search over every phrase
 *   PhraseList   one group's phrases, on its own screen (#frasi-<id>), so a
 *                tap on a group opens it right there and "back" returns here
 *
 * Same data as before: phrases-by-situation.json and phrases-by-tense.json.
 */
import { useEffect, useMemo, useState } from 'react';
import { M as stopSpeech, j as speakLine, k as isSpeechSupported, wn as SITUATION_GROUPS } from '../app.js';
import situations from '../data/phrases-by-situation.json';
import tenses from '../data/phrases-by-tense.json';
import { IconChevron, IconClose, IconSearch, IconSpeaker } from '../shell/icons.jsx';

// One photo per situation, like every place in the app (no drawings).
// Credits for the newer photos are in data/photo-credits.json.
const img = (path) => `${import.meta.env.BASE_URL}img/${path}`;
const PHOTO_OF = {
  presentarsi: img('scenes/presentarsi.jpg'),
  quotidiana: img('scenes/strada.jpg'),
  casa: img('scenes/soggiorno.jpg'),
  cortesia: img('scenes/cortesia.jpg'),
  pasti: img('scenes/pizza.jpg'),
  amici: img('scenes/aperitivo.jpg'),
  'lavoro-small': img('scenes/colleghi.jpg'),
  lavoro: img('scenes/ufficio.jpg'),
  medico: img('scenes/medico.jpg'),
  comune: img('scenes/municipio.jpg'),
  trasporti: img('scenes/stazione.jpg'),
  telefono: img('scenes/telefono.jpg'),
  shopping: img('scenes/salumeria.jpg'),
  turismo: img('regions/lazio.jpg'),
};

const TENSE_EN = {
  presente: 'Present',
  passato: 'Past',
  imperfetto: 'Imperfect',
  condizionale: 'Conditional',
  futuro: 'Future',
};

const photoFor = (id) => PHOTO_OF[id] || null;

// Lower case without accents, so "perche" finds "perché".
const fold = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const EVERY_PHRASE = [
  ...situations.flatMap((group) => group.phrases.map((p) => ({ ...p, group: group.label }))),
  ...tenses.flatMap((group) => group.phrases.map((p) => ({ ...p, group: group.label }))),
].map((p) => ({ ...p, key: fold(`${p.it} ${p.en}`) }));

// What a group's own screen needs: its title, English line, photo or colour, phrases.
export function phraseGroup(id) {
  const situation = situations.find((g) => g.id === id);
  if (situation) {
    return {
      id,
      kind: 'situation',
      title: situation.label,
      en: situation.desc,
      photo: photoFor(id),
      phrases: situation.phrases,
    };
  }
  const tense = tenses.find((g) => g.id === id);
  if (tense) {
    return {
      id,
      kind: 'tense',
      title: tense.label,
      en: TENSE_EN[id] ? `Verb tense · ${TENSE_EN[id]}` : 'Verb tense',
      tone: tense.color,
      note: tense.note,
      phrases: tense.phrases,
    };
  }
  return null;
}

function PhraseRow({ phrase, detail }) {
  const canSpeak = isSpeechSupported();
  const say = () => {
    stopSpeech();
    speakLine(phrase.it);
  };
  return (
    <li className="im-ph-row">
      <span className="im-ph-text">
        <b lang="it">{phrase.it}</b>
        <span>{phrase.en}</span>
        {detail && <small>{detail}</small>}
      </span>
      <button type="button" className="im-ph-say" onClick={say} disabled={!canSpeak} aria-label={`Ascolta: ${phrase.it}`}>
        <IconSpeaker size={20} />
      </button>
    </li>
  );
}

// One group of phrases, below its photo header.
export function PhraseList({ group }) {
  const [notes, setNotes] = useState(false);
  useEffect(() => () => stopSpeech(), []);
  const detailOf = (p) => (group.kind === 'tense' ? p.note : p.tense);
  return (
    <div className="im-ph">
      {group.note && <p className="im-ph-tip">{group.note}</p>}
      <div className="im-ph-listhead">
        <span>{group.phrases.length} frasi</span>
        <label className="im-switch">
          <input type="checkbox" checked={notes} onChange={(e) => setNotes(e.target.checked)} />
          <span className="im-switch-track" aria-hidden="true" />
          {group.kind === 'tense' ? 'Note di grammatica' : 'Mostra il tempo verbale'}
        </label>
      </div>
      <ul className="im-ph-list">
        {group.phrases.map((p, i) => (
          <PhraseRow key={i} phrase={p} detail={notes ? detailOf(p) : null} />
        ))}
      </ul>
    </div>
  );
}

// The Frasi screen: search, then every group. A group opens on its own screen.
export default function Phrases({ onOpen }) {
  const [query, setQuery] = useState('');
  const q = fold(query.trim());
  const results = useMemo(() => (q.length < 2 ? [] : EVERY_PHRASE.filter((p) => p.key.includes(q))), [q]);
  useEffect(() => () => stopSpeech(), []);

  return (
    <div className="im-ph">
      <label className="im-ph-search">
        <IconSearch size={18} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cerca una frase, in italiano o in inglese"
          aria-label="Cerca una frase"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Cancella la ricerca">
            <IconClose size={16} />
          </button>
        )}
      </label>

      {q.length >= 2 ? (
        <section aria-live="polite">
          <p className="im-ph-found">
            {results.length === 0
              ? 'Nessuna frase trovata. Prova con un’altra parola.'
              : results.length === 1
                ? '1 frase'
                : `${results.length} frasi`}
          </p>
          <ul className="im-ph-list">
            {results.slice(0, 60).map((p, i) => (
              <PhraseRow key={i} phrase={p} detail={p.group} />
            ))}
          </ul>
        </section>
      ) : (
        <>
          {SITUATION_GROUPS.map((section) => (
            <section key={section.label}>
              <h2 className="im-overline as-heading">{section.label}</h2>
              <div className="im-tile-grid">
                {section.ids
                  .map((id) => situations.find((g) => g.id === id))
                  .filter(Boolean)
                  .map((g) => (
                    <button key={g.id} type="button" className="im-tile wide" onClick={() => onOpen(g.id)}>
                      {photoFor(g.id) && <img src={photoFor(g.id)} alt="" loading="lazy" />}
                      <span className="im-scrim" aria-hidden="true" />
                      <span className="im-tile-text">
                        <b>{g.label}</b>
                        <small>{g.phrases.length} frasi</small>
                      </span>
                    </button>
                  ))}
              </div>
            </section>
          ))}

          <section>
            <h2 className="im-overline as-heading">Per tempo verbale</h2>
            <ul className="im-ph-tenses">
              {tenses.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => onOpen(t.id)}>
                    <span className="im-ph-dot" style={{ background: t.color }} aria-hidden="true" />
                    <span className="im-ph-tense-text">
                      <b>{t.label}</b>
                      <small>
                        {TENSE_EN[t.id]} · {t.phrases.length} frasi
                      </small>
                    </span>
                    <IconChevron size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
