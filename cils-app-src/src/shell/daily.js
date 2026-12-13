/*
 * Day by day, on this phone: minutes of practice (allora_days = { '2026-12-13': 12.5, … }).
 *
 * The clock ticks every 15 seconds while the app is on screen and in use (a touch,
 * a key or a scroll in the last two minutes), so time left open on the table does
 * not count. Only the last 120 days are kept.
 *
 * Days from before the clock existed have finished exercises but no minutes:
 * those count as 3 minutes per exercise, so an old week is not shown empty.
 */
import { useEffect, useState } from 'react';
import { Dt as readProgress, kt as profileOf } from '../app.js';

const KEY = 'allora_days';
const EVENT = 'allora-days-change';
const TICK_MS = 15000;
const IDLE_MS = 120000;
const KEEP_DAYS = 120;
const MIN_PER_EXERCISE = 3;

// The daily cup: "Un caffè e dieci minuti di italiano?"
export const GOAL_MIN = 10;

export const dayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function readDays() {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}');
    return all && typeof all === 'object' ? all : {};
  } catch {
    return {};
  }
}

function addMinutes(minutes) {
  const all = readDays();
  const key = dayKey();
  all[key] = Math.round(((all[key] || 0) + minutes) * 100) / 100;
  const cut = dayKey(new Date(Date.now() - KEEP_DAYS * 86400000));
  for (const k of Object.keys(all)) if (k < cut) delete all[k];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(EVENT));
}

let started = false;

// Called once when the app opens.
export function startDayClock() {
  if (started || typeof window === 'undefined') return;
  started = true;
  let last = Date.now();
  const touch = () => {
    last = Date.now();
  };
  for (const type of ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll']) {
    window.addEventListener(type, touch, { passive: true, capture: true });
  }
  setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - last < IDLE_MS) addMinutes(TICK_MS / 60000);
  }, TICK_MS);
}

// Every finished exercise, of any exam and level, by day.
function exercisesByDay() {
  const by = {};
  for (const a of profileOf(readProgress()).attempts || []) {
    const key = dayKey(new Date(a.ts));
    by[key] = (by[key] || 0) + 1;
  }
  return by;
}

// { minutes(key), exercises(key) } for any day, kept up to date while the app is open.
export function useDays() {
  const [state, setState] = useState(() => ({ days: readDays(), ex: exercisesByDay() }));
  useEffect(() => {
    const sync = () => setState({ days: readDays(), ex: exercisesByDay() });
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  const { days, ex } = state;
  const clockFrom = Object.keys(days).sort()[0] || dayKey();
  return {
    exercises: (key) => ex[key] || 0,
    minutes: (key) => (key < clockFrom ? (ex[key] || 0) * MIN_PER_EXERCISE : days[key] || 0),
  };
}

const practised = (d, key) => d.minutes(key) >= 1 || d.exercises(key) > 0;

// Days in a row with some practice, up to today (or yesterday, if today has not started yet).
export function streakOf(d, now = new Date()) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!practised(d, dayKey(day))) day.setDate(day.getDate() - 1);
  let n = 0;
  while (practised(d, dayKey(day)) && n < 1000) {
    n += 1;
    day.setDate(day.getDate() - 1);
  }
  return n;
}

const INITIALS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const NAMES = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];

// This week, Monday first.
export function weekOf(d, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return INITIALS.map((initial, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    const key = dayKey(date);
    return {
      key,
      initial,
      name: `${NAMES[i]} ${date.getDate()}`,
      today: key === dayKey(today),
      future: date > today,
      minutes: d.minutes(key),
      exercises: d.exercises(key),
    };
  });
}
