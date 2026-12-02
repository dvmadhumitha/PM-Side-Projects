/*
 * Draws the Allora icon and splash for Android, iOS and the web, all from the
 * one mark in allora-mark.mjs, so the three platforms show the same thing.
 *
 *   npm run icons
 *
 * Writes the phone sources into assets/ (then `capacitor-assets generate` cuts
 * every Android and iOS size from them) and the web app's icons into
 * ../cils-app/icons/, next to its photos (run `npm run sync` afterwards).
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLORS, WORDMARK_RATIO, ground, letter, mark, scaled, svgFile, wordmark } from './allora-mark.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets');
const web = path.resolve(root, '..', 'cils-app', 'icons');

// The web icon and the splash show the mark as a rounded square, like the
// phones' home screens. iOS and Android round the app icon themselves.
const RADIUS = 27;

// Android crops its adaptive icon to the launcher's own shape (a circle on a
// Pixel). Only a circle 66/72 of the visible width is safe in every shape, so
// the A and its dots are drawn a little smaller there.
const ADAPTIVE = 0.93;

const png = (size, body, file) => sharp(Buffer.from(svgFile(size, body))).png().toFile(file);

// The launch picture: `size` px square on `bg`, the rounded mark in the middle
// (`share` of the width) and the name "Allora" under it in `ink`.
const splash = (size, share, bg, ink) => {
  const icon = size * share;
  const at = (size - icon) / 2;
  const word = icon * 1.05;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<rect width="${size}" height="${size}" fill="${bg}"/>` +
    `<g transform="translate(${at} ${at}) scale(${icon / 120})">${mark({ radius: RADIUS })}</g>` +
    wordmark({ x: (size - word) / 2, y: at + icon * 1.16, width: word, fill: ink }) +
    `</svg>`
  );
};

// The name alone, `width` px wide on a clear background, for Android's launch screen.
const word = (width, ink) => {
  const height = Math.round(width * WORDMARK_RATIO);
  return sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
        wordmark({ width, fill: ink }) +
        `</svg>`,
    ),
  ).png();
};

await mkdir(out, { recursive: true });
await mkdir(web, { recursive: true });

// iOS, and Android before version 8: the whole mark, square (the system rounds it).
await png(1024, mark(), path.join(out, 'icon-only.png'));

// Android 8 and later: the A and its dots in front, the green behind.
await png(1024, scaled(ADAPTIVE, letter()), path.join(out, 'icon-foreground.png'));
await png(1024, ground(), path.join(out, 'icon-background.png'));

// Android launch screen: the same rounded square as the intro that follows
// (and the iPhone and web icons), so the launch never switches shape.
// splash_screen.xml draws it on the window background at 156dp.
await mkdir(path.join(root, 'android/app/src/main/res/drawable-nodpi'), { recursive: true });
await png(640, mark({ radius: RADIUS }), path.join(root, 'android/app/src/main/res/drawable-nodpi/splash_icon.png'));

// Android 12+ first shows its own splash: an icon on a 288dp square, cut to a
// 192dp circle. Without this it shows the launcher icon in that circle. Here it
// is the rounded square at 156dp in the middle (156/288 of the width): the
// largest size whose corners stay inside the circle, and the size of the
// window background and the intro, so the hand-over doesn't move.
const SPLASH_CANVAS = 1152;
const SPLASH_MARK = Math.round((SPLASH_CANVAS * 156) / 288);
await sharp({ create: { width: SPLASH_CANVAS, height: SPLASH_CANVAS, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([
    {
      input: await sharp(Buffer.from(svgFile(SPLASH_MARK, mark({ radius: RADIUS })))).png().toBuffer(),
      left: (SPLASH_CANVAS - SPLASH_MARK) / 2,
      top: (SPLASH_CANVAS - SPLASH_MARK) / 2,
    },
  ])
  .png()
  .toFile(path.join(root, 'android/app/src/main/res/drawable-nodpi/splash_mark.png'));

// Android launch screen: the name under the icon (splash_screen.xml puts
// it there). 528 px = 132dp at the highest density; deep green by day, paper at night.
await word(528, COLORS.top).toFile(path.join(root, 'android/app/src/main/res/drawable-nodpi/splash_wordmark.png'));
await mkdir(path.join(root, 'android/app/src/main/res/drawable-night-nodpi'), { recursive: true });
await word(528, COLORS.paper).toFile(
  path.join(root, 'android/app/src/main/res/drawable-night-nodpi/splash_wordmark.png'),
);

// Splash picture (iOS, and Android before 12): the app's paper background (deep
// green in dark mode), the icon in the middle and "Allora" under it.
await sharp(Buffer.from(splash(2732, 0.17, COLORS.paper, COLORS.top))).png().toFile(path.join(out, 'splash.png'));
await sharp(Buffer.from(splash(2732, 0.17, COLORS.deep, COLORS.paper))).png().toFile(path.join(out, 'splash-dark.png'));

// Web: a vector icon for the browser tab and the welcome screen, and the sizes
// phones use when the web app is added to the home screen.
await writeFile(path.join(web, 'favicon.svg'), svgFile(120, mark({ radius: RADIUS })));
await png(32, mark({ radius: RADIUS }), path.join(web, 'favicon-32.png'));
await png(180, mark(), path.join(web, 'apple-touch-icon.png'));
await png(192, mark({ radius: RADIUS }), path.join(web, 'icon-192.png'));
await png(512, mark({ radius: RADIUS }), path.join(web, 'icon-512.png'));

console.log('assets/: icon-only, icon-foreground, icon-background, splash, splash-dark');
console.log('android res/drawable-nodpi/splash_icon.png, splash_mark.png, splash_wordmark.png (launch screen)');
console.log('cils-app/icons/: favicon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png');
