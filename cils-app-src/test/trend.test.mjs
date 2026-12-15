/*
 * Progressi's lines: each paper's points on its exam's own scale, one point a
 * day (full tests on their own), only the last three weeks, and the mark every
 * paper of every exam and level is drawn against.
 */
import assert from 'node:assert/strict';
import { EXAMS, LEVELS, markFor } from '../src/exams/catalog.js';
import { WINDOW_DAYS, placed, trendOf } from '../src/exams/trend.js';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 15, 18, 0).getTime();
const at = (daysAgo, hour = 10) => new Date(2026, 11, 15 - daysAgo, hour, 0).getTime();
const att = (section, score, max, ts, extra = {}) => ({ level: 'A2', section, taskId: 't', score, max, pass: null, tags: [], ts, ...extra });

const A2 = { sections: ['ascolto'], max: 12 };

// One day's exercises make one point: 3/4 and 1/2 average to 62.5%, 7.5 of 12, shown as 8.
assert.deepEqual(trendOf([att('ascolto', 3, 4, at(0, 9)), att('ascolto', 1, 2, at(0, 11))], A2, NOW), [{ value: 8, sim: false }]);

// Days in order, whatever order they were saved in; other papers are not counted.
assert.deepEqual(
  trendOf([att('ascolto', 4, 4, at(1)), att('ascolto', 2, 4, at(3)), att('lettura', 0, 4, at(2))], A2, NOW).map((p) => p.value),
  [6, 12],
);

// A full test is a point of its own, beside that day's exercises.
assert.deepEqual(trendOf([att('ascolto', 6, 12, at(0, 9)), att('ascolto', 10, 12, at(0, 10), { tags: ['simulazione'] }), att('ascolto', 3, 4, at(0, 11))], A2, NOW), [
  { value: 8, sim: false },
  { value: 10, sim: true },
]);

// Only the last three weeks: 20 days ago counts, 21 days ago does not.
assert.equal(WINDOW_DAYS, 21);
assert.equal(trendOf([att('ascolto', 4, 4, at(20, 0))], A2, NOW).length, 1);
assert.equal(trendOf([att('ascolto', 4, 4, at(21, 23))], A2, NOW).length, 0);
assert.equal(trendOf([att('ascolto', 4, 4, NOW - 30 * DAY)], A2, NOW).length, 0);

// "Done" marks out of 1 are not marks, and nothing breaks on odd records.
assert.equal(trendOf([att('ascolto', 1, 1, at(0)), att('ascolto', 0, 1, at(0)), null, att('ascolto', null, 4, at(0))], A2, NOW).length, 0);

// The exam's own scale: 7 of 10 on a PLIDA paper is 21 of 30; nothing goes past the top.
assert.deepEqual(trendOf([att('ascolto', 7, 10, at(0))], { sections: ['ascolto'], max: 30 }, NOW), [{ value: 21, sim: false }]);
assert.deepEqual(trendOf([att('ascolto', 14, 10, at(0))], A2, NOW), [{ value: 12, sim: false }]);

// Speaking counts the examiner's conversations too.
assert.equal(trendOf([att('orale', 3, 4, at(0)), att('conversazione', 8, 10, at(1))], { sections: ['orale', 'conversazione'], max: 12 }, NOW).length, 2);

// Evenly spaced, the last at the right; a single point sits at the right too.
assert.deepEqual(
  placed([{ value: 0 }, { value: 6 }, { value: 12 }], 12).map((p) => [p.x, p.y]),
  [
    [0, 1],
    [0.5, 0.5],
    [1, 0],
  ],
);
assert.deepEqual(
  placed([{ value: 9 }], 12).map((p) => [p.x, p.y]),
  [[1, 0.25]],
);

// The mark each paper is drawn against, as published (CELI's written papers share
// the written half's 60%, its 50% at A1; A1's listening is marked in the oral).
const MARKS = {
  'cils A1': 'ascolto 12/7 · lettura 12/7 · strutture 12/7 · scrittura 12/7 · orale 12/7',
  'cils A2': 'ascolto 12/7 · lettura 12/7 · scrittura 12/7 · orale 12/7',
  'cils B1': 'ascolto 20/11 · lettura 20/11 · strutture 20/11 · scrittura 20/11 · orale 20/11',
  'cils B2': 'ascolto 20/11 · lettura 20/11 · strutture 20/11 · scrittura 20/11 · orale 20/11',
  'celi A1': 'lettura 8/4 · scrittura 8/4 · ascolto 16/8 · orale 16/8',
  'celi A2': 'lettura 30/18 · scrittura 20/12 · ascolto 40/24 · orale 40/25',
  'celi B1': 'lettura 40/24 · scrittura 40/24 · ascolto 40/24 · orale 40/22',
  'celi B2': 'lettura 40/24 · scrittura 40/24 · strutture 20/12 · ascolto 40/24 · orale 60/33',
  'plida A1': 'ascolto 30/18 · lettura 30/18 · scrittura 30/18 · orale 30/18',
  'plida A2': 'ascolto 30/18 · lettura 30/18 · scrittura 30/18 · orale 30/18',
  'plida B1': 'ascolto 30/18 · lettura 30/18 · scrittura 30/18 · orale 30/18',
  'plida B2': 'ascolto 30/18 · lettura 30/18 · scrittura 30/18 · orale 30/18',
};
let rows = 0;
for (const exam of EXAMS) {
  for (const level of LEVELS) {
    const spec = exam.levels[level];
    const skills = spec.legacy ? ['ascolto', 'lettura', 'scrittura', 'orale'] : spec.papers.map((p) => p.skill);
    const got = skills
      .map((skill) => {
        const m = markFor(spec.score, skill);
        assert.ok(m, `${exam.id} ${level} ${skill}: no mark`);
        assert.ok(Number.isInteger(m.pass) && m.pass > 0 && m.pass < m.max, `${exam.id} ${level} ${skill}: odd mark`);
        rows += 1;
        return `${skill} ${m.max}/${m.pass}`;
      })
      .join(' · ');
    assert.equal(got, MARKS[`${exam.id} ${level}`], `${exam.id} ${level}`);
  }
}

console.log(`trend: points by day and full test, three weeks, ${rows} papers marked as published`);
