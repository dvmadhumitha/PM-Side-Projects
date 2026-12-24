/*
 * Costruisci: from words to phrases to whole sentences (Parole tab).
 *
 * The content (src/data/costruisci.json) is written per level: the level sets
 * the length, and every phrase and sentence carries its tenses. The exam
 * chosen at the start picks the situations (five each: the three shared ones,
 * signing up for the exam, the dentist and the heating, and two of its own)
 * and, through GRAMMAR below, which of those tenses it asks for. Nothing here
 * touches the DOM, so the tests read this file in Node.
 *
 *   parole   choose the right form of a word (the article at A1-A2, the real
 *            word among made-up ones at B1-B2)
 *   frasi    tap the words of a phrase in order; one tile is a trap
 *   intere   one support less at each level (Board 41):
 *              A1  build the sentence with tiles, then choose it at another
 *                  time or for another person
 *              A2  build it, then type it at another time
 *              B1  type it from the English
 *              B2  say it from the English (typed where the phone cannot hear)
 *            A form the exam only asks you to recognise comes as a choice.
 */
import data from '../data/costruisci.json' with { type: 'json' };

export const STAGES = [
  { id: 'parole', title: 'Parole', en: 'Words', round: 6 },
  { id: 'frasi', title: 'Frasi', en: 'Phrases', round: 5 },
  { id: 'intere', title: 'Frasi intere', en: 'Whole sentences', round: 4 },
];
export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s]));
export const SITUATIONS = data.situations;

const LEVELS = Object.keys(data.levels);
const levelOf = (level) => (LEVELS.includes(level) ? level : 'A2');

/* ---------- the tenses ---------- */

/* Each tense once: its name, in Italian and English, and the family whose
 * colour it takes on screen (the five of Frasi · Tempi, plus two). */
export const TENSE = {
  pres: ['presente', 'present', 'presente'],
  impv: ['imperativo', 'imperative', 'presente'],
  ger: ['gerundio', 'gerund', 'presente'],
  pp: ['passato prossimo', 'present perfect', 'passato'],
  trap: ['trapassato prossimo', 'past perfect', 'passato'],
  gerp: ['gerundio passato', 'past gerund', 'passato'],
  imp: ['imperfetto', 'imperfect', 'imperfetto'],
  fut: ['futuro', 'future', 'futuro'],
  cond: ['condizionale', 'conditional', 'condizionale'],
  condp: ['condizionale passato', 'past conditional', 'condizionale'],
  cong: ['congiuntivo presente', 'present subjunctive', 'congiuntivo'],
  conge: ['congiuntivo presente', 'present subjunctive', 'congiuntivo'],
  congp: ['congiuntivo passato', 'perfect subjunctive', 'congiuntivo'],
  congi: ['congiuntivo imperfetto', 'imperfect subjunctive', 'congiuntivo'],
  congt: ['congiuntivo trapassato', 'pluperfect subjunctive', 'congiuntivo'],
  pass: ['forma passiva', 'passive', 'passivo'],
};

// From the first tenses a learner meets to the last: a sentence is "about" its latest one.
const ORDER = ['pres', 'impv', 'pp', 'imp', 'fut', 'cond', 'ger', 'trap', 'conge', 'cong', 'condp', 'congp', 'congi', 'gerp', 'congt', 'pass'];
export const featured = (tense) => (tense || []).reduce((best, [k]) => (ORDER.indexOf(k) > ORDER.indexOf(best) ? k : best), 'pres');

/* What each exam asks for, level by level: `make` you produce (type, say, or
 * build from tiles), `know` you only recognise, so it comes as a choice.
 *   CILS   Centro CILS, Università per Stranieri di Siena, the «Contenuti» of
 *          each level: A1 «riconoscimento della forma di cortesia vorrei»;
 *          UNO-B1 has neither futuro nor congiuntivo; DUE-B2 «forma passiva
 *          (solo riconoscimento)» and no congiuntivo trapassato.
 *   CELI   CVCL, Università per Stranieri di Perugia, «Descrizione delle
 *          competenze richieste»: Impatto (A1) the present of indicativo,
 *          imperativo and infinito; CELI 1 presente, passato prossimo, futuro
 *          and the formulaic condizionale; CELI 2 adds imperfetto, no
 *          congiuntivo; CELI 3 the passive, the congiuntivo, periodo ipotetico.
 *   PLIDA  Società Dante Alighieri: the Sillabo (A1 present actions and plans,
 *          no past; A2 past events and plans) and the Quaderni delle
 *          specifiche: B1 «congiuntivo presente del verbo essere in costruzioni
 *          di alta frequenza come penso/spero/credo/(mi) sembra che» (conge
 *          here), trapassato, futuro, periodo ipotetico of the first type; B2
 *          congiuntivo presente, passato, imperfetto, trapassato, gerundio
 *          presente e passato. The passive is not on its B2 list, so it is a
 *          choice there. */
