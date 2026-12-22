// The map of the app: which photo, words and bottom tab belong to each screen.
// Screen ids are the same #hash names the app has always used, so old links work.

const img = (path) => `${import.meta.env.BASE_URL}img/${path}`;

export const PHOTOS = {
  stazione: img('scenes/stazione.webp'),
  biblioteca: img('scenes/biblioteca.webp'),
  ufficio: img('scenes/ufficio.webp'),
  bar: img('scenes/bar.webp'),
  classe: img('scenes/classe.webp'),
  medico: img('scenes/medico.webp'),
  strada: img('scenes/strada.webp'),
  parco: img('scenes/parco.webp'),
  supermercato: img('scenes/supermercato.webp'),
  toscana: img('regions/toscana.webp'),
};

// The four exam papers, plus grammar and the exam itself: the "Prove" tab.
export const PROVE = [
  {
    id: 'ascolto',
    title: 'Ascolto',
    en: 'Listening',
    photo: PHOTOS.stazione,
    blurb: 'Come all’esame: ascolti un dialogo, un annuncio o un messaggio, poi rispondi.',
  },
  {
    id: 'lettura',
    title: 'Lettura',
    en: 'Reading',
    photo: PHOTOS.biblioteca,
    blurb: 'Tre tipi di esercizio, come all’esame CILS A2.',
  },
  {
    id: 'scrittura',
    title: 'Scrittura',
    en: 'Writing',
    photo: PHOTOS.ufficio,
    blurb: 'Produzione scritta A2: dalla semplicità alla fluidità.',
  },
  {
    id: 'orale',
    title: 'Orale',
    en: 'Speaking',
    photo: PHOTOS.bar,
    blurb: 'Dalla presentazione alla conversazione spontanea.',
  },
  {
    id: 'grammatica',
    title: 'Grammatica',
    en: 'Grammar',
    photo: PHOTOS.classe,
    blurb: 'La grammatica che serve per l’esame, un tema alla volta.',
  },
  {
    id: 'esame',
    title: 'Esame',
    en: 'Exam practice',
    photo: PHOTOS.strada,
    blurb: 'La serie d’esame in tre giorni, l’esame quotidiano e i test completi.',
  },
];

export const PROVE_BY_ID = Object.fromEntries(PROVE.map((p) => [p.id, p]));

// The "continue from here" card on Oggi has its own photo, so it never repeats the tile below it.
export const RESUME_PHOTO = {
  ascolto: img('scenes/telefono.webp'),
  lettura: img('scenes/via-negozi.webp'),
  scrittura: img('scenes/colleghi.webp'),
  orale: img('scenes/cortesia.webp'),
  grammatica: img('scenes/presentarsi.webp'),
  strutture: img('scenes/presentarsi.webp'),
  esame: img('scenes/municipio.webp'),
};

// The tools on the "Parole" tab. Each opens on its own screen, so the phone's
// back button returns to this list. dict and ref keep their old addresses.
export const PAROLE = [
  {
    id: 'carte',
    title: 'Carte',
    en: 'Flashcards',
    photo: PHOTOS.biblioteca,
    blurb: 'Ripassa le parole a mazzi, poi fai il quiz.',
    group: 'impara',
  },
  {
    id: 'costruisci',
    title: 'Costruisci',
    en: 'Build sentences',
    photo: img('scenes/dialogo-amici-piano.webp'),
    blurb: 'Dalle parole alle frasi, al tuo livello.',
    group: 'impara',
  },
  {
    id: 'visivo',
    title: 'Visivo',
    en: 'Picture dictionary',
    photo: img('scenes/soggiorno.webp'),
    blurb: 'Tocca gli oggetti nelle foto e ascolta come si chiamano.',
    group: 'impara',
  },
  {
    id: 'frasi',
    title: 'Frasi',
    en: 'Useful phrases',
    photo: PHOTOS.bar,
    blurb: 'Frasi pronte per ogni situazione, da ascoltare.',
    group: 'impara',
  },
  {
    id: 'ref',
    title: 'Numeri',
    en: 'Numbers & dates',
    photo: PHOTOS.supermercato,
    blurb: 'Numeri, prezzi, ore e date da ascoltare, più l’alfabeto.',
    group: 'impara',
  },
  {
    id: 'dict',
    title: 'Dizionario',
    en: 'Dictionary',
    photo: PHOTOS.ufficio,
    blurb: 'Cerca una parola, in italiano o in inglese.',
    group: 'cerca',
  },
  {
    id: 'scopri',
    title: 'Scopri',
    en: 'Photo explorer',
    photo: PHOTOS.strada,
    blurb: 'Carica una foto e scopri come si chiamano le cose.',
    group: 'cerca',
  },
];

export const PAROLE_BY_ID = Object.fromEntries(PAROLE.map((p) => [p.id, p]));

// One phrase group (#frasi-medico), one Visivo room (#visivo-cucina) or one Costruisci stage (#costruisci-frasi).
export const isParoleDetail = (route) =>
  route.startsWith('frasi-') || route.startsWith('visivo-') || route.startsWith('ref-') || route.startsWith('costruisci-');

// Where the coach's suggestions point, so the home card can show the right photo.
export const TARGET_SECTION = {
  writing: 'scrittura',
  speaking: 'orale',
  ascoltop: 'ascolto',
  dialogues: 'ascolto',
  shadow: 'ascolto',
  esaminatore: 'orale',
  reading: 'lettura',
  exercises: 'grammatica',
  daily: 'esame',
  serie: 'esame',
  exam: 'esame',
};

// Which bottom tab is lit for a given screen.
export function tabFor(route) {
  if (route === 'home') return 'home';
  if (route === 'progressi') return 'progressi';
  if (route === 'explore') return 'explore';
  if (route === 'vocabolario' || PAROLE_BY_ID[route] || isParoleDetail(route)) return 'vocabolario';
  return 'prove';
}
