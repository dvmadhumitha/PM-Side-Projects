/*
 * "Perché?": the questions worth asking about a sentence, answered from what
 * the app already knows.
 *
 * The point is the budget. The AI gatekeeper (allora-ai/worker.js) allows
 * twenty calls a person a day, shared with the examiner and the writing marks,
 * so a widget that asked the model every time would eat the day in a few
 * minutes. Instead the obvious questions are recognised here, from the shape
 * of the sentence itself, and answered offline and instantly. Only a question
 * the learner types goes to the model.
 *
 * Every answer is written for someone at A1-B2: one idea, no grammar jargon
 * the exam does not use, and English underneath.
 */
import { CHOICES } from './costruisci.js';

const has = (text, re) => re.test(text);

/* Each rule: does this sentence raise the question, and what is the answer.
 * `pick` returns the words the question is about, so it can be quoted. */
const RULES = [
  {
    id: 'elisione',
    pick: (t) => (t.match(/\b(l|un|dell|all|nell|dall|sull|quell|bell)['’]\s*\w+/i) || [])[0],
    q: (w) => [`Perché «${w}» con l'apostrofo?`, `Why «${w}» with an apostrophe?`],
    a: () => [
      "Davanti a una vocale l'articolo perde la sua: lo esame diventa l'esame, la ora diventa l'ora. Si fa sempre, anche parlando.",
      "Before a vowel the article drops its own: lo esame becomes l'esame, la ora becomes l'ora. It always happens, in speech too.",
    ],
  },
  {
    id: 'vorrei',
    pick: (t) => (has(t, /\bvorrei\b/i) ? 'vorrei' : null),
    q: () => ['Perché «vorrei» e non «voglio»?', 'Why «vorrei» and not «voglio»?'],
    a: () => [
      "Tutti e due si dicono. «Voglio» è diretto: lo dici a un amico. «Vorrei» è più gentile, e all'esame o allo sportello parli con un impiegato — quindi «vorrei».",
      'Both are correct. «Voglio» is direct — for a friend. «Vorrei» is politer, and at the exam or a counter you are speaking to an official, so «vorrei».',
    ],
  },
  {
    id: 'passato',
    pick: (t) => (t.match(/\b(sono|sei|è|siamo|siete|sono)\s+(andat|venut|arrivat|tornat|stat|uscit|entrat|nat|partit)\w*/i) || [])[0],
    q: () => ['Perché «sono» e non «ho»?', 'Why «sono» and not «ho»?'],
    a: () => [
      "I verbi di movimento e di cambiamento (andare, venire, arrivare, tornare, nascere, essere) vogliono essere. E con essere la parola finisce come chi parla: sono andata, sono andato.",
      'Verbs of movement and change (andare, venire, arrivare, tornare, nascere, essere) take essere. And with essere the ending matches the speaker: sono andata, sono andato.',
    ],
  },
  {
    id: 'avere',
    pick: (t) => (t.match(/\b(ho|hai|ha|abbiamo|avete|hanno)\s+\w+(ato|uto|ito)\b/i) || [])[0],
    q: () => ['Perché «ho» e non «sono»?', 'Why «ho» and not «sono»?'],
    a: () => [
      "Quasi tutti i verbi vogliono avere: ho mangiato, ho chiamato, ho fatto. Con avere la parola non cambia, qualunque cosa tu sia.",
      'Most verbs take avere: ho mangiato, ho chiamato, ho fatto. With avere the ending never changes, whoever you are.',
    ],
  },
  {
    id: 'ci-vuole',
    pick: (t) => (t.match(/\bci\s+(vuole|vogliono|sono|è)\b/i) || [])[0],
    q: (w) => [`Che cosa vuol dire «${w}»?`, `What does «${w}» mean?`],
    a: () => [
      "«Ci vuole» è per una cosa sola, «ci vogliono» per più di una: ci vuole un'ora, ci vogliono due ore. «C'è» e «ci sono» dicono invece che una cosa esiste.",
      '«Ci vuole» is for one thing, «ci vogliono» for more than one: ci vuole un’ora, ci vogliono due ore. «C’è» and «ci sono» say instead that something is there.',
    ],
  },
  {
    id: 'a-mese',
    pick: (t) => (t.match(/\ba\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b/i) || [])[0],
    q: () => ['Perché «a giugno» e non «in giugno»?', 'Why «a giugno» and not «in giugno»?'],
    a: () => [
      "Con i mesi si dice «a»: a giugno, a settembre. «In» si usa per gli anni e le stagioni: nel 2027, in estate.",
      'With months you say «a»: a giugno, a settembre. «In» is for years and seasons: nel 2027, in estate.',
    ],
  },
  {
    id: 'si-impersonale',
    pick: (t) => (t.match(/\bsi\s+(dice|può|fa|mangia|paga|parla)\b/i) || [])[0],
    q: (w) => [`Perché «${w}» senza soggetto?`, `Why «${w}» with nobody doing it?`],
    a: () => [
      "«Si» vale per tutti, come l'inglese «you» quando non parli di una persona precisa: qui si mangia bene, come si dice?",
      '«Si» stands for everyone, like English «you» when you mean people in general: qui si mangia bene, come si dice?',
    ],
  },
];

/* When the accepted answers differ only in a word that is a free choice — a
 * month, a day, a season — the learner may pick any of them, and should be
 * told so rather than marked down. */
export function freeChoiceIn(sentence) {
  const words = String(sentence || '')
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/);
  for (const family of CHOICES) {
    const found = words.find((w) => family.includes(w));
    if (found) return { found, family };
  }
  return null;
}

/* Two or three questions for this sentence, each already answered. Never more
 * than three: the sheet is for the thing you were about to ask, not a lesson. */
export function questionsFor(sentence) {
  const text = String(sentence || '');
  const out = [];
  for (const rule of RULES) {
    if (out.length >= 3) break;
    const hit = rule.pick(text);
    if (!hit) continue;
    const [q, qEn] = rule.q(hit);
    const [a, aEn] = rule.a(hit);
    out.push({ id: rule.id, q, qEn, a, aEn });
  }
  const free = freeChoiceIn(text);
  if (free && out.length < 3) {
    const others = free.family.filter((w) => w !== free.found).slice(0, 2);
    out.push({
      id: 'scelta',
      q: `Posso dire «${others[0]}» invece di «${free.found}»?`,
      qEn: `Can I say «${others[0]}» instead of «${free.found}»?`,
      a: `Sì. ${free.found} · ${others.join(' · ')} — qui lo scegli tu, la frase resta giusta.`,
      aEn: 'Yes. This word is your choice; the sentence stays right either way.',
    });
  }
  return out;
}

// What the model is asked, when the learner types a question of their own.
export function askPrompt(sentence, question, english) {
  return [
    {
      role: 'system',
      content:
        'You are a calm Italian teacher helping an adult prepare for the CILS A2/B1 exam. ' +
        'Answer in Italian in at most three short sentences, then the same answer in English on a new line after "EN: ". ' +
        'No grammar jargon beyond what a textbook at this level uses. No greetings, no praise, no follow-up questions. ' +
        'If the learner is right, say so plainly.',
    },
    {
      role: 'user',
      content: `La frase: "${sentence}"${english ? ` (in inglese: "${english}")` : ''}\nLa domanda: ${question}`,
    },
  ];
}

// The model's reply, split into the Italian and the English it was asked for.
export function splitAnswer(reply) {
  const text = String(reply || '').trim();
  const at = text.search(/\bEN:\s*/);
  if (at < 0) return { it: text, en: '' };
  return { it: text.slice(0, at).trim(), en: text.slice(at).replace(/^\s*EN:\s*/, '').trim() };
}
