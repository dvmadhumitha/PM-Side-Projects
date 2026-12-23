/*
 * Allora preflight \u2014 run this before packaging any build.
 *
 *   npm run preflight           check what is built now
 *   npm run preflight -- --build   build first, then check
 *
 * It walks every section of the app and reports anything that would reach a
 * phone broken: a test that fails, a data file that will not parse, a photo a
 * screen asks for that is not there, a screen that has lost its EN button, a
 * \\uXXXX escape sitting in JSX where it would show as literal characters, a
 * screen missing from the built bundle, or a stylesheet that never made it in.
 *
 * What it does NOT do: there is no browser here, so it cannot tell you whether
 * a screen scrolls at 390x844 or 360x740. That still needs a real phone. This
 * catches the other kind of break \u2014 the sort that makes a screen blank.
 *
 * It needs nothing installed beyond what the app already uses.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP = resolve(SRC, '..', 'cils-app');

let problems = 0;
const bad = (area, what) => {
  console.log(`  FAIL  [${area}] ${what}`);
  problems += 1;
};
const ok = (what) => console.log(`  ok    ${what}`);

// Every screen, by the address that opens it.
const ROUTES = [
  ['home', 'Oggi'], ['prove', 'Prove'], ['vocabolario', 'Parole'], ['progressi', 'Progressi'], ['explore', 'Esplora'],
  ['ascolto', 'Ascolto'], ['lettura', 'Lettura'], ['scrittura', 'Scrittura'], ['orale', 'Orale'],
  ['grammatica', 'Grammatica'], ['esame', 'Esame'],
  ['carte', 'Carte'], ['costruisci', 'Costruisci'], ['visivo', 'Visivo'], ['frasi', 'Frasi'],
  ['dict', 'Dizionario'], ['scopri', 'Scopri'],
  ['ref', 'Basi'], ['ref-ascolta', 'Basi \u00b7 Ascolta e scrivi'], ['ref-leggi', 'Basi \u00b7 Leggi e di\u2019'],
  ['ref-parla', 'Basi \u00b7 Di\u2019 i numeri'], ['ref-numeri', 'Basi \u00b7 Numeri'], ['ref-ore', 'Basi \u00b7 Ore'],
  ['ref-colori', 'Basi \u00b7 Colori'], ['ref-alfabeto', 'Basi \u00b7 Alfabeto'], ['ref-mesi', 'Basi \u00b7 Mesi'],
  ['ref-giorni', 'Basi \u00b7 Giorni'], ['ref-ordinali', 'Basi \u00b7 Ordinali'], ['ref-stagioni', 'Basi \u00b7 Stagioni'],
];

// Classes the newest work depends on. If a stylesheet is forgotten the screen
// still renders, just unstyled \u2014 which is easy to miss and ugly to ship.
const MUST_STYLE = ['tr-chip', 'tr-again', 'cos-verdict', 'wy-chip', 'wy-ask', 'sp-show', 'sp-bars', 'pt-topic', 'pt-new'];

const files = (dir, out = []) => {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files(p, out);
    else out.push(p);
  }
  return out;
};
const short = (f) => f.replace(SRC + '/', '');

function tests() {
  try {
    execFileSync('npm', ['test'], { cwd: SRC, stdio: 'pipe' });
    ok('every unit test passes');
  } catch (e) {
    const out = `${e.stdout || ''}${e.stderr || ''}`.split('\n').filter((l) => /FAIL|failure|Error/.test(l));
    bad('tests', `npm test failed\n        ${out.slice(0, 8).join('\n        ')}`);
  }
}

function data() {
  const list = files(join(SRC, 'src', 'data')).filter((f) => f.endsWith('.json'));
  for (const f of list) {
    try {
      JSON.parse(readFileSync(f, 'utf8'));
    } catch (e) {
      bad('data', `${short(f)}: ${e.message}`);
    }
  }
  ok(`all ${list.length} data files parse`);
}

function escapes() {
  let found = 0;
  for (const f of files(join(SRC, 'src')).filter((x) => x.endsWith('.jsx'))) {
    readFileSync(f, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (!/\\u[0-9a-fA-F]{4}/.test(line)) return;
        const inAttribute = /=\s*"[^"]*\\u[0-9a-fA-F]{4}/.test(line);
        const inJsString = /['`][^'`]*\\u[0-9a-fA-F]{4}/.test(line);
        if (inAttribute || (!inJsString && /^\s*[^<>{}=]*\\u[0-9a-fA-F]{4}/.test(line))) {
          bad('text', `${short(f)}:${i + 1} would show a literal \\u escape on the screen`);
          found += 1;
        }
      });
  }
  if (!found) ok('no \\u escape is left where a screen would show it');
}

function photos() {
  const missing = new Set();
  let asked = 0;
  for (const f of files(join(SRC, 'src')).filter((x) => /\.(js|jsx)$/.test(x))) {
    for (const m of readFileSync(f, 'utf8').matchAll(/img\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      asked += 1;
      // A bare name means scenes/<name>.webp; anything with a slash is the path.
      const rel = m[1].includes('/') ? m[1] : `scenes/${m[1]}.webp`;
      if (!existsSync(join(APP, 'img', rel))) missing.add(`${rel} \u2014 asked for by ${short(f)}`);
    }
  }
  if (missing.size) missing.forEach((m) => bad('photos', `missing ${m}`));
  else ok(`all ${asked} photo references point at a file that exists`);
}

/* These are not screens in their own right: they are rendered inside one that
 * already carries EN, so looking for a second one would be wrong. */
