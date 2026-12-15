// Checks Vita a Milano (src/vita): every scene in the list has its lines at A2
// and B1, every line the film can say has its recording in both voices (the
// other person speaks with the voice opposite yours) and its lip-sync data,
// every reply idea and demo line is there, the chapter's photo exists, and the
// engine plays the scenes in the same order as the list.
import { existsSync, readFileSync } from 'node:fs';
import { VITA_CHAPTERS, VITA_SEGMENTS } from '../src/vita/chapters.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../src/vita/${name}`, import.meta.url), 'utf8'));
const content = read('content.json');
const env = read('env.json');
const engine = readFileSync(new URL('../src/vita/engine.js', import.meta.url), 'utf8');

let failures = 0;
let clips = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};

check(VITA_SEGMENTS.length === 2, 'two segments');
for (const segment of VITA_SEGMENTS) {
  const n = VITA_CHAPTERS.filter((c) => c.segment === segment.id).length;
  check(n >= 3 && n <= 4, `${segment.id}: three or four scenes, not ${n}`);
}

const order = (engine.match(/const ORDER = \[([^\]]*)\]/) || [])[1] || '';
check(order.replace(/['\s]/g, '') === VITA_CHAPTERS.map((c) => c.id).join(','), `engine ORDER (${order}) differs from the list`);

for (const chapter of VITA_CHAPTERS) {
  const { id } = chapter;
  check(existsSync(new URL(`../../cils-app/img/scenes/${chapter.photo}.webp`, import.meta.url)), `${id}: photo ${chapter.photo} missing`);
  check(new RegExp(`\\n    ${id}: \\{`).test(engine), `${id}: no chapter in engine.js`);
  check(Boolean(chapter.role && chapter.me), `${id}: role and me are needed for the AI`);
  for (const lvl of ['A2', 'B1']) {
    const L = content[id] && content[id][lvl];
    check(Boolean(L), `${id} ${lvl}: no script`);
    if (!L) continue;
    const ids = L.main.map((x) => x.id);
    check(new Set(ids).size === ids.length, `${id} ${lvl}: repeated line ids`);
    for (const x of L.main) {
      check(Boolean(x.it && x.en), `${id} ${lvl} ${x.id}: Italian and English needed`);
      check(Array.isArray(x.chips) && x.chips.length === 2, `${id} ${lvl} ${x.id}: two reply ideas`);
      check(Boolean(L.pdemo[x.id]), `${id} ${lvl} ${x.id}: no demo reply`);
      if (x.ack) check(Boolean(L.react[x.ack]), `${id} ${lvl} ${x.id}: no line ${x.ack}`);
    }
    for (const r of ['r_repeat', 'r_unclear', 'r_thanks']) check(Boolean(L.react[r]), `${id} ${lvl}: no ${r}`);
    check(Array.isArray(L.vocab) && L.vocab.length >= 6 && L.vocab.length <= 10, `${id} ${lvl}: six to ten words`);
    const said = [...ids, ...Object.keys(L.react), ...Object.keys(L.pdemo).map((k) => `p_${k}`)];
    for (const g of ['m', 'f']) {
      for (const key of said) {
        const path = `${id}/${lvl}/${g}/${key}`;
        clips += 1;
        check(existsSync(new URL(`../../cils-app/audio/vita/${path}.mp3`, import.meta.url)), `${path}: no recording`);
        check(Boolean(env[path]), `${path}: no lip-sync data`);
      }
    }
  }
  // the same line ids at both levels, so gestures and props land on the same lines
  if (content[id]) check(content[id].A2.main.map((x) => x.id).join() === content[id].B1.main.map((x) => x.id).join(), `${id}: A2 and B1 lines differ`);
}

if (failures) {
  console.error(`vita: ${failures} problem(s)`);
  process.exit(1);
}
console.log(`vita: ${VITA_CHAPTERS.length} scenes, ${clips} recordings, all present`);
