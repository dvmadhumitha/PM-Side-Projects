// Checks Frasi · Ogni giorno (src/data/phrase-dialogues.json): every group of the
// view has its talk; a conversation is six lines between you and the other
// person; a monologue is one question, then your answer; linking words are
// marked only in monologues; every line has its English and fits a bubble.
import { readFileSync } from 'node:fs';

const talks = JSON.parse(readFileSync(new URL('../src/data/phrase-dialogues.json', import.meta.url), 'utf8'));
const screen = readFileSync(new URL('../src/screens/Phrases.jsx', import.meta.url), 'utf8');
const giorno = screen.match(/id: 'giorno'[^\]]*ids: \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

const marks = (text) => text.match(/\[[^[\]]*\]/g) || [];
const balanced = (text) => /^[^[\]]*(\[[^[\]]+\][^[\]]*)*$/.test(text);
const SEGMENT = 13; // three segments side by side on a 360 px phone
const LINE = 70; // a bubble of two lines at most, three with EN on a small phone

check(giorno.length === 7, `Ogni giorno has ${giorno.length} groups, not 7`);
check(JSON.stringify(Object.keys(talks)) === JSON.stringify(giorno), `the talks are not the Ogni giorno groups in order: ${Object.keys(talks)}`);

let lines = 0;
let marked = 0;
const kinds = { dialogo: 0, monologo: 0 };
for (const [id, talk] of Object.entries(talks)) {
  check(talk.kind in kinds, `${id}: kind "${talk.kind}" is neither dialogo nor monologo`);
  kinds[talk.kind] = (kinds[talk.kind] || 0) + 1;
  check(talk.moments.length === 3, `${id}: ${talk.moments.length} moments, not 3`);
  const labels = new Set();
  for (const moment of talk.moments) {
    const where = `${id} · ${moment.label}`;
    check(moment.label && moment.label.length <= SEGMENT, `${where}: the label is empty or longer than ${SEGMENT} letters`);
    check(!labels.has(moment.label), `${where}: the label is used twice`);
    labels.add(moment.label);
    const who = moment.lines.map((l) => l.who);
    if (talk.kind === 'dialogo') {
      check(moment.lines.length === 6, `${where}: ${moment.lines.length} lines, not 6`);
      check(who.includes('tu') && who.includes('loro'), `${where}: both people must speak`);
    } else {
      check(who[0] === 'loro' && who.slice(1).every((w) => w === 'tu'), `${where}: a monologue is one question, then your lines`);
      check(who.length >= 4 && who.length <= 6, `${where}: ${who.length - 1} lines in the answer, not 3 to 5`);
    }
    for (const line of moment.lines) {
      lines += 1;
      const at = `${where} · "${line.it}"`;
      check(['tu', 'loro'].includes(line.who), `${at}: who is "${line.who}"`);
      check(Boolean(line.it && line.en), `${at}: Italian and English are needed`);
      check(/[.!?…]$/.test(line.it.replace(/\]$/, '')) && /[.!?…)]$/.test(line.en), `${at}: a line ends with . ! or ?`);
      check(!/\s{2}|^\s|\s$/.test(line.it + line.en), `${at}: extra spaces`);
      check(balanced(line.it) && !/[[\]]/.test(line.en), `${at}: a [mark] is open, empty or in the English`);
      check(talk.kind === 'monologo' || marks(line.it).length === 0, `${at}: marks belong to monologues`);
      check(line.it.replace(/[[\]]/g, '').length <= LINE, `${at}: longer than ${LINE} letters`);
      check(line.it.includes('{nome}') === line.en.includes('{nome}'), `${at}: {nome} must be in both languages or neither`);
      // the only slash is the learner's own ending (andato/a), which is said in their form
      check(!line.it.replace(/[A-Za-zàèéìòù]+o\/a\b/g, '').includes('/'), `${at}: a slash that is not an o/a ending`);
      marked += marks(line.it).length;
    }
  }
}
for (const [id, talk] of Object.entries(talks)) {
  if (talk.kind === 'monologo') {
    const answers = talk.moments.flatMap((m) => m.lines.filter((l) => l.who === 'tu'));
    check(answers.filter((l) => marks(l.it).length).length >= answers.length / 2, `${id}: fewer than half of the answer's lines show a linking word`);
  }
}

if (failures) {
  console.error(`\n${failures} problem(s) in the Frasi conversations.`);
  process.exit(1);
}
console.log(`  ok  frasi: ${kinds.dialogo} conversations and ${kinds.monologo} monologues, ${lines} lines, ${marked} linking words marked`);
