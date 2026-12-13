/*
 * The scenes of Vita a Milano, in order: what the list shows, and who is
 * talking to whom (the AI's marks and its rare replies use the last two).
 * The scenes themselves, with their sets and their lines, are in engine.js
 * and content.json.
 */
export const VITA_SEGMENTS = [
  { id: 'giorno', label: 'Il primo giorno' },
  { id: 'mese', label: 'Il primo mese' },
];

export const VITA_CHAPTERS = [
  {
    id: 'taxi',
    segment: 'giorno',
    title: 'In taxi',
    en: 'By taxi',
    line: 'Dalla stazione a casa',
    photo: 'stazione',
    role: 'a chatty Milanese taxi driver who is proud of Milan and likes giving tips',
    me: 'a passenger who has just arrived in Milan',
  },
  {
    id: 'bar',
    segment: 'giorno',
    title: 'Al bar',
    en: 'At the café',
    line: 'Il primo caffè',
    photo: 'bar',
    role: 'a friendly, quick barista in a neighbourhood bar in Milan',
    me: 'a customer who moved to the neighbourhood today',
  },
  {
    id: 'metro',
    segment: 'giorno',
    title: 'In metro',
    en: 'On the metro',
    line: 'Verso il Duomo',
    photo: 'duomo',
    role: 'a helpful station assistant in the Milan metro',
    me: 'a newcomer taking the Milan metro for the first time',
  },
  {
    id: 'spesa',
    segment: 'mese',
    title: 'Al supermercato',
    en: 'At the supermarket',
    line: 'Al banco dei salumi',
    photo: 'salumeria',
    role: 'a cheerful assistant at the deli counter of a supermarket in Milan',
    me: 'a customer buying cold cuts and cheese for the first time in Italy',
  },
  {
    id: 'comune',
    segment: 'mese',
    title: 'In Comune',
    en: 'At the town hall',
    line: 'La residenza',
    photo: 'municipio',
    role: 'a patient clerk at the registry office (Anagrafe) of the Comune di Milano',
    me: 'a newcomer declaring their residence in Milan',
  },
  {
    id: 'medico',
    segment: 'mese',
    title: 'Dal medico',
    en: 'At the doctor’s',
    line: 'Febbre e mal di gola',
    photo: 'medico',
    role: 'a calm, kind family doctor (medico di base) in Milan',
    me: 'a patient who has had a fever and a sore throat for two days',
  },
  {
    id: 'casa',
    segment: 'mese',
    title: 'La casa',
    en: 'A flat to rent',
    line: 'Un bilocale da vedere',
    photo: 'soggiorno',
    role: 'a friendly estate agent showing a flat for rent in Milan',
    me: 'someone looking for a flat to rent in Milan',
  },
];

export const VITA_BY_ID = Object.fromEntries(VITA_CHAPTERS.map((c) => [c.id, c]));

// The scene that follows, for "the next scene" at the end of one.
export function nextChapter(id) {
  const i = VITA_CHAPTERS.findIndex((c) => c.id === id);
  return i >= 0 && i < VITA_CHAPTERS.length - 1 ? VITA_CHAPTERS[i + 1] : null;
}

// The film has two scripts: A1 and A2 play the A2 one, B1 and B2 the B1 one.
export const scriptLevel = (level) => (level === 'B1' || level === 'B2' ? 'B1' : 'A2');
