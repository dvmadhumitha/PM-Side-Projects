/*
 * How the app greets the learner, by the name given on the welcome:
 *
 *   the exam picker, the first time    "Ciao, Madhu!"
 *   Oggi, on the day of the welcome    "Iniziamo, Madhu!"
 *   Oggi, after three days or more     "Che bello rivederti, Madhu!" and what is next
 *   Oggi, any other day                by the time of day ("Buongiorno, Madhu")
 *
 * The day of the last visit is kept on the device (allora_last_visit), read
 * once when the app opens.
 */
import { da as getVisitor } from '../app.js';

const LAST_VISIT = 'allora_last_visit';

const dayKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const dayOf = (key) => {
  const [y, m, d] = (key || '').split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};

// When the app opens: the previous visit, then today becomes the last visit.
let previousVisit = null;
try {
  previousVisit = localStorage.getItem(LAST_VISIT);
  localStorage.setItem(LAST_VISIT, dayKey(new Date()));
} catch {
  /* no storage: no "welcome back", the rest still works */
}

function daysAway(now) {
  const before = dayOf(previousVisit);
  if (!before) return 0;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - before) / 86400000);
}

// "madhumitha d v" → "Madhumitha"
export function firstName() {
  const visitor = getVisitor();
  const first = ((visitor && visitor.name) || '').trim().split(/\s+/)[0] || '';
  return first ? first.charAt(0).toLocaleUpperCase('it') + first.slice(1) : '';
}

const NUMBERS = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici', 'quattordici'];
const inWords = (n) => NUMBERS[n] || String(n);

// "oggi tocca alla Scrittura": the article goes with the name of the part.
const TOCCA = {
  ascolto: 'all’Ascolto',
  lettura: 'alla Lettura',
  scrittura: 'alla Scrittura',
  orale: 'all’Orale',
  grammatica: 'alla Grammatica',
  strutture: 'alla Grammatica',
  esame: 'all’Esame',
};

const BY_HOUR = [
  { from: 5, when: 'Oggi · mattina', hello: 'Buongiorno', line: 'Un caffè e dieci minuti di italiano?' },
  { from: 12, when: 'Oggi · pomeriggio', hello: 'Buon pomeriggio', line: 'Una pausa? Bastano dieci minuti.' },
  { from: 18, when: 'Oggi · sera', hello: 'Buonasera', line: 'Prima di cena, due chiacchiere in italiano?' },
  { from: 22, when: 'Oggi · notte', hello: 'È tardi', line: 'Un ultimo ripasso e poi a letto?' },
];

/*
 * The greeting at the top of Oggi, or null without a name.
 * next: what the hero card suggests (a section or paper skill, as in TOCCA).
 * Returns { when, title, line, strong }: strong is the part of the line in bold.
 */
export function oggiGreeting(next, now = new Date()) {
  const name = firstName();
  if (!name) return null;
  const visitor = getVisitor();
  if (visitor && visitor.ts && dayKey(new Date(visitor.ts)) === dayKey(now)) {
    return { when: 'Il tuo primo giorno', title: `Iniziamo, ${name}!`, line: 'Il primo passo è qui sotto: dieci minuti, al tuo ritmo.' };
  }
  const away = daysAway(now);
  if (away >= 3) {
    return {
      when: 'Oggi',
      title: `Che bello rivederti, ${name}!`,
      line: `Sono passati ${inWords(away)} giorni:`,
      strong: TOCCA[next] ? `oggi tocca ${TOCCA[next]}.` : 'oggi si riparte da qui.',
    };
  }
  const hour = now.getHours();
  const slot = hour < 5 ? BY_HOUR[3] : [...BY_HOUR].reverse().find((s) => hour >= s.from);
  return { when: slot.when, title: `${slot.hello}, ${name}`, line: slot.line };
}
