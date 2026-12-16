/*
 * The exams the app prepares for, and what each one is made of.
 *
 * Adding an exam, or a level of one, is a new entry here: the picker, the
 * Prove tab and the practice screens are all drawn from this table. The
 * exercises themselves come from the level banks in src/data/level-*.json,
 * which are shared by every exam at that level: a paper names the bank
 * section (`skill`) it draws from.
 *
 * Facts (number of tasks, minutes, points, pass marks, word counts) are only
 * stated where the exam body's own published specification gives them. Sources:
 *   CILS   Linee guida, "Istruzioni per lo svolgimento delle prove", "Procedure di
 *          valutazione" and "Nuovo A2 Integrazione", Università per Stranieri di Siena
 *   CELI   "Descrizione della prova" and "Criteri di valutazione e punteggi", Università per Stranieri di Perugia
 *   PLIDA  "Quaderno delle specifiche", sample papers and the Regolamento, Società Dante Alighieri
 *
 * `score` is how a level is marked (checked 15 December 2026), drawn by
 * exams/ExamGuide.jsx. `parts` are the things that must each be passed, each
 * with its points (`max`) and pass mark (`pass`): every paper for CILS and
 * PLIDA; for CELI the written half, whose parts (`of`) add up together, and
 * the oral. `total` is the most points there are.
 */

// import.meta.env is there in the app's build; the tests read this file in Node.
const BASE_URL = (import.meta.env && import.meta.env.BASE_URL) || '/';
const img = (name) => `${BASE_URL}img/scenes/${name}.webp`;

const PHOTO = {
  ascolto: img('stazione'),
  lettura: img('biblioteca'),
  strutture: img('classe'),
  scrittura: img('ufficio'),
  orale: img('bar'),
};

const paper = (id, skill, title, en, detail, extra = {}) => ({ id, skill, title, en, detail, photo: PHOTO[skill], ...extra });

// Papers that are each passed on their own, all marked alike (CILS, PLIDA).
const each = (names, max, pass) => names.map(([name, en]) => ({ name, en, max, pass }));
// CELI's two halves: the written one adds up its parts.
const half = (name, en, max, pass, of = null) => ({ name, en, max, pass, ...(of ? { of: of.map(([n, m]) => ({ name: n, max: m })) } : {}) });

/* ---------- CILS: five papers, each one passed on its own ---------- */

const cilsPapers = (d, words) => [
  paper('ascolto', 'ascolto', 'Ascolto', 'Listening', d[0]),
  paper('lettura', 'lettura', 'Lettura', 'Reading', d[1]),
  paper('analisi', 'strutture', 'Analisi', 'Structures', d[2]),
  paper('scrittura', 'scrittura', 'Scrittura', 'Writing', d[3], { words }),
  paper('orale', 'orale', 'Orale', 'Speaking', d[4]),
];

const CILS_FIVE = [
  ['Ascolto', 'Listening'],
  ['Lettura', 'Reading'],
  ['Analisi delle strutture', 'Language structures'],
  ['Scrittura', 'Writing'],
  ['Orale', 'Speaking'],
];
const CILS_FOUR = CILS_FIVE.filter(([name]) => name !== 'Analisi delle strutture');

const CILS = {
  id: 'cils',
  name: 'CILS',
  body: 'Università per Stranieri di Siena',
  summary: '5 prove · soglia in ogni abilità',
  levels: {
    A1: {
      label: 'CILS A1',
      score: { title: 'CILS A1', parts: each(CILS_FIVE, 12, 7), total: 60 },
      papers: cilsPapers(['30 min', '30 min', '30 min', '30 min', 'circa 10 min']),
    },
    A2: {
      label: 'CILS A2',
      // The integration module (for the EU long-term permit), as marked since 2019.
      score: { title: 'CILS A2 Integrazione', parts: each(CILS_FOUR, 12, 7), total: 48 },
      // The original app: its own screens, coach, exam series and practice tests.
      legacy: true,
    },
    B1: {
      label: 'CILS UNO-B1',
      score: { title: 'CILS UNO-B1', parts: each(CILS_FIVE, 20, 11), total: 100 },
      papers: cilsPapers(
        ['3 prove · 30 min', '3 prove · 50 min', '4 prove · 1 ora', '2 prove · 1 ora e 10', '2 prove · circa 10 min'],
        [
          [100, 120],
          [50, 80],
        ],
      ),
    },
    B2: {
      label: 'CILS DUE-B2',
      score: { title: 'CILS DUE-B2', parts: each(CILS_FIVE, 20, 11), total: 100 },
      papers: cilsPapers(
        ['3 prove · 30 min', '3 prove · 50 min', '4 prove · 1 ora', '2 prove · 1 ora e 10', '2 prove · circa 10 min'],
        [
          [120, 140],
          [80, 100],
        ],
      ),
    },
  },
};

