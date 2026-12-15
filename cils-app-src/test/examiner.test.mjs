// Checks what the AI examiners are told (src/exams/examiner.js and the prompts in
// src/app.js): every exam and level gets its own name and level, every level has
// its standard and its way of speaking, and no prompt is fixed to CILS A2 any more.
import { readFileSync } from 'node:fs';
import { EXAMS, LEVELS } from '../src/exams/catalog.js';
import { LEVEL_SPEECH, LEVEL_STANDARD, examinerFor } from '../src/exams/examiner.js';

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

const names = [];
for (const exam of EXAMS) {
  for (const level of LEVELS) {
    if (!exam.levels[level]) continue;
    const x = examinerFor({ exam: exam.id, level });
    const at = `${exam.id} ${level}`;
    check(x.level === level, `${at}: level ${x.level}`);
    check(x.name.includes(level) && x.name.startsWith(exam.name), `${at}: the examiner's name "${x.name}"`);
    check(!x.base.includes('·') && !x.name.includes('·'), `${at}: "${x.name}" keeps the catalog's dot`);
    check(x.module === (exam.id === 'cils' && level === 'A2' ? 'integrazione' : ''), `${at}: module "${x.module}"`);
    names.push(x.name);
  }
}
check(names.length === 12, `${names.length} exams and levels, not 12`);
check(new Set(names).size === names.length, 'two exams and levels share a name');
for (const level of LEVELS) {
  check(LEVEL_STANDARD[level] && LEVEL_STANDARD[level].startsWith(`${level} is`), `${level}: no standard`);
  check(LEVEL_SPEECH[level] && LEVEL_SPEECH[level].startsWith(`Livello ${level}:`), `${level}: no way of speaking`);
}
// a saved choice that doesn't exist falls back to the catalog's default
check(examinerFor({ exam: 'nope', level: 'C2' }).name === 'CILS A2', 'an unknown choice does not fall back to CILS A2');

const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
// the phrases that fixed every prompt to CILS A2
const FIXED = ['You are a CILS A2', "esame orale CILS A2", 'CEFR A2', 'livello A2 QCER', 'natural A2', 'natural, correct A2', 'minor A2 slips', 'range for A2', 'expected at A2', 'pass the A2 oral', '(CILS A2 level)', 'an A2 level>'];
for (const phrase of FIXED) check(!app.includes(phrase), `a prompt still says "${phrase}"`);
const named = (who) => new RegExp(`You are a \\$\\{examinerName\\((?:examNow\\(\\)|x)\\)\\} ${who}`).test(app);
for (const who of ['writing examiner', 'oral examiner\\. The learner', 'oral examiner\\. Below']) {
  check(named(who), `the "${who.replace(/\\/g, '')}" prompt doesn't name the chosen exam`);
}
check(app.includes('translation (${examinerName(examNow())}, CEFR ${examNow().level})'), "the translation check isn't told the exam and level");
check(app.includes("dell'esame orale ${x.base}") && app.includes('${LEVEL_SPEECH[x.level]}'), "the role-play character isn't told the exam and level");
const prompts = FIXED.length;

if (failures) {
  console.error(`\n${failures} problem(s) in what the AI examiners are told.`);
  process.exit(1);
}
console.log(`  ok  examiner: ${names.length} exams and levels (${names.join(', ')}); no prompt fixed to CILS A2 (${prompts} old phrases checked)`);
