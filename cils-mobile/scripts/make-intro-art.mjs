/*
 * Writes the web intro's drawing (cils-app-src/src/shell/intro-art.js) from the
 * same logo module as the icons and launch screens, so the intro starts on
 * exactly the picture the phone's launch screen shows.
 *
 *   node scripts/make-intro-art.mjs
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLORS, WORDMARK_RATIO, ground, letterParts, wordmark } from './allora-mark.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '..', '..', 'cils-app-src', 'src', 'shell', 'intro-art.js');

const RADIUS = 27; // the rounded square of the web icon and the launch screen
const WIDTH = 300; // the word's drawing width; the page scales it
const { a, dots } = letterParts();

const art = {
  colors: COLORS,
  mark: { ground: ground({ radius: RADIUS }), a, dots },
  word: { viewBox: `0 0 ${WIDTH} ${+(WIDTH * WORDMARK_RATIO).toFixed(3)}`, path: wordmark({ width: WIDTH, fill: 'currentColor' }) },
};

await writeFile(
  out,
  `// Made by cils-mobile/scripts/make-intro-art.mjs from the logo drawing: run it again instead of editing.\n` +
    `export const INTRO_ART = ${JSON.stringify(art, null, 2)};\n`,
);
console.log('wrote', path.relative(process.cwd(), out));
