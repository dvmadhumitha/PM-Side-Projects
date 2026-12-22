// Checks Grammatica's lessons (src/data/lessons.json, src/exams/lessons.js):
// every mark in the text is closed and every colour exists; every situation is
// one Costruisci knows; every question has three different answers, the right
// one first, and the blank in its place; and every exam at every level gets
// cards and a check for each lesson that is meant for it.
import { readFileSync } from 'node:fs';
import { EXAMS } from '../src/exams/catalog.js';
import { cardsFor, COLORS, LESSONS, LEVELS, pickExamples, plain, questionsFor, reached } from '../src/exams/lessons.js';

const cos = JSON.parse(readFileSync(new URL('../src/data/costruisci.json', import.meta.url), 'utf8'));
const SITS = new Set(Object.keys(cos.situations));
const exams = Object.keys(cos.exams);

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

// Marks: [[key|…]] with a known key; ** and ~~ in pairs; no stray brackets once plain.
const marks = (text, where) => {
  for (const m of text.matchAll(/\[\[([a-z]+)\|/g)) check(COLORS[m[1]], `${where}: no colour "${m[1]}"`);
  const flat = plain(text);
  check(!/\[\[|\]\]|\*\*|~~/.test(flat), `${where}: unclosed mark in "${text}"`);
};

let questions = 0;
let examples = 0;
for (const [id, lesson] of Object.entries(LESSONS)) {
  check(lesson.title && lesson.en && COLORS[lesson.key], `${id}: needs a title, its English and a colour`);
  check(lesson.cards.length > 0 && lesson.check.length >= 2, `${id}: needs cards and at least two questions`);
  for (const [k, card] of lesson.cards.entries()) {
    const where = `${id} card ${k + 1}`;
    check(card.h && card.en, `${where}: needs a title and its English`);
    check(!card.sub || card.subEn, `${where}: the line under the title needs its English`);
    check(card.blocks.length || card.ex.length, `${where}: nothing to show`);
    check(!card.level || LEVELS.includes(card.level), `${where}: unknown level ${card.level}`);
    for (const text of [card.sub || '', ...card.ex.map((e) => e.it)]) marks(text, where);
    for (const e of card.ex) {
      examples += 1;
      check(e.en, `${where}: "${e.it}" needs its English`);
      check(!e.sit || SITS.has(e.sit), `${where}: unknown situation ${e.sit}`);
    }
    for (const block of card.blocks) {
      if (block.type === 'join') marks(block.result, where);
      if (block.type === 'analogy') {
        marks(block.it, where);
        check(block.en, `${where}: the picture line needs its English`);
      }
      if (block.type === 'pairs') block.rows.forEach((row) => marks(row[1], where));
      if (block.type === 'compare') block.items.forEach((item) => marks(item.it, where));
      if (block.type === 'table') block.rows.forEach((row) => check(row.cells.length === block.head.length, `${where}: row ${row.p} has ${row.cells.length} cells`));
    }
  }
  for (const q of lesson.check) {
    questions += 1;
    const where = `${id}: "${q.q}"`;
    check(q.q.split('___').length === 2, `${where}: needs exactly one blank`);
    check(q.options.length === 3 && new Set(q.options).size === 3, `${where}: needs three different answers`);
    check(q.en && q.why, `${where}: needs its English and the reason`);
    check(!q.sit || SITS.has(q.sit), `${where}: unknown situation ${q.sit}`);
    check(!q.level || LEVELS.includes(q.level), `${where}: unknown level ${q.level}`);
  }
}

// Every exam at every level: each lesson meant for that level has cards, at
// least two questions it can practise, and examples from its own situations.
let views = 0;
for (const exam of exams) {
  for (const level of LEVELS) {
    for (const [id, lesson] of Object.entries(LESSONS)) {
      if (!reached(lesson.level, level)) continue;
      views += 1;
      const cards = cardsFor(lesson, level);
      check(cards.length > 0, `${exam} ${level} ${id}: no cards`);
      check(questionsFor(lesson, exam, level).length >= 2, `${exam} ${level} ${id}: fewer than two questions`);
      for (const card of cards) {
        const ex = pickExamples(card.ex, exam);
        if (card.ex.length) check(ex.length > 0, `${exam} ${level} ${id} "${card.h}": no example for this exam`);
        const mine = new Set(cos.exams[exam]);
        for (const e of ex) check(!e.sit || mine.has(e.sit), `${exam} ${level} ${id}: example from another exam's situation`);
      }
    }
  }
}
check(exams.every((e) => EXAMS.some((x) => x.id === e) || EXAMS[e]), 'costruisci.json names an exam the catalog does not know');

if (failures) {
  console.error(`lessons: ${failures} problem(s)`);
  process.exit(1);
}
console.log(`lessons: ${Object.keys(LESSONS).length} lessons, ${examples} examples, ${questions} questions, ${views} exam and level views checked`);
