/*
 * Costruisci (screens/Costruisci.jsx): every sentence is built in three steps,
 * words into a phrase, the phrase into a sentence, then a new sentence typed.
 * This file checks the answers, on the phone, with nothing sent anywhere:
 *
 *   norm        lower case, one kind of apostrophe, no punctuation, single spaces
 *   accepted    every right version of a step: its sentence and its others
 *               ("also"), with the learner's name and both endings (arrivato/a)
 *   checkAnswer right, right but for accents, or wrong with the nearest right
 *               version and the words to change (diffWords)
 *   tilesFor    a tapping step's tiles: its words, the phrase as one tile, the trap
 *
 * A typed sentence that matches none of the right versions can still be right
 * in other words: the screen then asks the AI examiner, when it is online.
 */

const APOSTROPHES = /[’‘`´]/g;
const PUNCTUATION = /[.,!?;:«»"“”()…–—-]/g;
const ACCENTS = /[\u0300-\u036f]/g;
// The same ending marks as the Frasi tenses (screens/Tempi.jsx): arrivato/a.
const ENDING = /([A-Za-zàèéìòù]+)o\/a\b/g;
const HAS_ENDING = /[A-Za-zàèéìòù]+o\/a\b/;
const SUBJECTS = ['io', 'tu', 'lui', 'lei', 'noi', 'voi', 'loro'];

export function norm(text) {
  return String(text || '')
    .replace(APOSTROPHES, "'")
    .replace(PUNCTUATION, ' ')
    .replace(/' +/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export const fold = (text) => norm(text).normalize('NFD').replace(ACCENTS, '');

// "arrivato/a" for the learner: arrivata ('f', as everywhere in the app) or arrivato ('m').
export const withEnding = (text, who) => String(text).replace(ENDING, (_, stem) => `${stem}${who === 'm' ? 'o' : 'a'}`);

export const withName = (text, name) => String(text).replace(/\{nome\}/g, name || 'Priya');

// What the learner sees: their name, their ending.
export const shown = (text, { who = 'f', name } = {}) => withEnding(withName(text, name), who);

// Every right version of a step, as written (both endings, the learner's name).
export function accepted(step, { name } = {}) {
  const all = [step.it, ...(step.also || [])].map((text) => withName(text, name));
  const both = all.flatMap((text) => (HAS_ENDING.test(text) ? [withEnding(text, 'f'), withEnding(text, 'm')] : [text]));
  return [...new Set(both)];
}

// A subject pronoun at the start is never wrong in Italian, only unneeded: "Io vorrei…".
function withoutSubject(normed) {
  const [first, ...rest] = normed.split(' ');
  return SUBJECTS.includes(first) && rest.length ? rest.join(' ') : normed;
}

const words = (text) => norm(text).split(' ').filter(Boolean);

// How many words to change, put or take away to turn one sentence into the other.
function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const kept = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = kept;
    }
  }
  return row[b.length];
}

/*
 * The learner's sentence against a right one, word by word: what stays, what
 * goes (cut), what comes in its place (put). The learner's own words are kept
 * as they typed them; a word put in is shown as the right sentence has it.
 */
export function diffWords(mine, right) {
  const mineRaw = String(mine)
    .trim()
    .split(/\s+/)
    .filter((word) => norm(word));
  const rightRaw = String(right)
    .replace(APOSTROPHES, '’')
    .split(/\s+/)
    .map((word) => word.replace(/^[.,!?;:«»"“”()…]+|[.,!?;:«»"“”()…]+$/g, ''))
    .filter((word) => norm(word));
  const a = mineRaw.map(norm);
  const b = rightRaw.map(norm);
  // Longest common run of words, then walk it.
  const lcs = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      ops.push({ keep: mineRaw[i] });
      i += 1;
      j += 1;
    } else if (j < b.length && (i >= a.length || lcs[i][j + 1] >= lcs[i + 1][j])) {
      ops.push({ put: rightRaw[j] });
      j += 1;
    } else {
      ops.push({ cut: mineRaw[i] });
      i += 1;
    }
  }
  // Words taken away and put in side by side are one change: "prenduto → preso".
  const merged = [];
  for (const op of ops) {
    const last = merged[merged.length - 1];
    if ('keep' in op || !last || 'keep' in last) {
      merged.push({ ...op });
      continue;
    }
    if (op.cut) last.cut = last.cut ? `${last.cut} ${op.cut}` : op.cut;
    if (op.put) last.put = last.put ? `${last.put} ${op.put}` : op.put;
  }
  return merged;
}

/*
 * Is it right?
 *   { ok: true, against }                      one of the right versions
 *   { ok: true, accents: true, against, diff } right but for accents (è, più…)
 *   { ok: false, against, diff }               wrong: the nearest right version
 * With { exact: true } (tapped tiles) accents count like any other letter.
 */
export function checkAnswer(text, step, options = {}) {
  const versions = accepted(step, options);
  const mine = norm(text);
  const bare = withoutSubject(mine);
  for (const version of versions) {
    const right = norm(version);
    if (mine === right || bare === right) return { ok: true, against: version };
  }
  // Tapped tiles are exact: choosing e for è is the very mistake the trap is for.
  for (const version of options.exact ? [] : versions) {
    const right = fold(version);
    if (fold(mine) === right || fold(bare) === right) return { ok: true, accents: true, against: version, diff: diffWords(text, version) };
  }
  const mineWords = words(text);
  let best = versions[0];
  let bestDistance = Infinity;
  for (const version of versions) {
    const d = distance(mineWords, words(version));
    if (d < bestDistance) {
      best = version;
      bestDistance = d;
    }
  }
  return { ok: false, against: best, diff: diffWords(text, best) };
}

// A tapping step's tiles, in their right order: the phrase is one tile ("@"), then the trap.
export function tilesFor(ladder, kind, options = {}) {
  const step = ladder[kind];
  const tiles = step.tiles.map((word, k) =>
    word === '@' ? { id: `b${k}`, text: shown(ladder.phrase.it, options), brick: true } : { id: `w${k}`, text: shown(word, options) },
  );
  return [...tiles, { id: 't', text: shown(step.trap, options), trap: true }];
}

// The tiles shuffled, never left in the order of the answer.
export function shuffled(tiles, random = Math.random) {
  const answer = tiles.filter((t) => !t.trap).map((t) => t.id).join(' ');
  let list = tiles;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    list = [...tiles];
    for (let k = list.length - 1; k > 0; k -= 1) {
      const pick = Math.floor(random() * (k + 1));
      [list[k], list[pick]] = [list[pick], list[k]];
    }
    const start = list
      .filter((t) => !t.trap)
      .map((t) => t.id)
      .join(' ');
    if (start !== answer) return list;
  }
  return list;
}

// The words of a ladder's three steps, one after another, as the exercise plays them.
export const STEPS = ['phrase', 'sentence', 'own'];
