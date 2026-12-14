/*
 * Frasi · Tempi: one sentence in the five tenses, lined up, so what a tense
 * changes shows at a glance (data/tense-compare.json).
 *
 *   TENSES        the five tenses in time order: name, colour, words that
 *                 call for it, and where it sits on a line from the past
 *                 (left) to the future (right)
 *   TimeLine      that line. A dot happened once; a band went on, or kept
 *                 happening; an empty circle would happen (it isn't real)
 *   Marked        "[Ho] lavor[ato]": the part the tense changes, in its colour
 *   TenseStrip    the five tenses as buttons; each opens its own phrases
 *   TenseHead     the top of a tense's phrases: its line and its words
 *   TenseCompare  one sentence in the five tenses (#frasi-tempo-<id>)
 */
import { useEffect, useState } from 'react';
import { speakLine, stopSpeech } from '../app.js';
import compare from '../data/tense-compare.json';
import { En } from '../shell/english.jsx';
import ToolTop from '../shell/ToolTop.jsx';

const img = (path) => `${import.meta.env.BASE_URL}img/${path}`;

export const TENSES = {
  imperfetto: { name: 'Imperfetto', color: '#8d6a1c', cues: 'prima · da piccolo/a · ogni estate · mentre' },
  passato: { name: 'Passato prossimo', color: '#a6452a', cues: 'ieri · stamattina · due anni fa · già' },
  presente: { name: 'Presente', color: '#1e6b4f', cues: 'adesso · ogni giorno · di solito · da tre anni' },
  futuro: { name: 'Futuro', color: '#2f6690', cues: 'domani · tra un mese · l’anno prossimo' },
  condizionale: { name: 'Condizionale', color: '#7b4f8e', cues: 'vorrei · potrebbe · se potessi', short: 'Condizio\u00adnale' },
};
export const TENSE_ORDER = ['imperfetto', 'passato', 'presente', 'futuro', 'condizionale'];

export const SITUATIONS = compare;
export const tenseSituation = (id) => compare.find((s) => s.id === id) || null;

// The learner's own "andato" or "andata": the one chosen in Vita a Milano (Ana or Leo).
const who = () => {
  try {
    return JSON.parse(localStorage.getItem('vita_who')) === 'm' ? 'm' : 'f';
  } catch {
    return 'f';
  }
};
const spoken = (row) => (typeof row.say === 'string' ? row.say : row.say[who()]);
export const forWho = (text) => text.replace(/([A-Za-zàèéìòù]+)o\/a\b/g, (_, stem) => `${stem}${who() === 'm' ? 'o' : 'a'}`);

// Past on the left, today in the middle (the tick), the future on the right.
// One size everywhere: the tenses strip, a sentence's rows, a tense's top.
export function TimeLine({ t }) {
  const c = TENSES[t].color;
  return (
    <svg className="tc-line" viewBox="0 0 80 30" aria-hidden="true">
      <path d="M3 18H74" stroke="#cfc7b5" strokeWidth="2" strokeLinecap="round" />
      <path d="M70.5 14.5 75.5 18 70.5 21.5" fill="none" stroke="#cfc7b5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 11.5V24.5" stroke="#a59c88" strokeWidth="2" strokeLinecap="round" />
      <g className="tc-mark-shape">
        {t === 'imperfetto' && <rect x="5" y="12.5" width="21" height="11" rx="5.5" fill={c} />}
        {t === 'passato' && <circle cx="29" cy="18" r="6" fill={c} />}
        {t === 'presente' && <circle cx="40" cy="18" r="6" fill={c} />}
        {t === 'futuro' && <circle cx="58" cy="18" r="6" fill={c} />}
        {t === 'condizionale' && <circle cx="52" cy="7" r="5.2" fill="none" stroke={c} strokeWidth="2.1" strokeDasharray="2.5 2" />}
      </g>
    </svg>
  );
}

// "[Ho] lavor[ato]" → Ho and ato in the tense's colour (set as --tc by the row).
export function Marked({ text }) {
  return text
    .split(/(\[[^\]]+\])/)
    .filter(Boolean)
    .map((part, i) =>
      part.startsWith('[') ? (
        <em key={i} className="tc-mark">
          {part.slice(1, -1)}
        </em>
      ) : (
        <span key={i}>{part}</span>
      ),
    );
}

export function TenseStrip({ onOpen }) {
  return (
    <div className="tc-strip" role="group" aria-label="I tempi">
      {TENSE_ORDER.map((t) => (
        <button key={t} type="button" className="tc-tense" style={{ '--tc': TENSES[t].color }} onClick={() => onOpen(t)}>
          <TimeLine t={t} />
          <span>{TENSES[t].short || TENSES[t].name}</span>
        </button>
      ))}
    </div>
  );
}

export function TenseHead({ t }) {
  return (
    <div className="tc-head" style={{ '--tc': TENSES[t].color }}>
      <TimeLine t={t} />
      <p lang="it">{TENSES[t].cues}</p>
    </div>
  );
}

export function TenseCompare({ situation, onBack }) {
  const [on, setOn] = useState(-1);
  useEffect(() => () => stopSpeech(), []);
  const say = (row, i) => {
    setOn(i);
    stopSpeech();
    speakLine(spoken(row));
  };
  return (
    <div className="im-page pt tc">
      <ToolTop title={situation.title} onBack={onBack} />
      <div className="tc-photo">
        <img src={img(situation.img)} alt="" />
      </div>
      <ol className="tc-rows">
        {situation.rows.map((row, i) => (
          <li key={row.t}>
            <button
              type="button"
              className={`tc-row${on === i ? ' on' : ''}`}
              style={{ '--tc': TENSES[row.t].color }}
              onClick={() => say(row, i)}
              aria-label={`${TENSES[row.t].name}: ${spoken(row)}`}
            >
              <TimeLine t={row.t} />
              <span className="tc-text">
                <span className="tc-cue">
                  {row.cue}
                  <small>{TENSES[row.t].name}</small>
                </span>
                <b lang="it" className="tc-it">
                  <span className="tc-verb">
                    <Marked text={row.verb} />
                  </span>{' '}
                  {row.rest}
                </b>
                <En it={spoken(row)} en={row.en} />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
