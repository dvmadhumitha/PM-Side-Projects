// Checks the numbers behind Basi (src/exams/numbers.js): Italian for a number
// reads correctly, every drill item carries its kind and a written form, a
// spoken answer is accepted whether it arrives as words or as digits, and the
// hint gives a little more at each of its three steps.
import { KINDS, hintAt, makeItem, numberWords, priceSayings, saidIt, tidy, withPoint } from '../src/exams/numbers.js';

let failures = 0;
const check = (ok, what) => {
  if (!ok) {
    console.error(`  FAIL  ${what}`);
    failures += 1;
  }
};

// Italian numbers, including the elisions that catch people out.
const spelt = [
  [0, 'zero'],
  [16, 'sedici'],
  [21, 'ventuno'],
  [28, 'ventotto'],
  [40, 'quaranta'],
  [100, 'cento'],
  [101, 'centouno'],
  [600, 'seicento'],
  [1000, 'mille'],
];
for (const [n, want] of spelt) {
  check(numberWords(n) === want, `${n} is "${want}", got "${numberWords(n)}"`);
}

// Every kind makes a usable item.
for (const k of KINDS) {
  for (let i = 0; i < 40; i += 1) {
    const it = makeItem(k.id);
    check(it.kind === k.id, `${k.id}: the item remembers its kind`);
    check(Boolean(it.show), `${k.id}: the item has something to show`);
    check(Boolean(it.words) && !/undefined|NaN/.test(it.words), `${k.id}: "${it.words}" is written out properly`);
    check(it.accept.length > 0, `${k.id}: the item accepts something typed`);
    // Said exactly as written, it must count.
    check(saidIt(it.words, it), `${k.id}: "${it.words}" counts as said`);
    // Speech-to-text often returns digits instead.
    check(saidIt(it.accept[0], it), `${k.id}: "${it.accept[0]}" counts as said`);
  }
}

// Real transcripts are messy: stray words around the answer, odd punctuation.
const price = { kind: 'prezzi', show: '\u20ac 14,60', words: 'quattordici euro e sessanta', accept: ['14,60', '14.60'] };
check(saidIt('Quattordici euro e sessanta.', price), 'capitals and a full stop are forgiven');
check(saidIt('allora, quattordici euro e sessanta', price), 'a word in front is forgiven');
check(!saidIt('quindici euro', price), 'a different price is not accepted');
check(!saidIt('', price), 'silence is not an answer');

// The hint ladder gives more each time, and never less.
const h1 = hintAt(1, price);
const h2 = hintAt(2, price);
const h3 = hintAt(3, price);
check(/quattro parole/.test(h1[0]), `step 1 counts the words, got "${h1[0]}"`);
check(h2[0].includes('quattordici'), `step 2 gives the first word, got "${h2[0]}"`);
check(h3[0] === price.words, 'step 3 gives the whole answer');
check(h1[1] && h2[1] && h3[1], 'every hint has its English');
check(!h1[0].includes('sessanta'), 'step 1 does not give the answer away');
check(!h2[0].includes('sessanta'), 'step 2 does not give the answer away');

// Prices: every way they are said counts, and big amounts are written with a point.
{
  const item = (euro, cents) => ({ words: priceSayings(euro, cents)[0], say: priceSayings(euro, cents), accept: [] });
  const fourteen = item(14, 60);
  check(saidIt('quattordici euro e sessanta', fourteen), 'the full price counts');
  check(saidIt('quattordici euro e sessanta centesimi', fourteen), 'with centesimi counts');
  check(saidIt('sono quattordici e sessanta', fourteen), 'the short form at the till counts');
  check(!saidIt('quattordici e sedici', fourteen), 'a wrong price does not count');
  const one = item(1, 20);
  check(one.words === 'un euro e venti', 'un euro, never uno euro');
  check(saidIt('uno e venti', one), '«uno e venti» counts for € 1,20');
  const twentyOne = item(21, 0);
  check(saidIt('ventuno euro', twentyOne) && saidIt('ventun euro', twentyOne), 'ventuno euro and ventun euro both count');
  check(!saidIt('ventun', item(21, 50)) && saidIt('ventun euro e cinquanta', item(21, 50)), 'ventun euro e cinquanta counts');
  check(withPoint(1250) === '1.250' && withPoint(650) === '650' && withPoint(1005) === '1.005', 'thousands take a point');
  let big = null;
  for (let i = 0; i < 400 && !big; i += 1) {
    const it = makeItem('prezzi');
    if (/\./.test(it.show)) big = it;
  }
  check(big, 'some prices are rents or bills');
  if (big) {
    const n = big.show.replace(/[^0-9]/g, '');
    check(big.accept.some((a) => tidy(a) === tidy(n)) && big.accept.some((a) => tidy(a) === tidy(big.show)), `${big.show}: typed with or without the point counts`);
    check(saidIt(big.words, big) && /mila|mille/.test(big.words), `${big.show}: "${big.words}" counts`);
  }
}

if (failures) {
  console.error(`numbers: ${failures} failure(s)`);
  process.exit(1);
}
console.log('numbers: all checks passed');
