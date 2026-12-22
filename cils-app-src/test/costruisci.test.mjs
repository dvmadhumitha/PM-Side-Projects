// Checks Costruisci (src/data/costruisci.json, src/exams/costruisci.js): every
// exam has five situations that exist, three of them the shared ones; every
// level has every situation with its words, phrases and sentences; a word's
// wrong forms differ from it; a trap is never one of the right words; every
// sentence holds its phrase, builds back from its tiles, and accepts its own
// text when typed; each situation's photo exists.
import { existsSync } from 'node:fs';
import {
  STAGES,
  SITUATIONS,
  checkTyped,
  isRightOrder,
  phraseTiles,
  poolFor,
  roundFor,
  sentenceParts,
  sentenceTiles,
  situationsFor,
  words,
} from '../src/exams/costruisci.js';

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

const SHARED = ['iscrizione', 'dentista', 'riscaldamento'];
const LEVELS = ['A1', 'A2', 'B1', 'B2'];

for (const exam of ['cils', 'celi', 'plida']) {
  const sits = situationsFor(exam);
  check(sits.length === 5, `${exam}: five situations`);
  check(SHARED.every((s, i) => sits[i] === s), `${exam}: starts with the three shared situations`);
  for (const sit of sits) check(SITUATIONS[sit], `${exam}: situation ${sit} exists`);
  for (const level of LEVELS) {
    for (const stage of STAGES) {
      const pool = poolFor(exam, level, stage.id);
      check(pool.length === sits.length * (stage.id === 'parole' ? 3 : 2), `${exam} ${level} ${stage.id}: full pool (${pool.length})`);
      check(roundFor(exam, level, stage.id).length === stage.round, `${exam} ${level} ${stage.id}: a full round`);
    }
  }
}

for (const sit of Object.keys(SITUATIONS)) {
  check(existsSync(new URL(`../../cils-app/img/scenes/${SITUATIONS[sit].photo}.webp`, import.meta.url)), `${sit}: photo ${SITUATIONS[sit].photo}`);
}

const seen = new Set();
for (const level of LEVELS) {
  for (const exam of ['cils', 'celi', 'plida']) {
    for (const w of poolFor(exam, level, 'parole')) {
      if (seen.has(`${level}${w.it}`)) continue;
      seen.add(`${level}${w.it}`);
      check(w.it && w.en && w.wrong.length === 2, `${level} word ${w.it}: complete`);
      check(new Set([w.it, ...w.wrong]).size === 3, `${level} word ${w.it}: three different forms`);
    }
    for (const p of poolFor(exam, level, 'frasi')) {
      check(!words(p.it).some((x) => x.toLowerCase() === p.trap.toLowerCase()), `${level} phrase ${p.it}: trap ${p.trap} is not one of its words`);
      const right = phraseTiles(p).filter((t) => t.text !== p.trap);
      const ordered = words(p.it).map((w) => right.find((t) => t.text === w)?.text);
      check(isRightOrder(ordered, p, 'frasi'), `${level} phrase ${p.it}: builds back from its tiles`);
      check(!isRightOrder([...ordered.slice(0, -1), p.trap], p, 'frasi'), `${level} phrase ${p.it}: the trap is wrong`);
    }
    for (const z of poolFor(exam, level, 'intere')) {
      const parts = sentenceParts(z);
      check(parts.length < words(z.it).length, `${level} sentence ${z.it}: holds its phrase ${z.phrase}`);
      check(!parts.some((x) => x.toLowerCase() === z.trap.toLowerCase()), `${level} sentence ${z.it}: trap ${z.trap} is not one of its parts`);
      const tiles = sentenceTiles(z);
      check(tiles.filter((t) => t.solid).length === 1, `${level} sentence ${z.it}: one solid tile`);
      check(isRightOrder(parts, z, 'intere'), `${level} sentence ${z.it}: builds back`);
      check(z.ask && z.askEn && z.en, `${level} sentence ${z.it}: question and English`);
      for (const a of z.answers) check(checkTyped(a, z).result === 'right', `${level} sentence ${z.it}: accepts "${a}"`);
      const noAccents = z.answers[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (noAccents !== z.answers[0]) check(checkTyped(noAccents, z).result === 'accents', `${level} sentence ${z.it}: accents found`);
      check(checkTyped('non lo so', z).result === 'wrong', `${level} sentence ${z.it}: a wrong answer is wrong`);
    }
  }
}

if (failures) {
  console.error(`costruisci: ${failures} failure(s)`);
  process.exit(1);
}
console.log('costruisci: all checks passed');
