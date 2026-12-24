// Checks "Perché?" (src/exams/why.js): the questions it offers for a sentence
// are the ones that sentence actually raises, each arrives already answered in
// Italian and English, never more than three, and the model is only ever asked
// for something the learner typed.
import { askPrompt, freeChoiceIn, questionsFor, splitAnswer } from '../src/exams/why.js';

let failures = 0;
const check = (ok, what) => {
  if (!ok) {
    console.error(`  FAIL  ${what}`);
    failures += 1;
  }
};

const ids = (s) => questionsFor(s).map((q) => q.id);

// The sentence from the screenshots.
const exam = "Vorrei fare l'esame a giugno.";
check(ids(exam).includes('elisione'), "l'esame raises the apostrophe");
check(ids(exam).includes('vorrei'), 'vorrei raises vorrei vs voglio');
check(ids(exam).includes('a-mese'), 'a giugno raises a vs in');

// Each is answered, in both languages, with no empty text.
for (const sentence of [exam, "L'affitto costa 600 euro al mese.", 'Ieri sono andata al mercato.', 'Ho chiamato il dottore.', 'Ci vogliono due ore.', 'Qui si mangia bene.']) {
  const qs = questionsFor(sentence);
  check(qs.length > 0, `"${sentence}" raises at least one question`);
  check(qs.length <= 3, `"${sentence}" raises no more than three (got ${qs.length})`);
  for (const q of qs) {
    check(Boolean(q.q && q.qEn && q.a && q.aEn), `"${sentence}" \u2192 ${q.id}: question and answer, both languages`);
    check(!/undefined|\[object/.test(q.q + q.a), `"${sentence}" \u2192 ${q.id}: nothing leaked into the text`);
  }
}

// The right auxiliary question, not both.
check(ids('Ieri sono andata al mercato.').includes('passato'), 'sono andata asks about essere');
check(!ids('Ho chiamato il dottore.').includes('passato'), 'ho chiamato does not ask about essere');
check(ids('Ho chiamato il dottore.').includes('avere'), 'ho chiamato asks about avere');

// A free choice is spotted and named.
const free = freeChoiceIn('Vorrei fare l\u2019esame a giugno.');
check(free && free.found === 'giugno', 'giugno is seen as a free choice');
check(freeChoiceIn('Il gatto dorme.') === null, 'an ordinary sentence has no free choice');

// A sentence with nothing to say about it asks the model instead, not nonsense.
check(questionsFor('Il gatto dorme.').length === 0, 'nothing invented for a plain sentence');
check(questionsFor('').length === 0, 'no sentence, no questions');

// What the model is asked.
const prompt = askPrompt(exam, 'Posso dire a gennaio?', 'I would like to take the exam in June.');
check(prompt.length === 2 && prompt[0].role === 'system', 'the prompt is a system line and the question');
check(prompt[1].content.includes(exam) && prompt[1].content.includes('gennaio'), 'the prompt carries the sentence and the question');
check(/EN:/.test(prompt[0].content), 'the model is told to give the English too');

// Splitting its reply.
const split = splitAnswer('S\u00ec, va benissimo.\nEN: Yes, that is fine.');
check(split.it === 'S\u00ec, va benissimo.', `the Italian is kept, got "${split.it}"`);
check(split.en === 'Yes, that is fine.', `the English is kept, got "${split.en}"`);
const only = splitAnswer('Solo italiano.');
check(only.it === 'Solo italiano.' && only.en === '', 'a reply with no English still works');

if (failures) {
  console.error(`why: ${failures} failure(s)`);
  process.exit(1);
}
console.log('why: all checks passed');
