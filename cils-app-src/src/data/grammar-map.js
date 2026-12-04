/*
 * How Grammatica is organised: three segments, three cards each, then a short
 * list. Every row is a topic of exercises (the set ids of
 * grammar-exercises.json), optionally with a rule (an id of grammar-rules.json,
 * and the card to start from), or a translation set (translation-sets.json).
 * Every exercise set and every translation set appears exactly once
 * (checked by `npm test`).
 */
export const GRAMMAR_SEGMENTS = [
  {
    id: 'verbi',
    label: 'Verbi',
    cards: [
      {
        id: 'presente',
        title: 'Il presente',
        sample: 'sono · ho · mi chiamo',
        photo: 'in-cucina',
        rows: [
          { title: 'Essere e avere', sets: ['essav-1'], rule: 'presente', from: 2 },
          { title: 'Presente indicativo', sets: ['pres-1', 'pres-2'], rule: 'presente' },
          { title: 'Verbi riflessivi', sets: ['rifl-1'] },
          { title: 'C’è e ci sono', sets: ['cisono-1'] },
          { title: 'Verbi modali', sets: ['modal-1'], rule: 'modali' },
          { title: 'Negazione', sets: ['neg-1'], rule: 'negazione' },
        ],
      },
      {
        id: 'passato',
        title: 'Il passato',
        sample: 'ho visto · ero · sono andata',
        photo: 'dialogo-presentarsi',
        rows: [
          { title: 'Passato prossimo', sets: ['pp-1', 'pp-2'], rule: 'passato' },
          { title: 'Imperfetto', sets: ['imp-1'], rule: 'imperfetto' },
          { title: 'Imperfetto o passato prossimo?', sets: ['imp-2'], rule: 'tempi' },
          { title: 'Passato prossimo o presente?', sets: ['pp-pres-mix'] },
          { title: 'Traduci: i tempi', translation: 'tr-tempi' },
        ],
      },
      {
        id: 'futuro',
        title: 'Il futuro e l’imperativo',
        sample: 'farò · vieni!',
        photo: 'strada',
        rows: [
          { title: 'Futuro semplice', sets: ['fut-1'], rule: 'futuro' },
          { title: 'Imperativo', sets: ['imper-1'] },
        ],
      },
    ],
  },
  {
    id: 'parole',
    label: 'Parole',
    cards: [
      {
        id: 'articoli',
        title: 'Gli articoli',
        sample: 'il · lo · la · l’',
        photo: 'sugo',
        rows: [
          { title: 'Il, lo, l’, la', sets: ['art-1'], rule: 'articoli' },
          { title: 'Determinativi e indeterminativi', sets: ['art-2'], rule: 'articoli', from: 2 },
        ],
      },
      {
        id: 'preposizioni',
        title: 'Le preposizioni',
        sample: 'a · in · da · sul · nel',
        photo: 'dialogo-affitto',
        rows: [
          { title: 'A, in, da', sets: ['prep-1'], rule: 'preposizioni' },
          { title: 'Preposizioni articolate', sets: ['prep-2', 'prepart-1'], rule: 'preposizioni', from: 3 },
          { title: 'Preposizioni nelle foto', sets: ['prep-visual'], rule: 'preposizioni', from: 3 },
          { title: 'Traduci: le preposizioni', translation: 'tr-preposizioni' },
        ],
      },
      {
        id: 'pronomi',
        title: 'Pronomi e aggettivi',
        sample: 'lo · gli · mio · più… di',
        photo: 'famiglia',
        rows: [
          { title: 'Pronomi diretti', sets: ['pron-1'], rule: 'pronomi' },
          { title: 'Pronomi indiretti', sets: ['pron-2'], rule: 'pronomi', from: 1 },
          { title: 'Possessivi e dimostrativi', sets: ['poss-1'] },
          { title: 'Accordo dell’aggettivo', sets: ['agg-1'] },
          { title: 'Comparativi', sets: ['comp-1'] },
          { title: 'Traduci: i pronomi', translation: 'tr-pronomi' },
        ],
      },
    ],
  },
  {
    id: 'frasi',
    label: 'Frasi',
    cards: [
      {
        id: 'domande',
        title: 'Domande e ordine',
        sample: 'chi? · dove? · quando?',
        photo: 'presentarsi',
        rows: [
          { title: 'Parole interrogative', sets: ['inter-1'], rule: 'domande' },
          { title: 'L’ordine delle parole', sets: ['order-1'] },
          { title: 'Abbina le frasi', sets: ['match-1'] },
          { title: 'Domande e risposte', sets: ['match-2'] },
          { title: 'Trova l’errore', sets: ['error-1'] },
        ],
      },
      {
        id: 'testi',
        title: 'Testi da completare',
        sample: 'cittadinanza · salute · lavoro',
        photo: 'municipio',
        rows: [
          { title: 'Cittadinanza', sets: ['cloze-1'] },
          { title: 'Salute', sets: ['cloze-2'] },
          { title: 'Lavoro', sets: ['cloze-3'] },
        ],
      },
      {
        id: 'traduzioni',
        title: 'Traduzioni',
        sample: 'dall’inglese all’italiano',
        photo: 'cortesia',
        rows: [
          { title: 'Frasi per l’orale', translation: 'tr-orale' },
          { title: 'Frasi per la scrittura', translation: 'tr-scritto' },
          { title: 'Grammatica mista', translation: 'tr-mix' },
          { title: 'Situazioni d’esame', translation: 'tr-esame' },
          { title: 'I miei preferiti', translation: 'tr-preferiti' },
        ],
      },
    ],
  },
];

export const GRAMMAR_CARDS = GRAMMAR_SEGMENTS.flatMap((segment) => segment.cards.map((card) => ({ ...card, segment: segment.id })));

export const grammarCard = (id) => GRAMMAR_CARDS.find((card) => card.id === id) || null;
