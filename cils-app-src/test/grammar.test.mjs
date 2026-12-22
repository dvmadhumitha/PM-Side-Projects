// Checks Grammatica's map (src/data/grammar-map.js): every exercise set and every
// translation set appears exactly once, every rule exists with its starting
// card, every lesson exists with its starting card, and every card has a photo,
// three cards per segment, six rows at most.
import { existsSync, readFileSync } from 'node:fs';
import { GRAMMAR_SEGMENTS } from '../src/data/grammar-map.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));
const sets = read('grammar-exercises.json').map((set) => set.id);
const translations = read('translation-sets.json').map((set) => set.id);
const rules = read('grammar-rules.json');
const lessons = read('lessons.json');

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

const usedSets = [];
const usedTranslations = [];
for (const segment of GRAMMAR_SEGMENTS) {
  check(segment.cards.length === 3, `${segment.id}: three cards, not ${segment.cards.length}`);
  for (const card of segment.cards) {
    check(card.rows.length >= 2 && card.rows.length <= 6, `${card.id}: 2 to 6 rows, not ${card.rows.length}`);
    check(existsSync(new URL(`../../cils-app/img/scenes/${card.photo}.webp`, import.meta.url)), `${card.id}: photo ${card.photo} missing`);
    for (const row of card.rows) {
      if (row.translation) {
        usedTranslations.push(row.translation);
        check(translations.includes(row.translation), `${row.title}: no translation set ${row.translation}`);
        continue;
      }
      check((row.sets && row.sets.length > 0) || row.lesson, `${row.title}: no exercise sets and no lesson`);
      if (row.lesson) {
        const lesson = lessons[row.lesson];
        check(Boolean(lesson), `${row.title}: no lesson ${row.lesson}`);
        if (lesson) check((row.from || 0) < lesson.cards.length, `${row.title}: lesson ${row.lesson} has no card ${row.from}`);
      }
      for (const id of row.sets || []) {
        usedSets.push(id);
        check(sets.includes(id), `${row.title}: no exercise set ${id}`);
      }
      if (row.rule) {
        const rule = rules[row.rule];
        check(Boolean(rule), `${row.title}: no rule ${row.rule}`);
        if (rule) check((row.from || 0) < rule.cards.length, `${row.title}: rule ${row.rule} has no card ${row.from}`);
      }
    }
  }
}
for (const id of sets) check(usedSets.filter((x) => x === id).length === 1, `exercise set ${id} appears ${usedSets.filter((x) => x === id).length} times`);
for (const id of translations)
  check(usedTranslations.filter((x) => x === id).length === 1, `translation set ${id} appears ${usedTranslations.filter((x) => x === id).length} times`);

// Every rule card has a title and something to show; highlights come in pairs.
for (const [id, rule] of Object.entries(rules)) {
  for (const [k, card] of rule.cards.entries()) {
    check(card.title && (card.rows || card.table || card.formula), `${id} card ${k + 1}: needs a title and content`);
    const texts = [card.formula, card.note, ...(card.rows || []).map((row) => row.it), ...(card.table ? card.table.rows.flat() : [])].filter(Boolean);
    for (const text of texts) check(text.split('**').length % 2 === 1, `${id} card ${k + 1}: unpaired ** in "${text}"`);
  }
}

const cards = GRAMMAR_SEGMENTS.reduce((n, s) => n + s.cards.length, 0);
const ruleCards = Object.values(rules).reduce((n, r) => n + r.cards.length, 0);
if (failures) {
  console.error(`grammar: ${failures} problem(s)`);
  process.exit(1);
}
console.log(`  ok  grammar: ${cards} cards, ${usedSets.length} exercise sets, ${usedTranslations.length} translation sets, ${ruleCards} rule cards`);
