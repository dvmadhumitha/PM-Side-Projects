/*
 * Costruisci: from words to phrases to whole sentences (Parole tab).
 *
 * The content (src/data/costruisci.json) is written per level: the level sets
 * the grammar and the length. The exam chosen at the start picks the
 * situations: each exam has five, three shared by all (signing up for the
 * exam, the dentist, the heating) and two of its own. Nothing here touches
 * the DOM, so the tests read this file in Node.
 *
 *   parole   choose the right form of a word (the article at A1-A2, the real
 *            word among made-up ones at B1-B2)
 *   frasi    tap the words of a phrase in order; one tile is a trap
 *   intere   the phrase is one solid tile inside a sentence, with one trap;
 *            then answer a question by typing the sentence
 */
import data from '../data/costruisci.json' with { type: 'json' };

export const STAGES = [
  { id: 'parole', title: 'Parole', en: 'Words', round: 6 },
  { id: 'frasi', title: 'Frasi', en: 'Phrases', round: 5 },
  { id: 'intere', title: 'Frasi intere', en: 'Whole sentences', round: 4 },
];
export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s]));
export const SITUATIONS = data.situations;

const LEVELS = Object.keys(data.levels);

// The situations for an exam, in order: the three shared ones, then its own.
export function situationsFor(exam) {
  return data.exams[exam] || data.exams.cils;
}

// Every item of one stage for an exam and level, each tagged with its situation.
export function poolFor(exam, level, stage) {
  const lv = data.levels[LEVELS.includes(level) ? level : 'A2'];
  const key = stage === 'parole' ? 'words' : stage === 'frasi' ? 'phrases' : 'sentences';
  return situationsFor(exam).flatMap((sit) => (lv[sit]?.[key] || []).map((item) => ({ ...item, sit })));
}

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// One round: a few items from the pool, no situation twice in a row where it can be helped.
export function roundFor(exam, level, stage, random = Math.random) {
  const size = STAGE_BY_ID[stage].round;
  return shuffle(poolFor(exam, level, stage), random).slice(0, size);
}

// The three choices of a word, in a random order.
export function wordChoices(item, random = Math.random) {
  return shuffle([item.it, ...item.wrong], random);
}

