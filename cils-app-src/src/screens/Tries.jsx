/*
 * "I tuoi tentativi": what you scored the last times you did this exercise.
 *
 * The chip only appears once there is something to show, so a first visit is
 * as bare as it was before. The sheet lists the attempts newest first, marks
 * your best, and offers to start the exercise again from nothing — which
 * clears the progress ring and keeps every attempt.
 */
import { useState } from 'react';
import { En } from '../shell/english.jsx';
import { bestTry, restart, triesFor, useDone } from '../exams/progress.js';
import Sheet from './Sheet.jsx';

const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

function day(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

function Ring({ score, max }) {
  const share = max ? Math.max(0, Math.min(1, score / max)) : 0;
  const c = 2 * Math.PI * 16;
  return (
    <svg className="tr-ring" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="16" fill="none" stroke="var(--line-strong, #e4e0d4)" strokeWidth="4" />
      <circle
        cx="20"
        cy="20"
        r="16"
        fill="none"
        stroke="var(--green, #1e6b4f)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - share)}
        transform="rotate(-90 20 20)"
      />
    </svg>
  );
}

export function TriesSheet({ id, title, onClose, onRestart }) {
  const done = useDone();
  const tries = triesFor(done, id);
  const best = bestTry(tries);
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="tr-list">
        {tries.map((t, i) => (
          <div className="tr-row" key={`${t.ts}-${i}`}>
            <Ring score={t.score} max={t.max} />
            <div className="tr-what">
              <p className="tr-score">
                {t.score} su {t.max}
                {best && t.ts === best.ts && <span className="tr-best">il tuo meglio</span>}
              </p>
              <p className="tr-when">{day(t.ts)}</p>
            </div>
            <span className="tr-pc">{t.max ? Math.round((t.score / t.max) * 100) : 0}%</span>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="tr-again"
        onClick={() => {
          restart(id);
          onClose();
          if (onRestart) onRestart();
        }}
      >
        Ricomincia da capo
        <En it="Ricomincia da capo" en="Start again from nothing" />
      </button>
    </Sheet>
  );
}

/* The chip for a screen's top bar. Give it the same id the exercise saves
 * against; it shows nothing until that exercise has been finished once. */
export default function TriesChip({ id, title, onRestart }) {
  const done = useDone();
  const [open, setOpen] = useState(false);
  const tries = triesFor(done, id);
  if (!tries.length) return null;
  return (
    <>
      <button type="button" className="tr-chip" onClick={() => setOpen(true)} aria-label={`I tuoi tentativi: ${tries.length}`}>
        <span className="tr-dot" aria-hidden="true" />
        {tries.length}
      </button>
      {open && <TriesSheet id={id} title={title || 'I tuoi tentativi'} onClose={() => setOpen(false)} onRestart={onRestart} />}
    </>
  );
}