export const GRAMMAR = {
  cils: {
    A1: { make: ['pres', 'pp', 'impv'], know: ['cond'] },
    A2: { make: ['pres', 'pp', 'imp', 'impv'], know: ['cond'] },
    B1: { make: ['pres', 'pp', 'imp', 'impv', 'cond'], know: [] },
    B2: { make: ['pres', 'pp', 'imp', 'trap', 'fut', 'cond', 'condp', 'cong', 'congi', 'impv'], know: ['pass'] },
  },
  celi: {
    A1: { make: ['pres', 'impv'], know: [] },
    A2: { make: ['pres', 'pp', 'fut', 'cond', 'impv'], know: [] },
    B1: { make: ['pres', 'pp', 'imp', 'fut', 'cond', 'impv'], know: [] },
    B2: { make: ['pres', 'pp', 'imp', 'trap', 'fut', 'cond', 'condp', 'cong', 'congp', 'congi', 'congt', 'impv', 'pass', 'ger'], know: [] },
  },
  plida: {
    A1: { make: ['pres', 'impv'], know: [] },
    A2: { make: ['pres', 'pp', 'imp', 'fut', 'cond', 'impv'], know: [] },
    B1: { make: ['pres', 'pp', 'imp', 'trap', 'fut', 'cond', 'impv', 'conge'], know: [] },
    B2: { make: ['pres', 'pp', 'imp', 'trap', 'fut', 'cond', 'condp', 'cong', 'congp', 'congi', 'congt', 'impv', 'ger', 'gerp'], know: ['pass'] },
  },
};

export const grammarFor = (exam, level) => (GRAMMAR[exam] || GRAMMAR.cils)[levelOf(level)];

// Every tense of it is on the list. The congiuntivo of essere after penso
// che & co. is one case of the congiuntivo, so a list with that has this too.
export const fits = (tense, list) => (tense || []).every(([k]) => list.includes(k) || (k === 'conge' && list.includes('cong')));

/* ---------- the pools ---------- */

// The situations for an exam, in order: the three shared ones, then its own.
export function situationsFor(exam) {
  return data.exams[exam] || data.exams.cils;
}

// How the last stage asks for a sentence at this level, for this exam.
export function modeFor(item, exam, level) {
  const lv = levelOf(level);
  const { make, know } = grammarFor(exam, lv);
  if (lv === 'A1') return 'choose-shift';
  if (lv === 'A2') return 'type-shift';
  if (fits(item.tense, make)) return lv === 'B1' ? 'type' : 'say';
  return item.wrong && fits(item.tense, [...make, ...know]) ? 'choose' : null;
}

// The ways a sentence can move at A1 (chosen, so a form only recognised will
// do) or at A2 (typed, so it must be one the exam asks you to produce).
function shiftsFor(item, exam, level) {
  const { make, know } = grammarFor(exam, level);
  const list = level === 'A1' ? [...make, ...know] : make;
  return (item.shifts || []).filter((sh) => fits(sh.tense, list));
}

// Every item of one stage for an exam and level, each tagged with its situation.
// Phrases and sentences whose tenses the exam does not ask for are left out.
export function poolFor(exam, level, stage) {
  const lv = levelOf(level);
  const levelData = data.levels[lv];
  const key = stage === 'parole' ? 'words' : stage === 'frasi' ? 'phrases' : 'sentences';
  const { make } = grammarFor(exam, lv);
  const items = situationsFor(exam).flatMap((sit) => (levelData[sit]?.[key] || []).map((item) => ({ ...item, sit })));
  if (stage === 'parole') return items;
  if (stage === 'frasi') return items.filter((p) => fits(p.tense, make));
  return items.flatMap((item) => {
    if (lv === 'A1' || lv === 'A2') {
      // The sentence itself is built from tiles, so the exam must ask for its tense.
      const shifts = fits(item.tense, make) ? shiftsFor(item, exam, lv) : [];
      return shifts.length ? [{ ...item, shifts, mode: modeFor(item, exam, lv) }] : [];
    }
    const mode = modeFor(item, exam, lv);
    return mode ? [{ ...item, mode }] : [];
  });
}

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The tense a sentence practises in the last stage: the one it moves to at
// A1-A2, its own latest one at B1-B2.
export const practised = (item) => featured(item.shift ? item.shift.tense : item.tense);

