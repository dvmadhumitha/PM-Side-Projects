/*
 * An optional clock on every exercise. The chip at the top opens a choice:
 *
 *   Tempo d'esame       counts down the time the exam gives for this much work
 *   Cronometro libero   counts up, with no limit
 *   Senza tempo         no clock (as before)
 *
 * Time never blocks an exercise: when it runs out, a calm note says that at the
 * exam you would hand in now, and the exercise carries on. "Usa sempre questa
 * scelta" keeps the choice for every exercise (allora_timer_pref).
 *
 *   useExerciseTimer   the clock of one exercise (TaskScreen, and the drills in app.js)
 *   TimerChip          the chip, with the choice it opens
 *   TimerStrip         the bar while the exam time runs, the note when it is over
 *   useTimerDone       an exercise says it has been checked, so the clock stops
 */
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Sheet from '../screens/Sheet.jsx';

const PREF = 'allora_timer_pref';
const MODES = ['exam', 'free', 'none'];

/*
 * The exam's pace, from CILS's "Istruzioni per lo svolgimento delle prove"
 * (Università per Stranieri di Siena): the minutes of each paper divided by
 * its number of tasks.
 *   Ascolto      30 min for 3 tasks (B1, B2)                       → 10 min a task
 *   Lettura      30 min (A1), 40 min for 3 (A2), 50 min for 3 (B1, B2) → 15, 13, 17
 *   Strutture    40 min for 3 (A2), 1 hour for 4 (B1, B2), about 10–15 items each → 1 min an item
 *   Scrittura    30 min for 2 (A1), 40 min for 2 (A2), 1 h 10 for 2 (B1, B2) → 15, 20, 35
 */
const MINUTES = {
  ascolto: { A1: 10, A2: 10, B1: 10, B2: 10 },
  lettura: { A1: 15, A2: 13, B1: 17, B2: 17 },
  scrittura: { A1: 15, A2: 20, B1: 35, B2: 35 },
};

export function examPace(skill, level = 'A2', items = 1) {
  if (skill === 'strutture' || skill === 'grammatica') return Math.max(1, items) * 60;
  const table = MINUTES[skill];
  return table ? (table[level] || table.A2) * 60 : null;
}

function readPref() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREF) || 'null');
    return MODES.includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

function savePref(mode) {
  try {
    if (mode) localStorage.setItem(PREF, JSON.stringify(mode));
    else localStorage.removeItem(PREF);
  } catch {
    /* storage unavailable: the choice holds for this exercise only */
  }
}

// A countdown shows a second until it has fully gone (12:00, then 11:59); a stopwatch only once it has passed.
const clock = (seconds, countdown = false) => {
  const s = Math.max(0, countdown ? Math.ceil(seconds - 0.001) : Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const minutes = (seconds) => {
  const m = Math.round(seconds / 60);
  return m === 1 ? 'un minuto' : `${m} minuti`;
};

/* ---------- the clock ---------- */

const DoneContext = createContext(null);
export const TimerDoneProvider = DoneContext.Provider;

// Called by an exercise with its "checked" state: the clock stops while it is checked.
export function useTimerDone(done) {
  const setDone = useContext(DoneContext);
  useEffect(() => {
    if (setDone) setDone(Boolean(done));
  }, [setDone, done]);
}

/*
 * seconds   the exam time for this exercise (null: no exam time, only the stopwatch)
 * what      "questo testo", "questi 6 esercizi": said in the choice
 * resetKey  a new exercise in the same frame starts the clock again
 * done      the exercise has been checked: the clock stops (a retry starts it again)
 * enabled   false: no clock at all (a frame without one)
 *
 * The ticking lives in the chip and the bar (useReading), so the exercise
 * itself is not redrawn every half second.
 */
export function useExerciseTimer({ seconds = null, what = 'questo esercizio', resetKey = null, done = false, enabled = true } = {}) {
  const [mode, setMode] = useState(() => {
    const saved = readPref();
    return saved === 'exam' && !seconds ? 'free' : saved || 'none';
  });
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [stoppedAt, setStoppedAt] = useState(null);
  const [noteClosed, setNoteClosed] = useState(false);
  const first = useRef(true);

  const restart = () => {
    setStartedAt(Date.now());
    setStoppedAt(null);
    setNoteClosed(false);
  };

  // A new exercise: the clock starts again, in the same mode.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    restart();
  }, [resetKey]);

  // Checked: stop. Checked no more (Riprova): start again.
  const wasDone = useRef(done);
  useEffect(() => {
    if (done && !wasDone.current) setStoppedAt(Date.now());
    if (!done && wasDone.current) restart();
    wasDone.current = done;
  }, [done]);

  return {
    mode: enabled ? mode : 'none',
    seconds,
    what,
    startedAt,
    stoppedAt,
    noteClosed,
    closeNote: () => setNoteClosed(true),
    start(next, always) {
      setMode(next);
      savePref(always ? next : null);
      restart();
    },
  };
}