/* ---------- CELI: written booklets plus an oral, passed on the totals ---------- */

const celiPapers = (d) => [
  paper('lettura', 'lettura', 'Parte A · Lettura', 'Reading', d[0]),
  paper('scrittura', 'scrittura', 'Parte B · Scrittura', 'Writing', d[1]),
  paper('ascolto', 'ascolto', 'Parte C · Ascolto', 'Listening', d[2]),
  paper('orale', 'orale', 'Prova orale', 'Speaking', d[3]),
];

const CELI = {
  id: 'celi',
  name: 'CELI',
  body: 'Università per Stranieri di Perugia',
  summary: 'Scritto e orale · una soglia per ciascuno',
  levels: {
    A1: {
      label: 'CELI Impatto · A1',
      // Listening is tested in the oral, by the examiner: there is no listening paper.
      score: {
        title: 'CELI Impatto · A1',
        parts: [half('Scritto', 'Written', 16, 8, [['Lettura', 8], ['Scrittura', 8]]), half('Orale', 'Oral', 16, 8, [['Ascolto e parlato', 16]])],
        total: 32,
      },
      papers: [
        paper('lettura', 'lettura', 'Parte A · Lettura', 'Reading', 'Fascicolo scritto'),
        paper('scrittura', 'scrittura', 'Parte B · Scrittura', 'Writing', 'Fascicolo scritto'),
        paper('ascolto', 'ascolto', 'Ascolto', 'Listening', 'All’orale, con l’esaminatore'),
        paper('orale', 'orale', 'Prova orale', 'Speaking', 'Conversazione con l’esaminatore'),
      ],
    },
    A2: {
      label: 'CELI 1 · A2',
      score: {
        title: 'CELI 1 · A2',
        parts: [half('Scritto', 'Written', 90, 54, [['Lettura', 30], ['Scrittura', 20], ['Ascolto', 40]]), half('Orale', 'Oral', 40, 25)],
        total: 130,
      },
      papers: celiPapers(['2 ore insieme alla Parte B', '2 ore insieme alla Parte A', '20 min', '10 min']),
    },
    B1: {
      label: 'CELI 2 · B1',
      score: {
        title: 'CELI 2 · B1',
        parts: [half('Scritto', 'Written', 120, 72, [['Lettura', 40], ['Scrittura', 40], ['Ascolto', 40]]), half('Orale', 'Oral', 40, 22)],
        total: 160,
      },
      papers: celiPapers(['Fascicolo 1, con la Parte B', 'Fascicolo 1, con la Parte A', 'Fascicolo 2', 'Conversazione con l’esaminatore']),
    },
    B2: {
      label: 'CELI 3 · B2',
      score: {
        title: 'CELI 3 · B2',
        parts: [
          half('Scritto', 'Written', 140, 84, [['Lettura', 40], ['Scrittura', 40], ['Competenza linguistica', 20], ['Ascolto', 40]]),
          half('Orale', 'Oral', 60, 33),
        ],
        total: 200,
      },
      papers: [
        paper('lettura', 'lettura', 'Parte A · Lettura', 'Reading', 'Fascicolo 1, con la Parte B'),
        paper('scrittura', 'scrittura', 'Parte B · Scrittura', 'Writing', 'Fascicolo 1, con la Parte A'),
        paper('competenza', 'strutture', 'Parte C · Competenza linguistica', 'Use of Italian', 'Fascicolo 2'),
        paper('ascolto', 'ascolto', 'Parte D · Ascolto', 'Listening', 'Fascicolo 3'),
        paper('orale', 'orale', 'Prova orale', 'Speaking', 'Conversazione con l’esaminatore'),
      ],
    },
  },
};

/* ---------- PLIDA: four skills, 18 out of 30 in each ---------- */