const NO_HEADER_OF_ITS_OWN = {
  'Sheet.jsx': 'the sheet itself, which rises over whatever screen opened it',
  'Speaking.jsx': 'opened inside TaskScreen, which has the header',
  'Traduci.jsx': 'opened inside TaskScreen, which has the header',
  'Writing.jsx': 'opened inside TaskScreen, which has the header',
  'Reading.jsx': 'opened inside TaskScreen, which has the header',
  'ListeningPractice.jsx': 'opened inside TaskScreen, which has the header',
  'Tries.jsx': 'a chip and a sheet, not a screen',
  'Why.jsx': 'a chip and a sheet, not a screen',
  'LevelPractice.jsx': 'App.jsx wraps it in the section header',
  'GrammarExercises.jsx': 'opened inside Grammar, which has the header',
  'Lesson.jsx': 'opened inside Grammar, which has the header',
  'ExamChoice.jsx': 'a choice shown inside whichever paper opened it',
};

function english() {
  let checked = 0;
  let skipped = 0;
  for (const f of files(join(SRC, 'src', 'screens')).filter((x) => x.endsWith('.jsx'))) {
    const name = f.split('/').pop();
    if (NO_HEADER_OF_ITS_OWN[name]) {
      skipped += 1;
      continue;
    }
    checked += 1;
    if (!/EnToggle|ToolTop|PageTitle|PhotoHead/.test(readFileSync(f, 'utf8'))) {
      bad('EN', `${short(f)} has no EN button and no header that carries one`);
    }
  }
  ok(`all ${checked} screens carry EN, or a header that does (${skipped} open inside another screen)`);
}

function build() {
  const page = join(APP, 'index.html');
  if (!existsSync(page)) return bad('build', 'cils-app/index.html is missing \u2014 run with --build');
  const html = readFileSync(page, 'utf8');
  const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => /\.(js|css)$/.test(u));
  let js = '';
  let css = '';
  for (const url of assets) {
    const file = join(APP, url.replace(/^.*cils-app\//, '').replace(/^\//, ''));
    if (!existsSync(file)) {
      bad('build', `the page asks for ${url}, which is not there`);
      continue;
    }
    const text = readFileSync(file, 'utf8');
    if (url.endsWith('.css')) css += text;
    else js += text;
  }
  if (!js) return bad('build', 'the built page loads no script');
  ok(`the built page's ${assets.length} files are all present`);

  let lost = 0;
  const inBundle = (word) => js.includes(`\`${word}\``) || js.includes(`'${word}'`) || js.includes(`"${word}"`);
  for (const [route, name] of ROUTES) {
    // Basi builds its addresses at run time (`ref-${id}`), so the whole route
    // never appears as one string: look for the part that does.
    const needle = route.startsWith('ref-') ? route.slice(4) : route;
    if (!inBundle(needle)) {
      bad('routes', `${name} (#${route}) is not in the built app`);
      lost += 1;
    }
  }
  if (!lost) ok(`all ${ROUTES.length} screens made it into the build`);

  const unstyled = MUST_STYLE.filter((c) => !css.includes(`.${c}`));
  if (unstyled.length) bad('styles', `the built stylesheet is missing ${unstyled.join(', ')} \u2014 a stylesheet import is probably absent from src/main.js`);
  else ok(`all ${MUST_STYLE.length} newer screen styles are in the built stylesheet`);

  // No escape check on the bundle: a \\uXXXX in minified JavaScript is almost
  // always an ordinary regular expression. The source check above is the one
  // that catches an escape a screen would actually show.
}

console.log('\nAllora preflight\n');
if (process.argv.includes('--build')) {
  console.log('  building\u2026');
  try {
    execFileSync('npm', ['run', 'build'], { cwd: SRC, stdio: 'pipe' });
    ok('the app builds');
  } catch (e) {
    bad('build', `vite build failed\n        ${String(e.stdout || e.message).split('\n').slice(-8).join('\n        ')}`);
  }
}
tests();
data();
escapes();
photos();
english();
build();

console.log('');
if (problems) {
  console.log(`  ${problems} problem(s) found. Do not package this build.\n`);
  process.exit(1);
}
console.log('  Nothing wrong found.');
console.log('  Still to do by hand: open the changed screens on a phone at 390\u00d7844');
console.log('  and 360\u00d7740 and check nothing scrolls. There is no browser here.\n');
