/*
 * The exercise left half done, for Oggi's "Riprendi" card: which one, where it
 * lives, how far you got and your answers so far. One at a time, kept on the
 * device; finishing the exercise clears it.
 *
 * Opening it again goes through openRequest(): the screen that lists the
 * exercise opens it as soon as it shows.
 */
import { useEffect, useState } from 'react';

const KEY = 'allora_resume';
const OPEN_KEY = 'allora_open';
const EVENT = 'allora-resume-change';

export function readResume() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

export function saveResume(entry) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...entry, ts: Date.now() }));
  } catch {
    /* no storage: nothing to resume, the exercise still works */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearResume(id) {
  const saved = readResume();
  if (saved && id && saved.id !== id) return;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* fine */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useResume() {
  const [entry, setEntry] = useState(readResume);
  useEffect(() => {
    const sync = () => setEntry(readResume());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return entry;
}

// Ask the next list that holds this exercise to open it.
export function openRequest(id) {
  try {
    sessionStorage.setItem(OPEN_KEY, id);
  } catch {
    /* fine: the list opens normally */
  }
}

// The index of the requested exercise in `items`, once; -1 when none.
export function takeOpenRequest(items) {
  let id = null;
  try {
    id = sessionStorage.getItem(OPEN_KEY);
  } catch {
    return -1;
  }
  const index = id ? items.findIndex((item) => item.id === id) : -1;
  if (index !== -1) {
    try {
      sessionStorage.removeItem(OPEN_KEY);
    } catch {
      /* fine */
    }
  }
  return index;
}
