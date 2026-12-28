/*
 * What has been done in the level banks (src/data/level-*.json).
 * One record per exercise id: { score, max, ts }, plus `tries`: the last ten
 * attempts, newest first. Older records have no `tries`; they still read fine,
 * and grow one the next time the exercise is finished.
 * Kept apart from the CILS A2 progress report, which has its own storage and
 * its own scoring.
 */
import { useEffect, useState } from 'react';
import { bestNow, bestOf, finished, restarted, shareOf, triesOf, withTry } from './tries.js';

export { bestNow, finished, shareOf };

const KEY = 'lv_done';
const EVENT = 'lv-done-change';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function save(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable: the exercise still works, it is just not remembered */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function markDone(id, score, max) {
  const all = read();
  all[id] = withTry(all[id], score, max);
  save(all);
}

export const triesFor = (done, id) => triesOf((done || {})[id]);
export const bestTry = bestOf;

/* Start this exercise again as if it were new: the progress ring empties and
 * the hub stops offering to resume. The attempts are kept — that is the
 * whole point of having them. */
export function restart(id) {
  const all = read();
  if (!all[id]) return;
  const left = restarted(all[id]);
  if (left) all[id] = left;
  else delete all[id];
  save(all);
}

// The saved records, kept up to date while the app is open.
export function useDone() {
  const [done, setDone] = useState(read);
  useEffect(() => {
    const sync = () => setDone(read());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return done;
}