const plidaPapers = (d, words) => [
  paper('ascoltare', 'ascolto', 'Ascoltare', 'Listening', d[0]),
  paper('leggere', 'lettura', 'Leggere', 'Reading', d[1]),
  paper('scrivere', 'scrittura', 'Scrivere', 'Writing', d[2], { words }),
  paper('parlare', 'orale', 'Parlare', 'Speaking', d[3]),
];

const PLIDA_PARTS = each(
  [
    ['Ascoltare', 'Listening'],
    ['Leggere', 'Reading'],
    ['Scrivere', 'Writing'],
    ['Parlare', 'Speaking'],
  ],
  30,
  18,
);
const plidaScore = (level) => ({ title: `PLIDA ${level}`, parts: PLIDA_PARTS, total: 120 });
const PLIDA_BASE = ['Risposte chiuse', 'Risposte chiuse', 'Testi brevi su traccia', 'Con l’intervistatore'];

const PLIDA = {
  id: 'plida',
  name: 'PLIDA',
  body: 'Società Dante Alighieri',
  summary: '4 abilità · 18 su 30 in ognuna',
  levels: {
    A1: { label: 'PLIDA A1', score: plidaScore('A1'), papers: plidaPapers(PLIDA_BASE) },
    A2: { label: 'PLIDA A2', score: plidaScore('A2'), papers: plidaPapers(PLIDA_BASE) },
    B1: {
      label: 'PLIDA B1',
      score: plidaScore('B1'),
      papers: plidaPapers(
        ['4 parti · 20 domande · circa 40 min', '4 parti · risposte chiuse', '2 parti · minimo di parole in ognuna', 'Presentazione, interazione, monologo'],
        [[110, 150]],
      ),
    },
    B2: {
      label: 'PLIDA B2',
      score: plidaScore('B2'),
      papers: plidaPapers(['4 parti · 18 domande · 50 min', '4 parti · 15 domande · 1 ora e 10', 'Testi su traccia', 'Con l’intervistatore']),
    },
  },
};

export const EXAMS = [CILS, CELI, PLIDA];
export const EXAM_BY_ID = Object.fromEntries(EXAMS.map((e) => [e.id, e]));
export const LEVELS = ['A1', 'A2', 'B1', 'B2'];

// What a new installation starts from, and what an unreadable saved choice falls back to.
export const DEFAULT_CHOICE = { exam: 'cils', level: 'A2' };

// The saved choice, checked against the table (an old or hand-edited value must not break the app).
export function resolveChoice(choice) {
  const exam = choice && EXAM_BY_ID[choice.exam];
  const level = exam && exam.levels[choice.level];
  if (!level) return { ...DEFAULT_CHOICE, examInfo: CILS, spec: CILS.levels.A2 };
  return { exam: exam.id, level: choice.level, examInfo: exam, spec: level };
}

export function choiceLabel(choice) {
  const exam = EXAM_BY_ID[choice.exam] || CILS;
  return `${exam.name} · ${choice.level}`;
}

// Which practice (a paper's `skill`) each marked part is.
const PART_SKILLS = {
  Ascolto: ['ascolto'],
  Ascoltare: ['ascolto'],
  Lettura: ['lettura'],
  Leggere: ['lettura'],
  'Analisi delle strutture': ['strutture'],
  'Competenza linguistica': ['strutture'],
  Scrittura: ['scrittura'],
  Scrivere: ['scrittura'],
  Orale: ['orale'],
  Parlare: ['orale'],
  'Ascolto e parlato': ['ascolto', 'orale'],
};

// The points a paper is marked on and the line to clear, for Progressi.
// A CELI written paper has no pass mark of its own (the written half passes on
// its total), so it gets the same share of its own points: 18 of 30 when the
// half needs 54 of 90.
export function markFor(score, skill) {
  const part = score.parts.find((p) => (PART_SKILLS[p.name] || []).includes(skill));
  if (part) return { max: part.max, pass: part.pass };
  for (const half of score.parts) {
    const sub = (half.of || []).find((o) => (PART_SKILLS[o.name] || []).includes(skill));
    if (!sub) continue;
    if (sub.max === half.max) return { max: half.max, pass: half.pass };
    return { max: sub.max, pass: Math.round((sub.max * half.pass) / half.max), shared: true };
  }
  return null;
}
