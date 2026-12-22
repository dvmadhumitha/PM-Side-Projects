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

const tidy = (text) =>
  text
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/[.,!?;:«»"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const fold = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// right: as written; accents: right but for accents (the fixes come back);
// wrong: show the model answer.
export function checkTyped(answer, item) {
  const typed = tidy(answer);
  if (!typed) return { result: 'wrong', model: item.answers[0] };
  for (const accepted of item.answers) {
    const target = tidy(accepted);
    if (typed === target) return { result: 'right', model: accepted };
    if (fold(typed) === fold(target)) {
      const a = typed.split(' ');
      const b = target.split(' ');
      const fixes = a.map((w, i) => (w !== b[i] ? [w, b[i]] : null)).filter(Boolean);
      return { result: 'accents', model: accepted, fixes };
    }
  }
  return { result: 'wrong', model: item.answers[0] };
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