/* One round: a few items from the pool. In the last stage the round mixes
 * tenses: it draws as many different tenses as it can (at random, so none is
 * favoured) and finds a sentence for each, from a situation the round has not
 * had where possible; at A1-A2 each sentence moves to one of its shifts; at
 * most one sentence is a choice; and no situation comes twice in a row. */
export function roundFor(exam, level, stage, random = Math.random) {
  const size = STAGE_BY_ID[stage].round;
  const pool = poolFor(exam, level, stage);
  if (stage !== 'intere') return shuffle(pool, random).slice(0, size);

  // Every way a sentence can come: each of its shifts at A1-A2, itself at B1-B2.
  const options = shuffle(pool, random).flatMap((item) => (item.shifts ? shuffle(item.shifts, random).map((shift) => ({ ...item, shift })) : [item]));
  const tenses = shuffle([...new Set(options.map(practised))], random);
  let out = null;
  for (let k = Math.min(size, tenses.length); k > 0 && !out; k -= 1) {
    for (let attempt = 0; attempt < 6 && !out; attempt += 1) {
      out = sentencesFor((attempt ? shuffle(tenses, random) : tenses).slice(0, k), options);
    }
  }
  out = out || [];
  // Fewer tenses than places: fill up with what is left, new situations first.
  for (const newSit of [true, false]) {
    for (const o of options) {
      if (out.length >= size) break;
      const clash = out.some((x) => x.it === o.it) || (o.mode === 'choose' && out.some((x) => x.mode === 'choose'));
      if (!clash && !(newSit && out.some((x) => x.sit === o.sit))) out.push(o);
    }
  }
  return spread(out);
}

// One sentence for each tense, no sentence twice, one choice at most, new
// situations tried first; null when the tenses cannot all be had.
function sentencesFor(tenses, options) {
  const order = [...tenses].sort((a, b) => options.filter((o) => practised(o) === a).length - options.filter((o) => practised(o) === b).length);
  const out = [];
  const fill = (i) => {
    if (i === order.length) return true;
    const open = options.filter((o) => practised(o) === order[i] && !out.some((x) => x.it === o.it) && !(o.mode === 'choose' && out.some((x) => x.mode === 'choose')));
    const fresh = (o) => (out.some((x) => x.sit === o.sit) ? 1 : 0);
    for (const o of [...open].sort((a, b) => fresh(a) - fresh(b))) {
      out.push(o);
      if (fill(i + 1)) return true;
      out.pop();
    }
    return false;
  };
  return fill(0) ? out : null;
}

// The same items in the first order that never has one situation twice in a
// row, or as they were when no order can avoid it.
function spread(list) {
  const apart = (order) => order.every((item, i) => i === 0 || item.sit !== order[i - 1].sit);
  const orders = (rest) => (rest.length <= 1 ? [rest] : rest.flatMap((item, i) => orders([...rest.slice(0, i), ...rest.slice(i + 1)]).map((o) => [item, ...o])));
  return orders(list).find(apart) || list;
}

// The three choices of a word, in a random order.
export function wordChoices(item, random = Math.random) {
  return shuffle([item.it, ...item.wrong], random);
}

// The three sentences of a choice: the right one and its two wrong ones.
export function sentenceChoices(item, random = Math.random) {
  return shuffle([item.it, ...item.wrong], random);
}

/* Three sentences that differ in one place read as one sentence with a gap:
 * "Ieri ___ in comune." with «vado», «sono andata», «ho andato». Returns the
 * words before and after the gap and each sentence's own words for it, or
 * null when they differ in more than a few words or in more than one place. */
export function gapOf(sentences, most = 4) {
  const toks = sentences.map((s) => s.split(' '));
  let pre = 0;
  while (toks.every((t) => pre < t.length && t[pre] === toks[0][pre])) pre += 1;
  let suf = 0;
  while (toks.every((t) => suf < t.length - pre && t[t.length - 1 - suf] === toks[0][toks[0].length - 1 - suf])) suf += 1;
  const spans = toks.map((t) => t.slice(pre, t.length - suf).join(' '));
  if (spans.some((s) => !s || s.split(' ').length > most) || new Set(spans).size !== sentences.length) return null;
  let after = toks[0].slice(toks[0].length - suf).join(' ');
  // A full stop the three share belongs to the sentence, not to the choices.
  const end = spans[0].slice(-1);
  if (!after && /[.?!]/.test(end) && spans.every((s) => s.endsWith(end))) {
    return { before: toks[0].slice(0, pre).join(' '), after: end, spans: spans.map((s) => s.slice(0, -1)) };
  }
  return { before: toks[0].slice(0, pre).join(' '), after, spans };
}

