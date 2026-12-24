// Checks Costruisci (src/data/costruisci.json, src/exams/costruisci.js).
//   The exams: five situations each that exist, three of them the shared ones,
//   each with a photo.
//   The content: every tense is a known one and its verbs are in the sentence;
//   a trap is never one of the right words; every phrase and A1-A2 sentence
//   builds back from its tiles; every A1-A2 sentence moves to another time or
//   person (A1 with two different wrong choices, A2 accepting its own answers);
//   every B1-B2 sentence accepts its own answers; a passive carries wrong
//   versions, because CILS and PLIDA only ask you to recognise it at B2.
//   The exams' grammar (Board 41): no exam is asked for a tense its own list
//   does not have, every exam and level keeps full pools, and a round of the
//   last stage mixes tenses and holds at most one choice.
import { existsSync } from 'node:fs';
import {
  GRAMMAR,
  STAGES,
  SITUATIONS,
  TENSE,
  checkSaid,
  checkTyped,
  fits,
  gapOf,
  isRightOrder,
  phraseTiles,
  poolFor,
  practised,
  roundFor,
  sentenceParts,
  sentenceTiles,
  situationsFor,
  words,
} from '../src/exams/costruisci.js';
import data from '../src/data/costruisci.json' with { type: 'json' };

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

const SHARED = ['iscrizione', 'dentista', 'riscaldamento'];
const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const EXAMS = ['cils', 'celi', 'plida'];
// The learner's own ending, either way: "andato/a" → "andato", "andata".
const as = (g) => (text) => text.replace(/([A-Za-zàèéìòù]+)o\/a\b/g, `$1${g}`);
const both = (text) => [as('o')(text), as('a')(text)];

/* ---------- the exams and their situations ---------- */

for (const exam of EXAMS) {
  const sits = situationsFor(exam);
  check(sits.length === 5, `${exam}: five situations`);
  check(SHARED.every((s, i) => sits[i] === s), `${exam}: starts with the three shared situations`);
  for (const sit of sits) check(SITUATIONS[sit], `${exam}: situation ${sit} exists`);
}
for (const sit of Object.keys(SITUATIONS)) {
  check(existsSync(new URL(`../../cils-app/img/scenes/${SITUATIONS[sit].photo}.webp`, import.meta.url)), `${sit}: photo ${SITUATIONS[sit].photo}`);
}

/* ---------- the content, all of it ---------- */

const tenseOk = (tense, text, where) => {
  check(Array.isArray(tense) && tense.length > 0, `${where}: names its tense`);
  for (const [k, verbs] of tense || []) {
    check(TENSE[k], `${where}: «${k}» is a known tense`);
    for (const v of verbs.split(', ')) {
      check(both(text).every((t, i) => t.toLowerCase().includes(both(v)[i].toLowerCase())), `${where}: the verb «${v}» is in the sentence`);
    }
  }
};

