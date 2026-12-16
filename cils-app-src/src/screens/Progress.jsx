/*
 * Progressi: how the week went and how close the exam is, on one screen.
 *
 *   the headline     days in a row, by name ("7 giorni di fila, Madhu!")
 *   the week         seven espresso cups, Monday first: each fills with that day's
 *                    minutes, full at 10 ("Un caffè e dieci minuti di italiano?");
 *                    tap a cup for its day
 *   the exam         a row per paper: its line over the last three weeks
 *                    (exams/trend.js) in the exam's own points, the pass mark
 *                    dashed across it, full tests as dark dots, and where it stands
 *                    now, green at or over the pass mark; tap a row to practise
 *
 * Motion is small and plays once: the cards fade in, the cups fill, each line
 * draws from left to right as its number counts up. Nothing loops; reduced motion
 * shows it all still.
 *
 * Everything comes from the phone: minutes from shell/daily.js, exercises and
 * marks from the progress report (cils_progress_v1).
 */
import { useEffect, useRef, useState } from 'react';
import { Dt as readProgress, kt as profileOf } from '../app.js';
import { WINDOW_DAYS, placed, trendOf } from '../exams/trend.js';
import { GOAL_MIN, streakOf, useDays, weekOf } from '../shell/daily.js';
import { En, EnToggle, useEnglish } from '../shell/english.jsx';
import { firstName } from '../shell/greetings.js';

// Past this many points the open dots would touch: the line alone shows them.
const DOTS_UP_TO = 12;
const WEEKS = WINDOW_DAYS / 7;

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

// A spot in the line's box: 8px in from the sides, 6px from top and bottom, so the
// dots at the ends stay whole.
const across = (x) => `calc(8px + ${x.toFixed(4)} * (100% - 16px))`;
const down = (y) => `calc(6px + ${y.toFixed(4)} * (100% - 12px))`;

function Spark({ points, max, pass }) {
  const dots = placed(points, max);
  const n = dots.length;
  return (
    <span className="pg2-spark" aria-hidden="true">
      <i className="pg2-soglia" style={{ top: down(1 - pass / max) }} />
      {n > 1 && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline points={dots.map((d) => `${(d.x * 100).toFixed(2)},${(d.y * 100).toFixed(2)}`).join(' ')} vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {dots.map((d, k) => {
        const last = k === n - 1;
        if (!d.sim && !last && n > DOTS_UP_TO) return null;
        const cls = ['pg2-pt', d.sim && 'sim', last && 'last'].filter(Boolean).join(' ');
        return <b key={k} className={cls} style={{ left: across(d.x), top: down(d.y), '--x': d.x }} />;
      })}
    </span>
  );
}

function Row({ paper, i, onGo }) {
  const last = paper.points[paper.points.length - 1];
  const state = !last ? 'none' : last.value >= paper.pass ? 'ok' : 'low';
  const shown = useCountUp(last ? last.value : 0, { delay: 250 + i * 80, ms: 800 });
  const label = last ? `${paper.title}: ${last.value} su ${paper.max}, soglia ${paper.pass}` : `${paper.title}: ancora da provare`;
  return (
    <li className={`pg2-row ${state}`} style={{ '--i': i }}>
      <button type="button" onClick={() => onGo(paper.route)} aria-label={label}>
        <b className="pg2-name">
          {paper.title}
          <En it={paper.title} en={paper.en} />
        </b>
        <Spark points={paper.points} max={paper.max} pass={paper.pass} />
        <span className="pg2-n">
          <span>{last ? Math.round(shown) : '–'}</span>/{paper.max}
        </span>
      </button>
    </li>
  );
}

function Exam({ exam, onGo }) {
  const attempts = (profileOf(readProgress()).attempts || []).filter((a) => a.level === exam.level);
  const papers = exam.papers.map((p) => ({ ...p, points: trendOf(attempts, p) }));
  // One mark for every paper (CILS, PLIDA) is said in the key; CELI's differ.
  const same = papers.every((p) => p.max === papers[0].max && p.pass === papers[0].pass);
  const key = same ? `soglia, ${papers[0].pass} su ${papers[0].max}` : 'soglia';
  const keyEn = same ? `pass mark, ${papers[0].pass} of ${papers[0].max}` : 'pass mark';
  const anySim = papers.some((p) => p.points.some((d) => d.sim));
  return (
    <section className="pg2-exam" aria-label="Verso l’esame">
      <header>
        <h2>
          Verso l’esame
          <En it="Verso l’esame" en="Towards the exam" />
        </h2>
        <small className="pg2-span">
          ultime {WEEKS} settimane
          <En it={`ultime ${WEEKS} settimane`} en={`last ${WEEKS} weeks`} />
        </small>
      </header>
      <ul className="pg2-rows">
        {papers.map((p, i) => (
          <Row key={p.id} paper={p} i={i} onGo={onGo} />
        ))}
      </ul>
      <p className="pg2-key">
        <span className="pg2-key-soglia">
          {key}
          <En it={key} en={keyEn} />
        </span>
        {anySim && (
          <span className="pg2-key-sim">
            simulazione
            <En it="simulazione" en="full test" />
          </span>
        )}
      </p>
    </section>
  );
}

export function ProgressHome({ exam, chip, onGo }) {
  const d = useDays();
  const week = weekOf(d);
  const streak = streakOf(d);
  const anyPractice = (profileOf(readProgress()).attempts || []).length > 0;
  const head = headline(streak, anyPractice);
  const [en] = useEnglish();
  const [go, setGo] = useState(false);
  const raf = useRef(0);
  useEffect(() => {
    raf.current = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)));
    return () => cancelAnimationFrame(raf.current);
  }, []);
  return (
    <div className={`im-page pg2${go ? ' go' : ''}${en ? ' en' : ''}`}>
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
