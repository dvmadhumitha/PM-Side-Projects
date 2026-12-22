/*
 * How Grammatica is organised: three segments, three cards each, then a short
 * list. Every row is a topic of exercises (the set ids of
 * grammar-exercises.json), optionally with a rule (an id of grammar-rules.json,
 * and the card to start from) or a step-by-step lesson (an id of lessons.json,
 * screens/Lesson.jsx), or a translation set (translation-sets.json). `level`:
 * the first level the topic is for; below it the row waits, faded.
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
        sample: 'sono · faccio · sto facendo',
        photo: 'in-cucina',
        rows: [
          { title: 'Essere e avere', sets: ['essav-1'], rule: 'presente', from: 2 },
          { title: 'Presente indicativo', sets: ['pres-1', 'pres-2'], lesson: 'presente' },
          { title: 'Sto facendo', sets: [], lesson: 'gerundio', level: 'A2' },
          { title: 'Verbi riflessivi', sets: ['rifl-1'] },
          { title: 'C’è e ci sono', sets: ['cisono-1'] },
          { title: 'Verbi modali', sets: ['modal-1'], rule: 'modali' },
        ],
      },
      {
        id: 'passato',
        title: 'Il passato',
        sample: 'ho fatto · facevo · avevo fatto',
        photo: 'dialogo-presentarsi',
        rows: [
          { title: 'La mappa dei tempi', sets: [], lesson: 'mappa' },
          { title: 'Passato prossimo', sets: ['pp-1', 'pp-2', 'pp-pres-mix'], lesson: 'passato' },
          { title: 'Imperfetto', sets: ['imp-1'], lesson: 'imperfetto', level: 'A2' },
          { title: 'Foto o video?', sets: ['imp-2'], lesson: 'fotovideo', level: 'A2' },
          { title: 'Trapassato', sets: [], lesson: 'trapassato', level: 'B1' },
          { title: 'Passato remoto', sets: [], lesson: 'remoto', level: 'B2' },
        ],
      },
      {
        id: 'futuro',
        title: 'Futuro e desideri',
        sample: 'farò · farei · che faccia · fai!',
        photo: 'strada',
        rows: [
          { title: 'Futuro', sets: ['fut-1'], lesson: 'futuro', level: 'A2' },
          { title: 'Condizionale', sets: [], lesson: 'condizionale', level: 'A2' },
          { title: 'Congiuntivo', sets: [], lesson: 'congiuntivo', level: 'B1' },
          { title: 'Se avessi, farei', sets: [], lesson: 'congiuntivo', from: 2, level: 'B2' },
          { title: 'Imperativo', sets: ['imper-1'], lesson: 'imperativo', level: 'A2' },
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
          { title: 'Preposizioni articolate', sets: ['prep-2', 'prepart-1'], lesson: 'prep' },
          { title: 'Preposizioni nelle foto', sets: ['prep-visual'], lesson: 'prep', from: 4 },
          { title: 'Traduci: le preposizioni', translation: 'tr-preposizioni' },
        ],
      },
      {
        id: 'pronomi',
        title: 'Pronomi e aggettivi',
        sample: 'lo · gli · mio · più… di',
        photo: 'famiglia',
        rows: [
          { title: 'I pronomi, da zero', sets: [], lesson: 'pronomi' },
          { title: 'Diretti e indiretti', sets: ['pron-1', 'pron-2'], lesson: 'pronomi', from: 1, level: 'A2' },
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
        title: 'Domande e frasi',
        sample: 'chi? · dove? · quando?',
        photo: 'presentarsi',
        rows: [
          { title: 'Parole interrogative', sets: ['inter-1'], rule: 'domande' },
          { title: 'Negazione', sets: ['neg-1'], rule: 'negazione' },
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
          { title: 'I tempi', translation: 'tr-tempi' },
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
