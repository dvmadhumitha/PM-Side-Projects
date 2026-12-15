/*
 * What the AI examiners are told about the learner's exam and level. src/app.js
 * builds every examiner prompt from this (role-play, its evaluation, speaking
 * and writing marks, the translation check); they all used to say CILS A2.
 *
 *   examinerFor(choice)  the exam as an examiner names it: "CELI 2 (B1)",
 *                        "CILS UNO-B1", "PLIDA B2"; CILS A2 keeps its module
 *   LEVEL_STANDARD       what a candidate at each CEFR level can do (English,
 *                        for the marking prompts)
 *   LEVEL_SPEECH         how the role-play character speaks at each level
 *                        (Italian, for the character's instructions)
 */
import { resolveChoice } from './catalog.js';

export function examinerFor(choice) {
  const c = resolveChoice(choice);
  const base = c.spec.label.split(' · ')[0];
  return {
    level: c.level,
    base,
    name: base.includes(c.level) ? base : `${base} (${c.level})`,
    module: c.exam === 'cils' && c.level === 'A2' ? 'integrazione' : '',
  };
}

export const LEVEL_STANDARD = {
  A1: 'A1 is the first level: the candidate uses isolated words, memorised phrases and very simple sentences about personal, familiar things. Errors are expected, and short answers are normal.',
  A2: 'A2 is elementary: the candidate handles simple, routine tasks and direct exchanges of information on familiar topics with basic sentence patterns. Errors are expected and tolerated.',
  B1: 'B1 is intermediate: the candidate deals with familiar topics in connected sentences, describes experiences and events, and briefly gives reasons for opinions and plans. Errors occur, but the meaning stays clear; one-sentence answers are weak at B1.',
  B2: 'B2 is upper intermediate: the candidate communicates with fluency and some spontaneity, explains a viewpoint with advantages and disadvantages, and gives clear, detailed descriptions with good grammatical control and a range of linking words. Short, simple answers are weak at B2, and errors that cause misunderstanding count heavily.',
};

export const LEVEL_SPEECH = {
  A1: "Livello A1: frasi brevissime (al massimo 8-10 parole), parole di tutti i giorni, quasi solo il presente. Una domanda semplice per volta; se l'utente non capisce, ripeti più piano o offri due possibilità tra cui scegliere.",
  A2: 'Livello A2: frasi corte e chiare, lessico quotidiano, presente/passato prossimo. Niente congiuntivo, niente frasi lunghe.',
  B1: 'Livello B1: italiano quotidiano e naturale, frasi complete; usa anche imperfetto, futuro e condizionale. Chiedi esperienze, motivi e opinioni, con qualche domanda di approfondimento.',
  B2: "Livello B2: italiano naturale e scorrevole, come con un adulto madrelingua, anche con congiuntivo e connettivi. Chiedi di spiegare, motivare e confrontare; se serve, fai un'obiezione cortese.",
};
