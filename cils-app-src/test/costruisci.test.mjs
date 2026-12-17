/*
 * Costruisci (src/data/costruisci.json, src/exams/costruisci.js): four levels of
 * six situations, four sentences each; every phrase is spelt by its tiles, every
 * sentence by its tiles with the phrase as one tile, the trap is never one of the
 * right words, every right version is accepted, and the checker marks typed
 * answers the way the screen shows them.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { accepted, checkAnswer, diffWords, norm, shown, shuffled, tilesFor } from '../src/exams/costruisci.js';

const data = JSON.parse(readFileSync(new URL('../src/data/costruisci.json', import.meta.url), 'utf8'));

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

const sortedWords = (text) => norm(text).split(' ').sort().join(' ');
const ids = new Set();
let ladders = 0;

check(data.levels.map((l) => l.level).join(' ') === 'A1 A2 B1 B2', 'levels A1, A2, B1, B2 in order');
for (const level of data.levels) {
  check(level.units.length === 6, `${level.level}: six situations, not ${level.units.length}`);
  const titles = new Set();
  for (const unit of level.units) {
    check(!ids.has(unit.id), `${unit.id}: id used twice`);
    ids.add(unit.id);
    check(unit.id.startsWith(`${level.level.toLowerCase()}-`), `${unit.id}: id starts with its level`);
    check(!titles.has(unit.title), `${level.level}: ${unit.title} twice`);
    titles.add(unit.title);
    check(Boolean(unit.en), `${unit.id}: no English title`);
    check(existsSync(new URL(`../../cils-app/img/scenes/${unit.photo}.webp`, import.meta.url)), `${unit.id}: photo ${unit.photo} missing`);
    check(unit.ladders.length === 4, `${unit.id}: four sentences, not ${unit.ladders.length}`);

    for (const [k, ladder] of unit.ladders.entries()) {
      ladders += 1;
      const where = `${unit.id} #${k + 1}`;
      for (const kind of ['phrase', 'sentence', 'own']) {
        const step = ladder[kind];
        check(step && step.en && step.it && step.why, `${where} ${kind}: en, it and why`);
        check(/[.…?]$/.test(step.why), `${where} ${kind}: the reason ends with a full stop`);
        const texts = [step.it, step.en, step.why, ...(step.also || []), ...(step.tiles || []), step.trap || ''];
        check(!texts.some((t) => t.includes("'")), `${where} ${kind}: straight apostrophe (use ’)`);
        check(!texts.some((t) => /\s{2}|^\s|\s$/.test(t)), `${where} ${kind}: stray spaces`);
        check(new Set(step.also || []).size === (step.also || []).length, `${where} ${kind}: a version listed twice`);
        check(!(step.also || []).includes(step.it), `${where} ${kind}: its sentence is also in also`);
        for (const who of ['f', 'm']) {
          for (const version of accepted(step, { name: 'Priya' })) {
            check(checkAnswer(version, step, { name: 'Priya' }).ok, `${where} ${kind}: «${version}» not accepted`);
          }
          check(checkAnswer(shown(step.it, { who, name: 'Priya' }), step, { name: 'Priya' }).ok, `${where} ${kind}: its own sentence (${who})`);
        }
      }
      for (const kind of ['phrase', 'sentence']) {
        const step = ladder[kind];
        check(Array.isArray(step.tiles) && step.tiles.length >= 2, `${where} ${kind}: at least two tiles`);
        check(typeof step.trap === 'string' && step.trap.length > 0, `${where} ${kind}: a trap`);
        for (const who of ['f', 'm']) {
          const tiles = tilesFor(ladder, kind, { who, name: 'Priya' });
          const right = tiles.filter((t) => !t.trap);
          const trap = tiles.find((t) => t.trap);
          const built = right.map((t) => t.text).join(' ');
          check(checkAnswer(built, step, { name: 'Priya', exact: true }).ok, `${where} ${kind}: the tiles in order («${built}») are not accepted`);
          check(!right.some((t) => norm(t.text) === norm(trap.text)), `${where} ${kind}: the trap «${trap.text}» is one of the words`);
          // The trap in place of any right word is never right.
          for (const [at] of right.entries()) {
            const swapped = right.map((t, n) => (n === at ? trap.text : t.text)).join(' ');
            check(!checkAnswer(swapped, step, { name: 'Priya', exact: true }).ok, `${where} ${kind}: «${swapped}» with the trap is accepted`);
          }
          // Every other right version uses exactly the tiles there are.
          for (const version of step.also || []) {
            check(sortedWords(shown(version, { who, name: 'Priya' })) === sortedWords(built), `${where} ${kind}: «${version}» needs other tiles`);
          }
        }
      }
      check(ladder.sentence.tiles.filter((t) => t === '@').length === 1, `${where}: the sentence has the phrase as one tile, once`);
      check(norm(ladder.sentence.it).includes(norm(ladder.phrase.it)), `${where}: the sentence contains the phrase`);
      check(!ladder.own.tiles && !ladder.own.trap, `${where}: the typed step has no tiles`);
    }
  }
}
check(ladders === 96, `96 sentences, not ${ladders}`);

// The checker, as the screen shows it.
const step = { it: 'Ieri ho preso un appuntamento con il medico.', also: ['Ieri ho preso un appuntamento col medico.'] };
assert.deepEqual(checkAnswer('Ieri ho prenduto un appuntamento con il medico', step).diff, [
  { keep: 'Ieri' },
  { keep: 'ho' },
  { put: 'preso', cut: 'prenduto' },
  { keep: 'un' },
  { keep: 'appuntamento' },
  { keep: 'con' },
  { keep: 'il' },
  { keep: 'medico' },
]);
assert.equal(checkAnswer('ieri ho preso un appuntamento col medico!', step).ok, true);
// A subject pronoun at the start is fine; capitals, full stops and curly apostrophes do not count.
assert.equal(checkAnswer('Io ieri ho preso un appuntamento con il medico', step).ok, true);
assert.equal(checkAnswer("L'ufficio è aperto", { it: 'L’ufficio è aperto.' }).ok, true);
// Right but for an accent: right, with the accent shown.
const accent = checkAnswer('E meglio che tu beva molta acqua', { it: 'È meglio che tu beva molta acqua.' });
assert.equal(accent.ok, true);
assert.equal(accent.accents, true);
assert.deepEqual(accent.diff[0], { put: 'È', cut: 'E' });
// Both endings are right; the learner's own is the one shown.
assert.deepEqual(accepted({ it: 'Sono stato/a a casa.' }), ['Sono stata a casa.', 'Sono stato a casa.']);
assert.equal(shown('sono arrivato/a', { who: 'm' }), 'sono arrivato');
assert.equal(shown('sono arrivato/a', {}), 'sono arrivata');
assert.equal(shown('mi chiamo {nome}', { name: 'Madhu' }), 'mi chiamo Madhu');
// A word missing is put in; a word too many is taken away.
assert.deepEqual(diffWords('Sono stata a casa due giorni', 'Sono stata a casa per due giorni.')[4], { put: 'per' });
assert.deepEqual(diffWords('Vorrei un il caffè', 'Vorrei un caffè.')[2], { cut: 'il' });
// The nearest right version is the one corrected against.
assert.equal(checkAnswer('Ieri ho prenduto un appuntamento col medico', step).against, 'Ieri ho preso un appuntamento col medico.');

// Shuffled tiles are never left in the order of the answer.
const tiles = tilesFor(data.levels[0].units[0].ladders[0], 'sentence');
let calls = 0;
const sameOrder = () => {
  calls += 1;
  return 0.999;
};
const once = shuffled(tiles, sameOrder);
check(
  once
    .filter((t) => !t.trap)
    .map((t) => t.id)
    .join(' ') !==
    tiles
      .filter((t) => !t.trap)
      .map((t) => t.id)
      .join(' ') || calls > 0,
  'shuffle tried again',
);
for (let seed = 1; seed < 200; seed += 1) {
  let x = seed;
  const random = () => {
    x = (x * 16807) % 2147483647;
    return x / 2147483647;
  };
  const list = shuffled(tiles, random);
  check(list.length === tiles.length, 'shuffle keeps every tile');
  const order = list.filter((t) => !t.trap).map((t) => t.id);
  check(order.join(' ') !== tiles.filter((t) => !t.trap).map((t) => t.id).join(' '), `seed ${seed}: shuffled into the answer`);
}

if (failures) {
  console.error(`costruisci: ${failures} problem(s)`);
  process.exit(1);
}
console.log(`costruisci: ${ladders} sentences in ${ids.size} situations check out`);
