// Checks the Visivo layout (src/shell/label-layout.js) on every scene at phone
// and desktop widths: no label covers another label or the photo credit, every
// label stays inside the photo, and dots end up far enough apart to tap.
// Label sizes are estimated from the text; the app measures the real ones.
import { readFileSync } from 'node:fs';
import { placeLabels, spreadDots } from '../src/shell/label-layout.js';

const scenes = JSON.parse(readFileSync(new URL('../src/data/visual-dictionary-scenes.json', import.meta.url), 'utf8'));
// Photo widths: small phone, larger phone (both under the app's 480 px
// "narrow" line: compact labels, English in a list), desktop (full labels).
const CASES = [
  { width: 312, english: false, compact: true },
  { width: 360, english: false, compact: true },
  { width: 700, english: false, compact: false },
  { width: 700, english: true, compact: false },
];

let failures = 0;
const check = (ok, message) => {
  if (!ok) {
    failures += 1;
    console.error(`  FAIL  ${message}`);
  }
};
const overlap = (a, b) =>
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.5;

const ratio = (text) => {
  const [w, h] = (text || '10 / 7').split('/').map(Number);
  return w / h;
};

const folded = {};
for (const { width, english, compact } of CASES) {
  let hidden = 0;
  for (const scene of scenes) {
    const height = width / ratio(scene.ratio);
    const where = `${scene.id} at ${width}px${english ? ' with English' : ''}`;
    const raw = scene.objects.map((o) => ({ x: (o.x / 100) * width, y: (o.y / 100) * height }));
    const minDot = 20;
    const pins = spreadDots(raw, minDot, width, height).map((p, i) => ({
      ...p,
      side: scene.objects[i].dir || (scene.objects[i].y < 20 ? 'down' : 'up'),
    }));
    pins.forEach((a, i) => {
      check(Math.hypot(a.x - raw[i].x, a.y - raw[i].y) < 16, `${where}: a dot moved too far from its object`);
      pins.slice(i + 1).forEach((b) => check(Math.hypot(a.x - b.x, a.y - b.y) >= minDot - 0.5, `${where}: two dots too close`));
    });
    // Compact: 12.5 px Italian, 8 px padding. Full: 13 px Italian, 12 px English, 10 px padding.
    const sizes = scene.objects.map((o) =>
      compact
        ? { w: o.it.length * 7.0 + 18, h: 23 }
        : { w: Math.max(o.it.length * 7.4, english ? o.en.length * 6.6 : 0) + 22, h: english ? 42 : 26 },
    );
    const creditW = `Foto: ${scene.credit || ''}`.length * 5.6 + 14;
    const credit = { x: width - 6 - creditW, y: height - 6 - 18, w: creditW, h: 18 };
    const spots = placeLabels({ width, height, pins, sizes, obstacles: scene.credit ? [credit] : [] });
    const shown = spots.filter((s) => !s.hidden);
    hidden += spots.length - shown.length;
    check(spots.length === pins.length, `${where}: a label went missing`);
    shown.forEach((a, i) => {
      check(a.x >= 0 && a.y >= 0 && a.x + a.w <= width + 0.5 && a.y + a.h <= height + 0.5, `${where}: a label leaves the photo`);
      if (scene.credit) check(!overlap(a, credit), `${where}: a label covers the photo credit`);
      shown.slice(i + 1).forEach((b) => check(!overlap(a, b), `${where}: two labels overlap`));
    });
  }
  folded[`${width}px${english ? ' + English' : ''}`] = hidden;
}

// Quiz dots: 28 px on phones, kept 30 px apart.
for (const scene of scenes) {
  const width = 312;
  const height = width / ratio(scene.ratio);
  const dots = spreadDots(
    scene.objects.map((o) => ({ x: (o.x / 100) * width, y: (o.y / 100) * height })),
    30,
    width,
    height,
  );
  dots.forEach((a, i) =>
    dots.slice(i + 1).forEach((b) => check(Math.hypot(a.x - b.x, a.y - b.y) >= 29.5, `${scene.id}: quiz dots too close`)),
  );
}

const total = scenes.reduce((n, s) => n + s.objects.length, 0);
console.log(`label layout: ${scenes.length} scenes, ${total} labels; folded behind their dot:`, folded);
if (failures) {
  console.error(`${failures} problem(s) in the label layout.`);
  process.exit(1);
}
