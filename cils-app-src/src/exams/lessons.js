/*
 * The pure part of Grammatica's lessons (data/lessons.json, screens/Lesson.jsx):
 * levels, colours, what each exam and level sees, and the marks in the text.
 * Kept apart from the screen so that the tests can read it in Node.
 */
import LESSONS from '../data/lessons.json' with { type: 'json' };
import { shuffle, situationsFor } from './costruisci.js';

export { LESSONS };

export const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const rank = (level) => (level ? LEVELS.indexOf(level) : 0);
// Whether something marked with `level` is for a learner at `mine`.
export const reached = (level, mine) => rank(level) <= rank(mine || 'B2');

export const COLORS = {
  // prepositions
  di: '#7b4f8e',
  a: '#1e6b4f',
  da: '#a6452a',
  in: '#2f6690',
  su: '#8d6a1c',
  // tenses and moods
  trap: '#5e4a2a',
  imp: '#8d6a1c',
  pp: '#a6452a',
  pres: '#1e6b4f',
  ger: '#2e8a63',
  fut: '#2f6690',
  cond: '#7b4f8e',
  cong: '#b0567a',
  imper: '#c0632b',
  // pronouns
  dir: '#2f6690',
  ind: '#a6452a',
  rif: '#1e6b4f',
  ci: '#8d6a1c',
  comb: '#7b4f8e',
  // prices
  eur: '#1e6b4f',
  cent: '#c9603a',
  mila: '#a07a2e',
};

export const TOKEN = /\[\[([a-z]+)\|([^\]]+)\]\]|\*\*([^*]+)\*\*|~~([^~]+)~~|\*([^*]+)\*/g;

// The text without its marks: what is read aloud, and what the tests compare.
export const plain = (text) => text.replace(TOKEN, (m, k, colored, bold, struck, italic) => colored || bold || struck || italic);

// What each exam and level sees.

const SHARED = ['iscrizione', 'dentista', 'riscaldamento'];

// Up to `n` examples: no situation, or one this exam practises; the exam's own situations first.
export function pickExamples(ex, exam, n = 2) {
  const mine = new Set(situationsFor(exam));
  const fits = ex.filter((e) => !e.sit || mine.has(e.sit));
  const own = fits.filter((e) => e.sit && !SHARED.includes(e.sit));
  const rest = fits.filter((e) => !own.includes(e));
  return [...own.slice(0, 1), ...rest, ...own.slice(1)].slice(0, n);
}

export const cardsFor = (lesson, level) => lesson.cards.filter((card) => reached(card.level, level));

export function questionsFor(lesson, exam, level) {
  const mine = new Set(situationsFor(exam));
  return lesson.check.filter((q) => reached(q.level, level) && (!q.sit || mine.has(q.sit)));
}


/*
 * The steps of a lesson for one exam and level: each card, then its question
 * ("Prova") when the card has one for this level and exam, then a check of up
 * to `size` questions. Options are shuffled here once, so a question looked at
 * again shows them in the same order. `from` opens on a later card: `start` is
 * where that card sits among the steps.
 */
export function stepsFor(lesson, exam, level, { from = 0, size = 5, random = Math.random } = {}) {
  const mine = new Set(situationsFor(exam));
  const fits = (q) => reached(q.level, level) && (!q.sit || mine.has(q.sit));
  const cards = cardsFor(lesson, level);
  const first = Math.min(Math.max(0, from), Math.max(0, cards.length - 1));
  const steps = [];
  let start = 0;
  cards.forEach((card, n) => {
    if (n === first) start = steps.length;
    steps.push({ kind: 'card', card, n });
    if (card.try && fits(card.try)) steps.push({ kind: 'try', q: card.try, options: shuffle(card.try.options, random) });
  });
  for (const q of shuffle(questionsFor(lesson, exam, level), random).slice(0, size)) {
    steps.push({ kind: 'check', q, options: shuffle(q.options, random) });
  }
  return { steps, start };
}