// Words without the punctuation around them; apostrophes stay ("l'esame").
export function words(text) {
  return text
    .replace(/[.,!?;:«»"]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

// The tiles of a phrase: its words plus the trap, shuffled.
export function phraseTiles(item, random = Math.random) {
  return shuffle([...words(item.it), item.trap], random).map((text, i) => ({ id: i, text }));
}

// The tiles of a sentence: the phrase as one solid tile, the other words, and the trap.
export function sentenceParts(item) {
  const all = words(item.it);
  const phrase = words(item.phrase);
  const lower = all.map((w) => w.toLowerCase());
  const target = phrase.map((w) => w.toLowerCase());
  let at = -1;
  for (let i = 0; i + target.length <= lower.length; i += 1) {
    if (target.every((w, k) => lower[i + k] === w)) {
      at = i;
      break;
    }
  }
  if (at < 0) return all;
  return [...all.slice(0, at), all.slice(at, at + phrase.length).join(' '), ...all.slice(at + phrase.length)];
}

export function sentenceTiles(item, random = Math.random) {
  const parts = sentenceParts(item);
  const phrase = parts.find((p) => p.toLowerCase() === words(item.phrase).join(' ').toLowerCase());
  return shuffle([...parts, item.trap], random).map((text, i) => ({ id: i, text, solid: text === phrase }));
}

// Is the order of the tapped tiles the right one? Case does not count.
export function isRightOrder(answer, item, kind) {
  const target = kind === 'frasi' ? words(item.it) : sentenceParts(item);
  return answer.length === target.length && answer.every((t, i) => t.toLowerCase() === target[i].toLowerCase());
}

/* ---------- the typed answer ---------- */

/* Three verdicts, not two.
 *   right   what you wrote is an accepted answer
 *   near    it is almost that answer: a word out of place, an accent, a slip
 *           that is worth naming but is not a failure
 *   wrong   a different sentence
 * Some questions have no single right answer: "Quando vuoi fare l'esame?" is
 * true in January and in June. Words that are only a free choice (a month, a
 * day, a season, a number) never make an answer wrong; they come back as a
 * note instead. */

const APOSTROPHES = /[’‘`´]/g;
const PUNCTUATION = /[.,!?;:«»"“”()…–—-]/g;
const ACCENTS = /[̀-ͯ]/g;

const tidy = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(APOSTROPHES, "'")
    .replace(PUNCTUATION, ' ')
    // "L' affitto" is "L'affitto": phone keyboards put a space after the mark.
    .replace(/'\s+/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const fold = (text) => text.normalize('NFD').replace(ACCENTS, '');

// Words that stand for a free choice. Swapping one for another in the same
// family changes what you said, not whether it is Italian.
export const CHOICES = [
  ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  ['lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato', 'domenica'],
  ['primavera', 'estate', 'autunno', 'inverno'],
  ['mattina', 'pomeriggio', 'sera', 'notte'],
];

const CHOICE_NOTE = {
  0: ['il mese lo scegli tu', 'the month is yours to pick'],
  1: ['il giorno lo scegli tu', 'the day is yours to pick'],
  2: ['la stagione la scegli tu', 'the season is yours to pick'],
  3: ['il momento lo scegli tu', 'the time of day is yours to pick'],
};

const isNumber = (word) => /^\d+([.,]\d+)?$/.test(word);

// Both words name the same kind of thing, so either one is a fair answer.
// Returns the family's index, or -1.
function sameChoice(a, b) {
  if (a === b) return -1;
  // The same word spelt without its accent (venerdi / venerdì) is a slip, not a choice.
  if (fold(a) === fold(b)) return -1;
  if (isNumber(a) && isNumber(b)) return 9;
  for (let i = 0; i < CHOICES.length; i += 1) {
    const list = CHOICES[i];
    if (list.includes(fold(a)) && list.includes(fold(b))) return i;
  }
  return -1;
}

// Compare word by word, same length. Returns null when they are too far apart:
// more than two differences, or fewer than half the words shared — at which
// point it is a different sentence, not a slip.
function align(typedWords, targetWords) {
  if (typedWords.length !== targetWords.length) return null;
  const swaps = []; // free choices: not mistakes
  const fixes = []; // real differences, worth showing
  for (let i = 0; i < typedWords.length; i += 1) {
    const mine = typedWords[i];
    const theirs = targetWords[i];
    if (mine === theirs) continue;
    const family = sameChoice(mine, theirs);
    if (family >= 0) {
      swaps.push(family);
      continue;
    }
    fixes.push([mine, theirs, fold(mine) === fold(theirs) ? 'accent' : 'word']);
  }
  if (fixes.length > 2) return null;
  if (fixes.length * 2 >= typedWords.length) return null;
  return { swaps, fixes };
}

// One word too many, or one missing: still a slip. Drop each word of the longer
// side in turn and see whether the rest lines up exactly.
function alignOffByOne(typedWords, targetWords) {
  const longer = typedWords.length > targetWords.length ? typedWords : targetWords;
  const shorter = longer === typedWords ? targetWords : typedWords;
  if (longer.length - shorter.length !== 1 || shorter.length < 2) return null;
  for (let i = 0; i < longer.length; i += 1) {
    const without = longer.slice(0, i).concat(longer.slice(i + 1));
    const seen = longer === typedWords ? align(without, shorter) : align(shorter, without);
    if (seen && !seen.fixes.length) {
      const extra = longer === typedWords ? [longer[i], '', 'extra'] : ['', longer[i], 'missing'];
      return { swaps: seen.swaps, fixes: [extra] };
    }
  }
  return null;
}

function compare(typedWords, targetWords) {
  return align(typedWords, targetWords) || alignOffByOne(typedWords, targetWords);
}

export function checkTyped(answer, item) {
  const typed = tidy(answer);
  if (!typed) return { result: 'wrong', model: item.answers[0], fixes: [], notes: [] };

  const mine = typed.split(' ');
  let best = null;

  for (const accepted of item.answers) {
    const target = tidy(accepted);
    if (typed === target) return { result: 'right', model: accepted, fixes: [], notes: [] };

    const seen = compare(mine, target.split(' '));
    if (!seen) continue;
    const score = seen.fixes.length * 10 + seen.swaps.length;
    if (!best || score < best.score) best = { ...seen, score, model: accepted };
  }

  if (!best) return { result: 'wrong', model: item.answers[0], fixes: [], notes: [] };

  const notes = [...new Set(best.swaps)].map((f) => CHOICE_NOTE[f]).filter(Boolean);
  // Only free choices differ: what you wrote is simply true as well.
  if (!best.fixes.length) return { result: 'right', model: best.model, fixes: [], notes };
  // Only an accent is missing: the sentence is right, the spelling is worth a word.
  if (best.fixes.every(([, , kind]) => kind === 'accent')) {
    return { result: 'right', model: best.model, fixes: best.fixes, notes };
  }
  return { result: 'near', model: best.model, fixes: best.fixes, notes };
}

// A short line of samples for the stage card on the hub.
export function sampleFor(exam, level, stage) {
  const own = situationsFor(exam)[3];
  const lv = data.levels[LEVELS.includes(level) ? level : 'A2'][own];
  if (stage === 'parole') return lv.words.map((w) => w.it).join(' · ');
  if (stage === 'frasi') return lv.phrases.map((p) => p.it).join(' · ');
  return lv.sentences[0].it;
}

// The photo of each stage card: the exam's own situation, signing up, the heating.
export function stagePhoto(exam, stage) {
  const sits = situationsFor(exam);
  const sit = stage === 'parole' ? sits[3] : stage === 'frasi' ? sits[0] : sits[4];
  return SITUATIONS[sit].photo;
}

// The record in lv_done (exams/progress.js) for one stage at one exam and level.
export const doneId = (exam, level, stage) => `cos-${exam}-${level}-${stage}`;