const typedOk = (item, where) => {
  const local = { ...item, answers: item.answers.map(as('a')) };
  for (const a of local.answers) check(checkTyped(a, local).result === 'right', `${where}: accepts «${a}»`);
  const noAccents = local.answers[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (noAccents !== local.answers[0]) {
    const r = checkTyped(noAccents, local);
    // A missing accent is still the right sentence, with the spelling noted.
    check(r.result === 'right' && r.fixes.length > 0, `${where}: a missing accent is right, and named`);
  }
  check(checkTyped('non lo so proprio', local).result === 'wrong', `${where}: a wrong answer is wrong`);
};

for (const level of LEVELS) {
  for (const [sit, v] of Object.entries(data.levels[level])) {
    check(v.words.length === 3 && v.phrases.length >= 2 && v.sentences.length >= 3, `${level} ${sit}: words, phrases and sentences`);
    for (const w of v.words) {
      check(w.it && w.en && w.wrong.length === 2, `${level} word ${w.it}: complete`);
      check(new Set([w.it, ...w.wrong]).size === 3, `${level} word ${w.it}: three different forms`);
    }
    for (const p of v.phrases) {
      const where = `${level} phrase «${p.it}»`;
      check(p.en && p.trap, `${where}: English and trap`);
      if (p.tense) tenseOk(p.tense, p.it, where);
      check(!words(p.it).some((x) => x.toLowerCase() === p.trap.toLowerCase()), `${where}: the trap is not one of its words`);
      const right = phraseTiles(p).filter((t) => t.text !== p.trap);
      const ordered = words(p.it).map((w) => right.find((t) => t.text === w)?.text);
      check(isRightOrder(ordered, p, 'frasi'), `${where}: builds back from its tiles`);
      check(!isRightOrder([...ordered.slice(0, -1), p.trap], p, 'frasi'), `${where}: the trap is wrong`);
    }
    for (const z of v.sentences) {
      const where = `${level} ${sit} «${z.it}»`;
      check(z.en, `${where}: English`);
      tenseOk(z.tense, z.it, where);
      if (level === 'A1' || level === 'A2') {
        const it = { ...z, it: as('a')(z.it) };
        const parts = sentenceParts(it);
        check(parts.length < words(it.it).length, `${where}: holds its phrase «${z.phrase}»`);
        check(!parts.some((x) => x.toLowerCase() === z.trap.toLowerCase()), `${where}: the trap «${z.trap}» is not one of its parts`);
        check(sentenceTiles(it).filter((t) => t.solid).length === 1, `${where}: one solid tile`);
        check(isRightOrder(parts, it, 'intere'), `${where}: builds back`);
        check(z.shifts && z.shifts.length >= 1, `${where}: moves to another time or person`);
        for (const sh of z.shifts || []) {
          const sw = `${where} → «${sh.it}»`;
          check(sh.ask && sh.askEn && sh.en, `${sw}: question, its English, the English`);
          tenseOk(sh.tense, sh.it, sw);
          if (level === 'A1') {
            check(sh.wrong && sh.wrong.length === 2 && new Set([sh.it, ...sh.wrong].map(as('a'))).size === 3, `${sw}: two different wrong choices`);
          } else {
            check(sh.answers && sh.answers[0] === sh.it, `${sw}: its answers start with it`);
            typedOk(sh, sw);
          }
        }
      } else {
        check(z.answers && z.answers[0] === z.it, `${where}: its answers start with it`);
        typedOk(z, where);
        if (z.tense.some(([k]) => k === 'pass')) {
          check(z.wrong && z.wrong.length === 2 && new Set([z.it, ...z.wrong]).size === 3, `${where}: a passive has two wrong versions`);
        }
      }
    }
  }
}

/* ---------- every choice reads as one sentence with a gap ---------- */

for (const level of LEVELS) {
  for (const [sit, v] of Object.entries(data.levels[level])) {
    for (const z of v.sentences) {
      const sets = [...(level === 'A1' ? z.shifts.map((sh) => [sh.it, ...sh.wrong]) : []), ...(z.wrong ? [[z.it, ...z.wrong]] : [])];
      for (const set of sets) {
        for (const g of ['o', 'a']) {
          const gap = gapOf(set.map(as(g)));
          check(gap && gap.spans.every((x) => x && !/[.?!]$/.test(x)), `${level} ${sit} «${set[0]}»: its choices differ in one place`);
        }
      }
    }
  }
}
{
  const gap = gapOf(['Ieri sono andata in comune.', 'Ieri vado in comune.', 'Ieri ho andato in comune.']);
  check(gap.before === 'Ieri' && gap.after === 'in comune.' && gap.spans.join('|') === 'sono andata|vado|ho andato', 'a gap: the words around it and the three choices');
  check(gapOf(['Il cane dorme.', 'La gatta mangia il pesce.', 'Piove.']) === null, 'no gap when the sentences differ everywhere');
}

/* ---------- each exam asks only for its own tenses ---------- */

const keys = (list) => list.flatMap((item) => (item.tense || []).map(([k]) => k));
for (const exam of EXAMS) {
  for (const level of LEVELS) {
    const { make, know } = GRAMMAR[exam][level];
    const at = `${exam} ${level}`;
    check(poolFor(exam, level, 'parole').length === 15, `${at}: fifteen words`);
    const phrases = poolFor(exam, level, 'frasi');
    check(phrases.length >= 8, `${at}: at least eight phrases (${phrases.length})`);
    for (const p of phrases) check(fits(p.tense, make), `${at}: phrase «${p.it}» uses only tenses the exam asks for`);
    const sentences = poolFor(exam, level, 'intere');
    check(sentences.length >= 8, `${at}: at least eight sentences (${sentences.length})`);
    for (const z of sentences) {
      if (level === 'A1' || level === 'A2') {
        check(fits(z.tense, make), `${at}: «${z.it}» is built from tiles, so the exam asks for its tense`);
        for (const sh of z.shifts) check(fits(sh.tense, level === 'A1' ? [...make, ...know] : make), `${at}: «${sh.it}» fits the exam`);
      } else if (z.mode === 'choose') {
        check(!fits(z.tense, make) && fits(z.tense, [...make, ...know]) && z.wrong, `${at}: «${z.it}» is only recognised, so it is a choice`);
      } else {
        check(fits(z.tense, make), `${at}: «${z.it}» uses only tenses the exam asks for`);
        check(z.mode === (level === 'B1' ? 'type' : 'say'), `${at}: «${z.it}» is ${level === 'B1' ? 'typed' : 'said'}`);
      }
    }
    // A round of each stage is full; the last stage mixes tenses and holds one choice at most.
    const distinct = new Set(sentences.flatMap((z) => (z.shifts ? z.shifts.map((sh) => practised({ shift: sh })) : [practised(z)])));
    for (let n = 0; n < 60; n += 1) {
      for (const stage of STAGES) check(roundFor(exam, level, stage.id).length === stage.round, `${at} ${stage.id}: a full round`);
      const round = roundFor(exam, level, 'intere');
      check(new Set(round.map(practised)).size >= Math.min(3, distinct.size), `${at}: a round mixes tenses (${round.map(practised).join(' ')})`);
      check(round.filter((z) => z.mode === 'choose').length <= 1, `${at}: one choice at most in a round`);
      check(new Set(round.map((z) => z.it)).size === round.length, `${at}: no sentence twice in a round`);
    }
  }
}

// The lists themselves, as the exams publish them.
const never = (exam, level, banned) => {
  const all = [...keys(poolFor(exam, level, 'frasi')), ...keys(poolFor(exam, level, 'intere').filter((z) => z.mode !== 'choose'))];
  for (const k of banned) check(!all.includes(k), `${exam} ${level}: never asks you to produce «${k}»`);
};
never('cils', 'B1', ['fut', 'cong', 'conge', 'congi', 'trap']); // UNO-B1: neither futuro nor congiuntivo
never('celi', 'B1', ['cong', 'conge', 'congi']); // CELI 2: no congiuntivo
never('plida', 'B1', ['cong', 'congi']); // PLIDA B1: only «sia» after penso, spero, credo, sembra che
never('cils', 'B2', ['pass', 'congt', 'gerp', 'ger']); // DUE-B2: the passive only recognised; no congiuntivo trapassato
never('celi', 'A1', ['pp', 'imp', 'fut', 'cond']); // Impatto: the present only
never('plida', 'A1', ['pp', 'imp', 'fut', 'cond']); // PLIDA A1: no past
never('cils', 'A2', ['fut', 'cond']);
never('celi', 'A2', ['imp']);
check(poolFor('cils', 'B2', 'intere').some((z) => z.mode === 'choose'), 'cils B2: the passive comes as a choice');
check(poolFor('celi', 'B2', 'intere').some((z) => z.mode === 'say' && keys([z]).includes('pass')), 'celi B2: the passive is said');

/* ---------- the spoken answer ---------- */
{
  const item = { answers: ["Pur avendo chiamato tre volte, non ho ricevuto risposta dall'amministratore."] };
  const cases = [
    ["pur avendo chiamato tre volte non ho ricevuto risposta dall'amministratore", 'right', 'as an engine writes it'],
    ['pur avendo chiamato 3 volte non ho ricevuto risposta dall amministratore', 'right', 'a digit and a dropped apostrophe'],
    ["ieri ho chiamato l'amministratore", 'wrong', 'a different sentence'],
  ];
  for (const [heard, want, why] of cases) {
    const got = checkSaid(heard, item).result;
    check(got === want, `spoken "${heard}" judged ${got}, expected ${want} (${why})`);
  }
}

/* ---------- the three verdicts ----------
 * A phone keyboard's stray space, a smart quote or a bracket must never fail
 * an answer, and a question with no single right answer must accept any month. */
{
  const rent = { answers: ["L'affitto costa 600 euro al mese.", 'Costa 600 euro al mese.', '600 euro al mese.'] };
  const exam = { answers: ["Vorrei fare l'esame a giugno.", "Voglio fare l'esame a giugno.", 'A giugno.'] };
  const cases = [
    [rent, "L'affitto costa 600 euro al mese", 'right', 'no full stop'],
    [rent, "L' affitto costa 600 euro al mese", 'right', 'space after the apostrophe'],
    [rent, "L\u2018affitto costa 600 euro al mese", 'right', 'left smart quote'],
    [rent, "L'affitto costa 600 euro al mese\u2014", 'right', 'em dash'],
    [rent, "L'affitto costa 600 euro al mese...", 'right', 'ellipsis'],
    [rent, "L'affitto costa 700 euro al mese", 'right', 'a different amount is a free choice'],
    [rent, "L'affitto costa 600 euro al mese (circa)", 'near', 'one word too many'],
    [rent, "L'affitto costa 600 euro al anno", 'near', 'one word genuinely wrong'],
    [rent, 'Il cane mangia la pasta', 'wrong', 'a different sentence'],
    [exam, "Vorrei fare l'esame a gennaio", 'right', 'any month answers the question'],
    [exam, "Ho fare l'esame a gennaio", 'near', 'bad grammar, free month'],
    [exam, 'perche no', 'wrong', 'too few words shared'],
    [exam, '', 'wrong', 'nothing typed'],
  ];
  for (const [item, typed, want, why] of cases) {
    const got = checkTyped(typed, item).result;
    check(got === want, `"${typed}" judged ${got}, expected ${want} (${why})`);
  }
  // A free choice is reported, never counted as a mistake.
  const swap = checkTyped("Vorrei fare l'esame a gennaio", exam);
  check(swap.notes.length && !swap.fixes.length, 'a different month comes back as a note, with no fixes');
}

if (failures) {
  console.error(`costruisci: ${failures} failure(s)`);
  process.exit(1);
}
console.log('costruisci: all checks passed');