// The clock's reading now: time gone, time left, and whether the exam time is over.
function useReading(timer) {
  const running = timer.mode !== 'none' && timer.stoppedAt === null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return undefined;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [running, timer.startedAt]);
  const elapsed = Math.max(0, ((timer.stoppedAt ?? (running ? now : timer.startedAt)) - timer.startedAt) / 1000);
  const remaining = timer.seconds ? Math.max(0, timer.seconds - elapsed) : null;
  return { elapsed, remaining, over: timer.mode === 'exam' && Boolean(timer.seconds) && elapsed >= timer.seconds };
}

/* ---------- what shows ---------- */

function IconTimer() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2.5M9.5 2.5h5" />
    </svg>
  );
}

function TimerChoice({ timer, onClose }) {
  const [choice, setChoice] = useState(timer.mode === 'none' && timer.seconds ? 'exam' : timer.mode);
  const [always, setAlways] = useState(readPref() !== null);
  const options = [
    timer.seconds && {
      id: 'exam',
      title: 'Tempo d’esame',
      note: `${minutes(timer.seconds)} per ${timer.what}, come all’esame`,
    },
    { id: 'free', title: 'Cronometro libero', note: 'Conta quanto ci metti, senza limite' },
    { id: 'none', title: 'Senza tempo', note: 'Nessun cronometro' },
  ].filter(Boolean);
  return (
    <Sheet title="Cronometro" onClose={onClose}>
      <p className="tm-hint">All’esame ogni prova ha un tempo. Qui scegli tu: il tempo non blocca mai l’esercizio.</p>
      <div role="radiogroup" aria-label="Cronometro">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={choice === o.id}
            className={`tm-opt${choice === o.id ? ' on' : ''}`}
            onClick={() => setChoice(o.id)}
          >
            <b>{o.title}</b>
            <small>{o.note}</small>
          </button>
        ))}
      </div>
      <label className="tm-remember">
        <input type="checkbox" checked={always} onChange={(e) => setAlways(e.target.checked)} />
        <i aria-hidden="true" />
        Usa sempre questa scelta
      </label>
      <button
        type="button"
        className="im-btn primary tm-start"
        onClick={() => {
          timer.start(choice, always);
          window.history.back();
        }}
      >
        {choice === 'none' ? 'Fatto' : 'Inizia'}
      </button>
    </Sheet>
  );
}

export function TimerChip({ timer }) {
  const [open, setOpen] = useState(false);
  const { elapsed, remaining, over } = useReading(timer);
  let label = timer.seconds ? 'Tempo d’esame' : 'Cronometro';
  let state = '';
  let spoken = 'Cronometro spento';
  if (timer.mode === 'exam' && timer.seconds) {
    label = clock(remaining, true);
    state = over ? ' warn' : ' on';
    spoken = over ? 'Tempo d’esame scaduto' : `Tempo d’esame: restano ${label}`;
  } else if (timer.mode === 'free') {
    label = clock(elapsed);
    state = ' on';
    spoken = `Cronometro: ${label}`;
  }
  return (
    <>
      <button type="button" className={`tm-chip${state}`} onClick={() => setOpen(true)} aria-label={`${spoken}. Cambia`}>
        <IconTimer />
        <span aria-hidden="true">{label}</span>
      </button>
      {open && <TimerChoice timer={timer} onClose={() => setOpen(false)} />}
    </>
  );
}

export function TimerStrip({ timer }) {
  const { remaining, over } = useReading(timer);
  if (timer.mode !== 'exam' || !timer.seconds) return null;
  if (over) {
    if (timer.noteClosed) return null;
    return (
      <div className="tm-banner" role="status">
        <b>Tempo scaduto</b>
        <span>All’esame consegneresti ora. Qui puoi finire con calma.</span>
        <button type="button" onClick={timer.closeNote}>
          OK
        </button>
      </div>
    );
  }
  const left = remaining / timer.seconds;
  return (
    <div className={`tm-bar${left < 0.2 ? ' warn' : ''}`} aria-hidden="true">
      <i style={{ width: `${left * 100}%` }} />
    </div>
  );
}
