// Checks Grammatica's lessons (src/data/lessons.json, src/exams/lessons.js):
// every mark in the text is closed and every colour exists; every situation is
// one Costruisci knows; every question has three different answers, the right
// one first, and the blank in its place; and every exam at every level gets
// cards and a check for each lesson that is meant for it.
import { readFileSync } from 'node:fs';
import { EXAMS } from '../src/exams/catalog.js';
import { cardsFor, COLORS, LESSONS, LEVELS, pickExamples, plain, questionsFor, reached, stepsFor } from '../src/exams/lessons.js';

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
      if (block.type === 'timeline') check(block.points.length && block.points.every(([x, label]) => x >= 0 && x <= 90 && label) && block.now, `${where}: a timeline needs points and now`);
      if (block.type === 'door') check(block.in.length === 2 && block.out.length === 2, `${where}: a door needs what goes in and what stays out`);
      if (block.type === 'agree') {
        check(block.items.length === 4 && block.items.every((item) => item.length === 4), `${where}: four people, each with who, the stem and the ending`);
        if (block.note) marks(block.note, where);
      }
      if (block.type === 'tag') check(/^\d+$/.test(block.euro) && /^\d\d$/.test(block.cents), `${where}: a tag needs euros and two digits of cents`);
      if (block.type === 'say') check(block.parts.length > 1, `${where}: words to join`);
      if (block.type === 'coins') [...block.top, ...block.bottom].forEach(([face, label]) => { check(face, `${where}: a coin needs a face`); marks(label, where); });
      if (block.type === 'build') {
        check(block.show.length === 3 && block.parts.length > 1, `${where}: a big amount needs its digits and its parts`);
        marks(block.result, where);
        check(plain(block.result).replace(/ euro$/, '') === block.parts.join(''), `${where}: the parts must make the word`);
      }
      if (block.type === 'till') {
        check(block.items.length && block.total && block.ask && block.answer && block.answerSay, `${where}: a till needs items, a total and what is said`);
        marks(block.answer, where);
      }
    }
  }
  const asked = new Set();
  for (const q of [...lesson.cards.map((card) => card.try).filter(Boolean), ...lesson.check]) {
    questions += 1;
    const where = `${id}: "${q.q}"`;
    check(q.q.split('___').length === 2, `${where}: needs exactly one blank`);
    check(q.options.length === 3 && new Set(q.options).size === 3, `${where}: needs three different answers`);
    check(q.en && q.why && q.whyEn, `${where}: needs its English, the reason in Italian and the reason in English`);
    check(!/\b(the|is|with|and|of)\b/.test(plain(q.why)), `${where}: the reason should be in Italian: "${q.why}"`);
    marks(q.why, where);
    check(!q.sit || SITS.has(q.sit), `${where}: unknown situation ${q.sit}`);
    check(!q.level || LEVELS.includes(q.level), `${where}: unknown level ${q.level}`);
    check(!asked.has(q.q), `${where}: asked twice in the same lesson`);
    asked.add(q.q);
  }
  // Every card says one thing and then asks about it.
  for (const [k, card] of lesson.cards.entries()) check(card.try, `${id} card ${k + 1} "${card.h}": no question after it`);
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
      // The steps: each card, its question when there is one, then a check of up to five, none twice.
      const { steps } = stepsFor(lesson, exam, level);
      const qs = steps.filter((s) => s.kind !== 'card');
      check(steps[0].kind === 'card', `${exam} ${level} ${id}: should start with a card`);
      check(steps.filter((s) => s.kind === 'check').length <= 5, `${exam} ${level} ${id}: more than five in the check`);
      check(new Set(qs.map((s) => s.q.q)).size === qs.length, `${exam} ${level} ${id}: a question comes twice`);
      check(qs.every((s) => s.options.length === 3 && s.options.includes(s.q.options[0])), `${exam} ${level} ${id}: shuffled options lost the answer`);
      steps.forEach((s, i) => s.kind === 'try' && check(steps[i - 1].kind === 'card', `${exam} ${level} ${id}: a question without its card`));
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
