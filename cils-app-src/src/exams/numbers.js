/*
 * The numbers themselves, with no React in sight so they can be tested on
 * their own: Italian for a number, a price, a clock time and a date; the items
 * the Basi drills ask about; and, for "Di' i numeri", whether what was heard
 * counts as having said it, and the three steps of a hint.
 */

const UNITS = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'];
const TENS = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];

function under100(n) {
  if (n < 20) return UNITS[n];
  const tens = TENS[Math.floor(n / 10)];
  const unit = n % 10;
  if (!unit) return tens;
  // ventuno, ventotto: the tens lose their last vowel before uno and otto
  return (unit === 1 || unit === 8 ? tens.slice(0, -1) : tens) + UNITS[unit];
}

function under1000(n) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const head = hundreds === 0 ? '' : hundreds === 1 ? 'cento' : `${UNITS[hundreds]}cento`;
  if (!rest) return head || 'zero';
  const tail = under100(rest);
  // centotto, centottanta
  return (head && tail.startsWith('o') ? head.slice(0, -1) : head) + tail;
}

export function numberWords(n) {
  let words;
  if (n < 1000) words = under1000(n);
  else {
    const thousands = Math.floor(n / 1000);
    const rest = n % 1000;
    words = (thousands === 1 ? 'mille' : `${under1000(thousands)}mila`) + (rest ? under1000(rest) : '');
  }
  // ventitré, centotré: a compound that ends in tre takes the accent
  return words.length > 3 && words.endsWith('tre') ? `${words.slice(0, -3)}tré` : words;
}

export const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const price = (euro, cents) => `${euro === 1 ? 'un' : numberWords(euro)} euro${cents ? ` e ${numberWords(cents)}` : ''}`;

// Every way a price is said, besides the full one: with «centesimi» at the end,
// without «euro» as at the till («quattordici e sessanta», «uno e venti»), and
// «ventun euro» as well as «ventuno euro».
export function priceSayings(euro, cents) {
  const head = euro === 1 ? 'un' : numberWords(euro);
  const out = new Set([price(euro, cents)]);
  if (cents) {
    out.add(`${head} euro e ${numberWords(cents)} centesimi`);
    out.add(`${euro === 1 ? 'uno' : numberWords(euro)} e ${numberWords(cents)}`);
  }
  if (euro > 20 && euro % 10 === 1) {
    for (const way of [...out]) out.add(way.replace(numberWords(euro), numberWords(euro).slice(0, -1)));
  }
  return [...out];
}

// 1.250: Italian puts a point between the thousands.
export const withPoint = (n) => (n >= 1000 ? `${Math.floor(n / 1000)}.${String(n % 1000).padStart(3, '0')}` : String(n));

// Rents and bills, for prices with more than two figures.
const BIG = [350, 420, 480, 550, 600, 650, 720, 800, 850, 950, 1100, 1200, 1250, 1350, 1500, 1800];
const hour = (h, m) => `${h === 1 ? 'l’una' : `le ${numberWords(h)}`}${m ? ` e ${numberWords(m)}` : ''}`;
const date = (d, m) => `${d === 1 ? 'il primo' : d === 8 || d === 11 ? `l’${numberWords(d)}` : `il ${numberWords(d)}`} ${MONTHS[m]}`;

/* ---------- the drill: a round of 8 ---------- */

export const KINDS = [
  { id: 'numeri', label: 'Numeri' },
  { id: 'prezzi', label: 'Prezzi' },
  { id: 'ore', label: 'Ore' },
  { id: 'date', label: 'Date' },
];
export const ROUND = 8;
export const rnd = (n) => Math.floor(Math.random() * n);
export const two = (n) => String(n).padStart(2, '0');

export function makeItem(kind) {
  const item = build(kind);
  return { ...item, kind };
}

function build(kind) {
  if (kind === 'prezzi') {
    // One in four is a rent or a bill: a big amount, no cents.
    if (rnd(4) === 0) {
      const euro = BIG[rnd(BIG.length)];
      const shown = withPoint(euro);
      return { show: `€ ${shown}`, words: price(euro, 0), say: priceSayings(euro, 0), accept: [...new Set([String(euro), shown, `${euro},00`, `${shown},00`])] };
    }
    const euro = 1 + rnd(99);
    const cents = [0, 20, 50, 90, 25, 75][rnd(6)];
    return {
      show: `€ ${euro},${two(cents)}`,
      words: price(euro, cents),
      say: priceSayings(euro, cents),
      accept: [`${euro},${two(cents)}`, `${euro}.${two(cents)}`, cents ? null : String(euro)].filter(Boolean),
    };
  }
  if (kind === 'ore') {
    const h = 6 + rnd(18);
    const m = [0, 15, 30, 45, 10, 20, 40, 50][rnd(8)];
    return { show: `${h}:${two(m)}`, words: hour(h, m), accept: [`${h}:${two(m)}`, `${h}.${two(m)}`, `${h},${two(m)}`, `${h}${two(m)}`] };
  }
  if (kind === 'date') {
    const d = 1 + rnd(28);
    const m = rnd(12);
    return {
      show: `${d} ${MONTHS[m]}`,
      words: date(d, m),
      accept: [`${d} ${MONTHS[m]}`, `${d}/${m + 1}`, `${d}-${m + 1}`, `${d}/${two(m + 1)}`, `${d}-${two(m + 1)}`, `${d}.${m + 1}`],
    };
  }
  const pool = [rnd(20), 20 + rnd(80), 100 + rnd(900), 1000 + rnd(900)];
  const n = pool[rnd(pool.length)];
  return { show: String(n), words: numberWords(n), accept: [String(n)] };
}

// "€ 12,50 euro" and "12,50" are the same answer; so are "06:15" and "6:15".
export const tidy = (t) =>
  t
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^€\s*/, '')
    .replace(/euro/g, '')
    .trim()
    .replace(/^0+(?=\d)/, '');

/* ---------- said aloud ---------- */

// A spoken answer arrives without punctuation and with the odd stray word.
const heard = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[.,!?;:«»"’']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Said it right? Speech-to-text writes numbers as digits as often as words, so
// both count, and a few extra words around the answer are forgiven. A price
// counts in any of the ways people say it (see priceSayings).
export function saidIt(said, item) {
  const mine = heard(said);
  if (!mine) return false;
  for (const way of [item.words, ...(item.say || [])]) {
    const want = heard(way);
    if (mine === want || mine.includes(want)) return true;
  }
  return item.accept.some((a) => {
    const digits = heard(a);
    return mine === digits || mine.split(' ').includes(digits) || mine.replace(/\s/g, '') === digits.replace(/\s/g, '');
  });
}

// Three steps, each giving a little more than the last.
export function hintAt(step, item) {
  const words = item.words.split(' ').filter(Boolean);
  if (step <= 1) return [`${numberWords(words.length)} parole.`, `${words.length} words.`];
  if (step === 2) return [`Comincia con «${words[0]}».`, `It starts with «${words[0]}».`];
  return [item.words, 'the whole answer'];
}
