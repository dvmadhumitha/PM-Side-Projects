/*
 * Celebrating a good score, the Italian way: a teacher's red-pen ring around
 * the score, flat gold stars and a terracotta speech bubble ("Complimenti!").
 * Full marks add the logo's dots bursting out ("Mamma mia, 10 su 10!").
 *
 *   CelebrationCard  the end of a set (Traduzione, preposition drills)
 *   ScoreLine        "6 su 8 corrette" after Controlla, on every exercise screen
 *   AnswerScore      the mark of one answer ("9/10") after Valuta
 *
 * Below 75% nothing changes: the score shows as it always has.
 * Styles: src/styles/celebrate.css.
 */
import { useState } from 'react';

export const CHEER_FROM = 0.75;

const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];

// What the bubble says.
const setLines = (score, total) =>
  score === total ? [`Mamma mia, ${total} su ${total}!`, 'Che spettacolo, 10 e lode!', 'Perfetto, applausi!'] : ['Complimenti!', 'Ci siamo quasi!', 'Che bravura!'];
const answerLines = (score) => (score >= 10 ? ['Perfetto!', 'Esatto!'] : ['Grande!', 'Bene così!']);

// The red pen: both ends stay outside the digits, so a long score like 10/10 stays readable.
function Ring() {
  return (
    <svg className="cel-ring" viewBox="0 0 200 110" preserveAspectRatio="none" aria-hidden="true">
      <path d="M30 32 C 60 8, 150 6, 180 30 C 200 48, 196 84, 158 98 C 118 111, 58 109, 28 92 C 6 78, 8 46, 40 24 C 54 16, 72 11, 90 10" />
    </svg>
  );
}

function Star({ className }) {
  return (
    <span className={`cel-star ${className || ''}`} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z" />
      </svg>
    </span>
  );
}

// The logo's dots (terracotta, terracotta, gold) and the app's green, bursting
// out from behind the score; the ones going down travel less far.
const BURST_COLORS = ['#ee6a3c', '#ee6a3c', '#f5b82e', '#1e6b4f'];
function Burst({ reach = 118 }) {
  const dots = [];
  for (let i = 0; i < 14; i += 1) {
    const a = (2 * Math.PI * i) / 14 + 0.2;
    const d = reach + (i % 3) * (reach / 6.5);
    const k = Math.sin(a) < 0 ? 0.8 : 0.4;
    dots.push(
      <i
        key={i}
        style={{
          background: BURST_COLORS[i % 4],
          '--x': `${Math.round(Math.cos(a) * d)}px`,
          '--y': `${Math.round(Math.sin(a) * d * k)}px`,
          '--w': `${(0.5 + (i % 4) * 0.04).toFixed(2)}s`,
        }}
      />,
    );
  }
  return (
    <span className="cel-burst" aria-hidden="true">
      {dots}
    </span>
  );
}

// "Ti mancano 2 frasi per il 10." / "Nessun errore."
function missingLine(score, total, unit) {
  if (score >= total) return 'Nessun errore.';
  const left = total - score;
  const target = total === 10 ? 'il 10' : `il ${total} su ${total}`;
  return left === 1 ? `Ti manca una ${unit[0]} per ${target}.` : `Ti mancano ${left} ${unit[1]} per ${target}.`;
}

export function CelebrationCard({ score, total, unit = ['frase', 'frasi'], children }) {
  const [say] = useState(() => pick(setLines(score, total)));
  const perfect = score === total;
  return (
    <div className={`pl-done cel2${say.length > 14 ? ' big' : ''}`} role="status">
      <div className="cel-score-wrap">
        {perfect && <Burst />}
        <div className="pl-done-score">
          {score}/{total}
        </div>
        <Ring />
        <span className="cel-bubble" lang="it">
          {say}
        </span>
        <Star className="s1" />
        <Star className="s2" />
        <Star className="s3" />
      </div>
      <p className="cel-line">{missingLine(score, total, unit)}</p>
      {children}
    </div>
  );
}

// The score line of an exercise screen. Takes the screen's ref and role as they were.
export function ScoreLine({ score, total, approximate = false, className = '', ref, ...rest }) {
  const [say] = useState(() => pick(setLines(score, total)));
  const perfect = score === total;
  const classes = (extra) => ['im-score', extra, className, perfect && 'full'].filter(Boolean).join(' ');
  if (approximate || !total || score / total < CHEER_FROM) {
    return (
      <p ref={ref} className={classes()} {...rest}>
        {approximate ? 'Circa ' : ''}
        {score} su {total} corrette
      </p>
    );
  }
  return (
    <p ref={ref} className={classes('cel-inline')} {...rest}>
      <span className="cel-num">
        {perfect && <Burst reach={66} />}
        {score} su {total}
        <Ring />
        <Star />
      </span>{' '}
      corrette
      <span className="cel-say" lang="it">
        {say}
      </span>
    </p>
  );
}

// One answer's mark (out of 10) and the examiner's verdict, as Traduzione shows it.
export function AnswerScore({ score, verdict, color }) {
  const [say] = useState(() => pick(answerLines(score)));
  if (!(score >= 8)) {
    return (
      <div className="td-score" style={{ color }}>
        {score}/10 <span className="td-verdict">{verdict}</span>
      </div>
    );
  }
  return (
    <div className="td-score cel-mini" style={{ color }}>
      <span className="num">
        {score}/10
        <Ring />
        <Star />
        <span className="cel-say" lang="it">
          {say}
        </span>
      </span>
      <span className="td-verdict">{verdict}</span>
    </div>
  );
}