// Words without the punctuation around them; apostrophes stay ("l'esame").
export function words(text) {
  return text
    .replace(/[.,!?;:«»"]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

// The tiles of a phrase: its words plus the trap, shuffled.
export function phraseTiles(item, random = Math.random) {
  return shuffle([...words(item.it), item.trap], random).map((text, i) => ({ id: i, text }));
}

// The tiles of a sentence: the phrase as one solid tile, the other words, and the trap.
export function sentenceParts(item) {
  const all = words(item.it);
  const phrase = words(item.phrase);
  const lower = all.map((w) => w.toLowerCase());
  const target = phrase.map((w) => w.toLowerCase());
  let at = -1;
  for (let i = 0; i + target.length <= lower.length; i += 1) {
    if (target.every((w, k) => lower[i + k] === w)) {
      at = i;
      break;
    }
  }
  if (at < 0) return all;
  return [...all.slice(0, at), all.slice(at, at + phrase.length).join(' '), ...all.slice(at + phrase.length)];
}

export function sentenceTiles(item, random = Math.random) {
  const parts = sentenceParts(item);
  const phrase = parts.find((p) => p.toLowerCase() === words(item.phrase).join(' ').toLowerCase());
  return shuffle([...parts, item.trap], random).map((text, i) => ({ id: i, text, solid: text === phrase }));
}

// Is the order of the tapped tiles the right one? Case does not count.
export function isRightOrder(answer, item, kind) {
  const target = kind === 'frasi' ? words(item.it) : sentenceParts(item);
  return answer.length === target.length && answer.every((t, i) => t.toLowerCase() === target[i].toLowerCase());
}

/* ---------- the typed answer ---------- */

/* Three verdicts, not two.
 *   right   what you wrote is an accepted answer
 *   near    it is almost that answer: a word out of place, an accent, a slip
 *           that is worth naming but is not a failure
 *   wrong   a different sentence
 * Some questions have no single right answer: "Quando vuoi fare l'esame?" is
 * true in January and in June. Words that are only a free choice (a month, a
 * day, a season, a number) never make an answer wrong; they come back as a
 * note instead. */

const APOSTROPHES = /[’‘`´]/g;
const PUNCTUATION = /[.,!?;:«»"“”()…–—-]/g;
const ACCENTS = /[̀-ͯ]/g;

const tidy = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(APOSTROPHES, "'")
    .replace(PUNCTUATION, ' ')
    // "L' affitto" is "L'affitto": phone keyboards put a space after the mark.
    .replace(/'\s+/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const fold = (text) => text.normalize('NFD').replace(ACCENTS, '');

// Words that stand for a free choice. Swapping one for another in the same
// family changes what you said, not whether it is Italian.
export const CHOICES = [
  ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  ['lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato', 'domenica'],
  ['primavera', 'estate', 'autunno', 'inverno'],
  ['mattina', 'pomeriggio', 'sera', 'notte'],
];

const CHOICE_NOTE = {
  0: ['il mese lo scegli tu', 'the month is yours to pick'],
  1: ['il giorno lo scegli tu', 'the day is yours to pick'],
  2: ['la stagione la scegli tu', 'the season is yours to pick'],
  3: ['il momento lo scegli tu', 'the time of day is yours to pick'],
};

const isNumber = (word) => /^\d+([.,]\d+)?$/.test(word);

// Both words name the same kind of thing, so either one is a fair answer.
// Returns the family's index, or -1.
function sameChoice(a, b) {
  if (a === b) return -1;
  // The same word spelt without its accent (venerdi / venerdì) is a slip, not a choice.
  if (fold(a) === fold(b)) return -1;
  if (isNumber(a) && isNumber(b)) return 9;
  for (let i = 0; i < CHOICES.length; i += 1) {
    const list = CHOICES[i];
    if (list.includes(fold(a)) && list.includes(fold(b))) return i;
  }
  return -1;
}

// Compare word by word, same length. Returns null when they are too far apart:
// more than two differences, or fewer than half the words shared — at which
// point it is a different sentence, not a slip.
function align(typedWords, targetWords) {
  if (typedWords.length !== targetWords.length) return null;
  const swaps = []; // free choices: not mistakes
  const fixes = []; // real differences, worth showing
  for (let i = 0; i < typedWords.length; i += 1) {
    const mine = typedWords[i];
    const theirs = targetWords[i];
    if (mine === theirs) continue;
    const family = sameChoice(mine, theirs);
    if (family >= 0) {
      swaps.push(family);
      continue;
    }
    fixes.push([mine, theirs, fold(mine) === fold(theirs) ? 'accent' : 'word']);
  }
  if (fixes.length > 2) return null;
  if (fixes.length * 2 >= typedWords.length) return null;
  return { swaps, fixes };
}

// One word too many, or one missing: still a slip. Drop each word of the longer
// side in turn and see whether the rest lines up exactly.
function alignOffByOne(typedWords, targetWords) {
  const longer = typedWords.length > targetWords.length ? typedWords : targetWords;
  const shorter = longer === typedWords ? targetWords : typedWords;
  if (longer.length - shorter.length !== 1 || shorter.length < 2) return null;
  for (let i = 0; i < longer.length; i += 1) {
    const without = longer.slice(0, i).concat(longer.slice(i + 1));
    const seen = longer === typedWords ? align(without, shorter) : align(shorter, without);
    if (seen && !seen.fixes.length) {
      const extra = longer === typedWords ? [longer[i], '', 'extra'] : ['', longer[i], 'missing'];
      return { swaps: seen.swaps, fixes: [extra] };
    }
  }
  return null;
}

function compare(typedWords, targetWords) {
  return align(typedWords, targetWords) || alignOffByOne(typedWords, targetWords);
}

export function checkTyped(answer, item) {
  const typed = tidy(answer);
  if (!typed) return { result: 'wrong', model: item.answers[0], fixes: [], notes: [] };

  const mine = typed.split(' ');
  let best = null;

  for (const accepted of item.answers) {
    const target = tidy(accepted);
    if (typed === target) return { result: 'right', model: accepted, fixes: [], notes: [] };

    const seen = compare(mine, target.split(' '));
    if (!seen) continue;
    const score = seen.fixes.length * 10 + seen.swaps.length;
    if (!best || score < best.score) best = { ...seen, score, model: accepted };
  }

  if (!best) return { result: 'wrong', model: item.answers[0], fixes: [], notes: [] };

  const notes = [...new Set(best.swaps)].map((f) => CHOICE_NOTE[f]).filter(Boolean);
  // Only free choices differ: what you wrote is simply true as well.
  if (!best.fixes.length) return { result: 'right', model: best.model, fixes: [], notes };
  // Only an accent is missing: the sentence is right, the spelling is worth a word.
  if (best.fixes.every(([, , kind]) => kind === 'accent')) {
    return { result: 'right', model: best.model, fixes: best.fixes, notes };
  }
  return { result: 'near', model: best.model, fixes: best.fixes, notes };
}

// A short line of samples for the stage card on the hub: the exam's own situation.
export function sampleFor(exam, level, stage) {
  const own = situationsFor(exam)[3];
  const mine = poolFor(exam, level, stage).filter((item) => item.sit === own);
  if (stage === 'intere') return mine[0]?.it || '';
  return mine.map((item) => item.it).join(' · ');
}

// The photo of each stage card: the exam's own situation, signing up, the heating.
export function stagePhoto(exam, stage) {
  const sits = situationsFor(exam);
  const sit = stage === 'parole' ? sits[3] : stage === 'frasi' ? sits[0] : sits[4];
  return SITUATIONS[sit].photo;
}

// The record in lv_done (exams/progress.js) for one stage at one exam and level.
export const doneId = (exam, level, stage) => `cos-${exam}-${level}-${stage}`;

/* ---------- the spoken answer ---------- */

/* What the microphone heard, checked like a typed answer. Phones write small
 * numbers as digits ("3 volte"), so digits become words on both sides first. */
const NUMBER_WORDS = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove', 'venti'];
const spell = (text) => String(text || '').replace(/\b\d{1,2}\b/g, (n) => NUMBER_WORDS[Number(n)] || n);
// Some engines drop the apostrophe of an elided word: "dall amministratore".
const ELIDED = /\b(l|un|dell|dall|all|nell|sull|quell|c|d)\s+(?=[aeiouàèéìòù])/gi;

export function checkSaid(heard, item) {
  return checkTyped(spell(heard).replace(ELIDED, "$1'"), { ...item, answers: item.answers.map(spell) });
}
