/*
 * Progressi, "Verso l'esame": how each paper has gone over the last three weeks,
 * in the exam's own points (9 of 12 for CILS A2, 21 of 30 for PLIDA).
 *
 *   a point     one day's exercises on that paper, averaged; a full test (the
 *               simulation or a practice test, tagged "simulazione") is a point
 *               of its own
 *   the line    the points in order, evenly spaced; the last one is where it stands
 *
 * Results that only say a task was done (out of 1: a text in the word range, a
 * speaking task said aloud) have no marks, so they are not points.
 */

export const WINDOW_DAYS = 21;
export const SIM_TAG = 'simulazione';

const DAY = 24 * 60 * 60 * 1000;

const dayOf = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const windowStart = (now) => {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime() - (WINDOW_DAYS - 1) * DAY;
};

// The points of one paper: [{ value, sim }], oldest first, value in the paper's points.
export function trendOf(attempts, { sections, max }, now = Date.now()) {
  const from = windowStart(now);
  const mine = attempts
    .filter((a) => a && sections.includes(a.section) && a.max > 1 && typeof a.score === 'number' && a.ts >= from)
    .sort((a, b) => a.ts - b.ts);
  const points = [];
  const days = new Map();
  for (const a of mine) {
    const ratio = Math.min(1, Math.max(0, a.score / a.max));
    if ((a.tags || []).includes(SIM_TAG)) {
      points.push({ sum: ratio, n: 1, sim: true });
      continue;
    }
    const key = dayOf(a.ts);
    let day = days.get(key);
    if (!day) {
      day = { sum: 0, n: 0, sim: false };
      days.set(key, day);
      points.push(day);
    }
    day.sum += ratio;
    day.n += 1;
  }
  return points.map((p) => ({ value: Math.round((p.sum / p.n) * max), sim: p.sim }));
}

// Where each point sits in the line's box, both from 0 to 1 (y from the top).
export function placed(points, max) {
  const n = points.length;
  return points.map((p, i) => ({ ...p, x: n === 1 ? 1 : i / (n - 1), y: 1 - p.value / max }));
}
