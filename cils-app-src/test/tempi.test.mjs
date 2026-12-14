// Checks Frasi · Tempi (src/data/tense-compare.json and phrases-by-tense.json):
// every sentence comes in the five tenses in time order, the line on screen is
// the line that is spoken (less its time word), every photo exists, and every
// phrase marks its tense's verb with the phrase itself unchanged.
import { existsSync, readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));
const situations = read('tense-compare.json');
const tenses = read('phrases-by-tense.json');
const ORDER = ['imperfetto', 'passato', 'presente', 'futuro', 'condizionale'];

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

const unmark = (text) => text.replace(/[[\]]/g, '');
const balanced = (text) => /^[^[\]]*(\[[^[\]]+\][^[\]]*)+$/.test(text);
// "andato/a" as the learner says it, then lower case without punctuation.
const forWho = (text, who) => text.replace(/([A-Za-zàèéìòù]+)o\/a\b/g, (_, stem) => `${stem}${who === 'm' ? 'o' : 'a'}`);
const plain = (text) =>
  text
    .toLowerCase()
    .replace(/[.,!?;:—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ids = new Set();
for (const s of situations) {
  check(!ids.has(s.id), `${s.id}: the id is used twice`);
  ids.add(s.id);
  check(Boolean(s.title), `${s.id}: no title`);
  check(existsSync(new URL(`../../cils-app/img/${s.img}`, import.meta.url)), `${s.id}: photo ${s.img} missing`);
  check(s.rows.map((r) => r.t).join() === ORDER.join(), `${s.id}: the tenses are not ${ORDER.join(', ')}`);
  for (const r of s.rows) {
    const where = `${s.id} · ${r.t}`;
    check(Boolean(r.cue && r.rest && r.en), `${where}: cue, rest and English are needed`);
    check(balanced(r.verb), `${where}: the verb marks no part, or its brackets don't match: ${r.verb}`);
    for (const who of typeof r.say === 'string' ? ['f'] : ['f', 'm']) {
      const said = typeof r.say === 'string' ? r.say : r.say[who];
      const shown = forWho(`${r.cue} ${unmark(r.verb)} ${r.rest}`, who);
      check(plain(said) === plain(shown), `${where} (${who}): says "${said}" but shows "${shown}"`);
    }
  }
}

let phrases = 0;
for (const group of tenses) {
  for (const p of group.phrases) {
    phrases += 1;
    check(typeof p.mark === 'string' && balanced(p.mark), `${group.id}: "${p.it}" marks no verb`);
    check(p.mark && unmark(p.mark) === p.it, `${group.id}: the marked "${p.mark}" is not "${p.it}"`);
  }
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}
console.log(`  ok  tempi: ${situations.length} sentences in five tenses, ${phrases} phrases with their verbs marked`);
