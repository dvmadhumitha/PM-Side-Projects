/*
 * The exam guide's numbers: every exam and level has its points and pass
 * marks, they add up, and they match the bodies' published rules
 * (checked 15 December 2026; see the sources at the top of catalog.js).
 */
import assert from 'node:assert/strict';
import { EXAMS, LEVELS } from '../src/exams/catalog.js';

// [exam, level]: the parts as name/max/pass, and the most points there are.
const OFFICIAL = {
  'cils A1': { parts: 'Ascolto 12/7 · Lettura 12/7 · Analisi delle strutture 12/7 · Scrittura 12/7 · Orale 12/7', total: 60 },
  'cils A2': { parts: 'Ascolto 12/7 · Lettura 12/7 · Scrittura 12/7 · Orale 12/7', total: 48 }, // Nuovo A2 Integrazione: 28 of 48 overall
  'cils B1': { parts: 'Ascolto 20/11 · Lettura 20/11 · Analisi delle strutture 20/11 · Scrittura 20/11 · Orale 20/11', total: 100 },
  'cils B2': { parts: 'Ascolto 20/11 · Lettura 20/11 · Analisi delle strutture 20/11 · Scrittura 20/11 · Orale 20/11', total: 100 },
  'celi A1': { parts: 'Scritto 16/8 · Orale 16/8', total: 32 },
  'celi A2': { parts: 'Scritto 90/54 · Orale 40/25', total: 130 },
  'celi B1': { parts: 'Scritto 120/72 · Orale 40/22', total: 160 },
  'celi B2': { parts: 'Scritto 140/84 · Orale 60/33', total: 200 },
  'plida A1': { parts: 'Ascoltare 30/18 · Leggere 30/18 · Scrivere 30/18 · Parlare 30/18', total: 120 },
  'plida A2': { parts: 'Ascoltare 30/18 · Leggere 30/18 · Scrivere 30/18 · Parlare 30/18', total: 120 },
  'plida B1': { parts: 'Ascoltare 30/18 · Leggere 30/18 · Scrivere 30/18 · Parlare 30/18', total: 120 },
  'plida B2': { parts: 'Ascoltare 30/18 · Leggere 30/18 · Scrivere 30/18 · Parlare 30/18', total: 120 },
};
const CELI_WRITTEN = {
  A1: 'Lettura 8 · Scrittura 8',
  A2: 'Lettura 30 · Scrittura 20 · Ascolto 40',
  B1: 'Lettura 40 · Scrittura 40 · Ascolto 40',
  B2: 'Lettura 40 · Scrittura 40 · Competenza linguistica 20 · Ascolto 40',
};

let checked = 0;
for (const exam of EXAMS) {
  for (const level of LEVELS) {
    const spec = exam.levels[level];
    if (!spec) continue;
    const key = `${exam.id} ${level}`;
    const { score } = spec;
    assert.ok(score && score.title && score.parts.length, `${key}: no score`);
    const shown = score.parts.map((p) => `${p.name} ${p.max}/${p.pass}`).join(' · ');
    assert.equal(shown, OFFICIAL[key].parts, `${key}: parts`);
    assert.equal(score.total, OFFICIAL[key].total, `${key}: total`);
    assert.equal(score.parts.reduce((s, p) => s + p.max, 0), score.total, `${key}: the parts add up to the total`);
    for (const p of score.parts) {
      assert.ok(p.pass > 0 && p.pass < p.max, `${key} ${p.name}: pass mark inside the scale`);
      assert.ok(p.en, `${key} ${p.name}: English name`);
      if (p.of) assert.equal(p.of.reduce((s, q) => s + q.max, 0), p.max, `${key} ${p.name}: its parts add up`);
    }
    if (exam.id === 'celi') {
      assert.deepEqual(score.parts.map((p) => p.name), ['Scritto', 'Orale'], `${key}: written and oral`);
      assert.equal(score.parts[0].of.map((q) => `${q.name} ${q.max}`).join(' · '), CELI_WRITTEN[level], `${key}: written parts`);
    } else {
      // One rule for every paper, as the guide says ("in ogni prova").
      const [first] = score.parts;
      assert.ok(score.parts.every((p) => p.max === first.max && p.pass === first.pass), `${key}: every paper marked alike`);
    }
    checked++;
  }
}
assert.equal(checked, 12, 'all 12 exams and levels');
console.log(`  ok  guide: ${checked} exams and levels, points and pass marks as published`);
