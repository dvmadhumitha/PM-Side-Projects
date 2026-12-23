/*
 * The attempt history kept against each exercise id, with no React in sight so
 * it can be tested on its own. exams/progress.js stores it; the screens read it
 * through the "i tuoi tentativi" sheet.
 *
 * A record is { score, max, ts, tries }. `tries` holds the last ten attempts,
 * newest first. Records saved before the app kept a history have no `tries`:
 * they count as the single attempt they describe.
 */

export const KEEP = 10;

// The record as it should be saved after one more attempt.
export function withTry(was, score, max, at = Date.now()) {
  const now = { score, max, ts: at };
  const before = Array.isArray(was && was.tries) ? was.tries : [];
  return { ...now, tries: [now, ...before].slice(0, KEEP) };
}

// Every attempt at this exercise, newest first.
export function triesOf(rec) {
  if (!rec) return [];
  if (Array.isArray(rec.tries) && rec.tries.length) return rec.tries;
  return typeof rec.score === 'number' ? [{ score: rec.score, max: rec.max, ts: rec.ts }] : [];
}

const share = (t) => (t && t.max ? t.score / t.max : 0);

// The attempt with the highest share right; the earliest of equals, so that
// beating your best takes actually beating it.
export function bestOf(tries) {
  return tries.reduce((best, t) => (best === null || share(t) > share(best) ? t : best), null);
}

// The record left behind by "ricomincia da capo": the history, nothing else.
// null means there is nothing worth keeping and the record should go.
export function restarted(rec) {
  const tries = triesOf(rec);
  return tries.length ? { tries } : null;
}
