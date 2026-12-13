/*
 * Progressi: how the week went and how close the exam is, on one screen.
 *
 *   the headline     days in a row, by name ("7 giorni di fila, Madhu!")
 *
 * Motion is small and plays once: the cards fade in, the cups fill and the bars
 * rise as their numbers count up. Nothing loops; reduced motion shows it all still.
 *   the week         seven espresso cups, Monday first: each fills with that day's
 *                    minutes, full at 10 ("Un caffè e dieci minuti di italiano?");
 *                    tap a cup for its day
 *   the exam         one bar per paper: the average of its last five exercises,
 *                    out of 10, against the 6 the app counts as a pass; tap a bar
 *                    to practise that paper
 *
 * Everything comes from the phone: minutes from shell/daily.js, exercises and
 * marks from the progress report (cils_progress_v1).
 */
import { useEffect, useRef, useState } from 'react';
import { Dt as readProgress, jt as outOfTen, kt as profileOf } from '../app.js';
import { GOAL_MIN, streakOf, useDays, weekOf } from '../shell/daily.js';
import { En, EnToggle } from '../shell/english.jsx';
import { firstName } from '../shell/greetings.js';
import { IconCheck } from '../shell/icons.jsx';

const PASS = 6;
const RECENT = 5;

const fmt = (n) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 });

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// A number that counts up to its value once, when the screen opens.
function useCountUp(value, { delay = 0, ms = 600 } = {}) {
  const [shown, setShown] = useState(() => (reducedMotion() ? value : 0));
  useEffect(() => {
    if (reducedMotion()) {
      setShown(value);
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now() + delay;
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setShown(value * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, delay, ms]);
  return shown;
}

function headline(streak, anyPractice) {
  const name = firstName();
  const to = name ? `, ${name}` : '';
  if (streak >= 2) return { it: `${streak} giorni di fila${to}!`, en: `${streak} days in a row${to}!`, n: streak };
  if (streak === 1) return { it: `Si parte${to}!`, en: `Off we go${to}!` };
  if (anyPractice) return { it: `Si riparte oggi${to}!`, en: `Back to it today${to}!` };
  return { it: `Iniziamo${to}!`, en: `Let’s start${to}!` };
}

function Cup({ day, i, picked, onPick }) {
  const fill = day.future ? 0 : Math.min(1, day.minutes / GOAL_MIN);
  const cls = ['pg2-cup', day.today && 'today', day.future && 'future', fill >= 1 && 'full', picked && 'picked'].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      className={cls}
      style={{ '--fill': fill, '--i': i }}
      onClick={onPick}
      disabled={day.future}
      aria-label={`${day.name}: ${Math.floor(day.minutes)} minuti`}
    >
      <svg className="pg2-steam" viewBox="0 0 24 14" aria-hidden="true">
        <path d="M8 13c-3.5-3 3-5.5 0-10" />
        <path d="M15 13c-3.5-3 3-5.5 0-10" />
      </svg>
      <span className="pg2-body" aria-hidden="true">
        <span className="pg2-mug">
          <span className="pg2-coffee" />
        </span>
        <span className="pg2-handle" />
      </span>
      <span className="pg2-saucer" aria-hidden="true" />
      <span className="pg2-day">{day.initial}</span>
    </button>
  );
}

function Week({ week }) {
  const [picked, setPicked] = useState(null);
  const today = week.find((d) => d.today);
  const shown = picked == null ? null : week[picked];
  const mins = Math.floor(today.minutes);
  const full = today.minutes >= GOAL_MIN;
  const shownMins = useCountUp(mins, { delay: 150 });
  return (
    <section className="pg2-week" aria-label="La tua settimana">
      <div className="pg2-cups">
        {week.map((d, i) => (
          <Cup key={d.key} day={d} i={i} picked={picked === i} onPick={() => setPicked(picked === i ? null : i)} />
        ))}
      </div>
      {shown ? (
        <p className="pg2-today pg2-pickline" key={shown.key}>
          <b>{shown.name}</b> · {Math.floor(shown.minutes)} min · {shown.exercises} {shown.exercises === 1 ? 'esercizio' : 'esercizi'}
        </p>
      ) : full ? (
        <p className="pg2-today full">
          <b>Caffè pieno!</b> {mins} minuti oggi
          <En it={`Caffè pieno! ${mins} minuti oggi`} en={`Full cup! ${mins} minutes today`} />
        </p>
      ) : (
        <p className="pg2-today">
          Oggi <b>{Math.round(shownMins)}</b> di {GOAL_MIN} minuti
          <En it={`Oggi ${mins} di ${GOAL_MIN} minuti`} en={`Today ${mins} of ${GOAL_MIN} minutes`} />
        </p>
      )}
    </section>
  );
}

function Bar({ paper, i, weakest, onGo }) {
  const value = paper.avg == null ? 0 : paper.avg;
  const shown = useCountUp(value, { delay: 250 + i * 60 });
  const state = paper.avg == null ? 'none' : paper.avg >= PASS ? 'ok' : 'low';
  return (
    <button
      type="button"
      className={`pg2-bar ${state}${weakest ? ' next' : ''}`}
      style={{ '--h': value / 10, '--i': i }}
      onClick={() => onGo(paper.route)}
      aria-label={paper.avg == null ? `${paper.title}: ancora da provare` : `${paper.title}: ${fmt(paper.avg)} su 10`}
    >
      <span className="pg2-col">
        <i>
          <b className="pg2-val">{paper.avg == null ? '—' : fmt(Math.round(shown * 10) / 10)}</b>
          {state === 'ok' && (
            <span className="pg2-tick">
              <IconCheck size={11} />
            </span>
          )}
        </i>
      </span>
      <span className="pg2-name">{paper.title}</span>
    </button>
  );
}

function Exam({ exam, onGo }) {
  const attempts = (profileOf(readProgress()).attempts || []).filter((a) => a.level === exam.level);
  const papers = exam.papers.map((p) => {
    const mine = attempts.filter((a) => p.sections.includes(a.section)).slice(-RECENT);
    return { ...p, avg: mine.length ? Math.round((mine.reduce((s, a) => s + outOfTen(a), 0) / mine.length) * 10) / 10 : null };
  });
  const passed = papers.filter((p) => p.avg != null && p.avg >= PASS).length;
  // The one to work on: a paper not tried yet, else the lowest.
  const order = [...papers].sort((a, b) => (a.avg ?? -1) - (b.avg ?? -1));
  const weakest = order[0] && (order[0].avg == null || order[0].avg < PASS) ? order[0].id : null;
  return (
    <section className="pg2-exam" aria-label="Verso l’esame">
      <header>
        <h2>
          Verso l’esame
          <En it="Verso l’esame" en="Towards the exam" />
        </h2>
        <span className={`pg2-passed${passed ? ' some' : ''}`} aria-label={`${passed} prove su ${papers.length} sopra il ${PASS}`}>
          <IconCheck size={14} /> {passed} su {papers.length}
        </span>
      </header>
      <div className="pg2-chart" style={{ '--pass': PASS / 10 }}>
        <span className="pg2-line" aria-hidden="true">
          <b>{PASS}</b>
        </span>
        {papers.map((p, i) => (
          <Bar key={p.id} paper={p} i={i} weakest={weakest === p.id} onGo={onGo} />
        ))}
      </div>
    </section>
  );
}

export function ProgressHome({ exam, chip, onGo }) {
  const d = useDays();
  const week = weekOf(d);
  const streak = streakOf(d);
  const anyPractice = (profileOf(readProgress()).attempts || []).length > 0;
  const head = headline(streak, anyPractice);
  const [go, setGo] = useState(false);
  const raf = useRef(0);
  useEffect(() => {
    raf.current = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)));
    return () => cancelAnimationFrame(raf.current);
  }, []);
  return (
    <div className={`im-page pg2${go ? ' go' : ''}`}>
      <header className="im-pagetitle greeting">
        <div>
          {chip}
          <div className="im-greet pg2-greet">
            <h1>
              {head.it}
              <span className="pg2-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </h1>
            <En it={head.it} en={head.en} />
          </div>
        </div>
        <EnToggle className="im-en-title" />
      </header>
      <Week week={week} />
      <Exam exam={exam} onGo={onGo} />
    </div>
  );
}
