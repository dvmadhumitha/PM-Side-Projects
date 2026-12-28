/*
 * The attempt history kept against each exercise id, with no React in sight so
 * it can be tested on its own. exams/progress.js stores it; the screens read it
 * through the "i tuoi tentativi" sheet.
 *
 * A record is { score, max, ts, tries, since }. `tries` holds the last ten
 * attempts, newest first. Records saved before the app kept a history have no
 * `tries`: they count as the single attempt they describe. `since` is when
 * "ricomincia da capo" was last pressed: rings, progress lines and "fatto"
 * count only the attempts after it, while the sheet keeps showing them all.
 */

export const KEEP = 10;

// The record as it should be saved after one more attempt. A record saved
// before histories existed brings its one attempt along, and the mark left by
// "ricomincia da capo" stays.
export function withTry(was, score, max, at = Date.now()) {
  const now = { score, max, ts: at };
  const rec = { ...now, tries: [now, ...triesOf(was)].slice(0, KEEP) };
  if (was && was.since) rec.since = was.since;
  return rec;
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

// The record left behind by "ricomincia da capo": the history, and when it
// started again, so that rings and lines count only what came after.
// null means there is nothing worth keeping and the record should go.
export function restarted(rec, at = Date.now()) {
  const tries = triesOf(rec);
  return tries.length ? { tries, since: at } : null;
}

// The attempts since the last fresh start (all of them if there was none).
export function currentTries(rec) {
  const tries = triesOf(rec);
  return rec && rec.since ? tries.filter((t) => t.ts >= rec.since) : tries;
}

// The share right of one attempt, 0 to 1.
export const shareOf = (t) => (t && t.max ? Math.min(1, t.score / t.max) : 0);

// What a ring or a progress line shows: the best attempt since the last fresh
// start, or null when there is none.
export const bestNow = (rec) => bestOf(currentTries(rec));

// Done at least once since the last fresh start.
export const finished = (rec) => currentTries(rec).length > 0;
