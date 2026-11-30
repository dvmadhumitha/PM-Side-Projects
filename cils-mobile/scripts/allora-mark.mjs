/*
 * The Allora mark: a large serif A followed by three dots, "A…", the pause
 * Italians make before they speak ("Allora…"). Drawn in a 120-unit box.
 *
 * Shared by every icon: make-icons.mjs draws the Android, iOS and web sizes
 * from it, so the three platforms always show the same mark.
 *
 * The A is an outline (Newsreader at weight 700 and optical size 72, the
 * display cut of the web app's heading face), so drawing needs no fonts.
 */

export const COLORS = {
  top: '#1d3a2b', // the ground: the app's deep green (Notte), light at the top
  bottom: '#0f2118', // and darker at the bottom
  deep: '#13241b', // the dark-mode splash
  paper: '#f7f4ec', // the A, and the light splash: the app's background
  terra: '#ee6a3c', // the first two dots: the app's terracotta
  gold: '#f5b82e', // the last dot
};

// The A in em units, y pointing down from the baseline.
const A = 'M0.1623 -0.2402V-0.28H0.5145V-0.2402ZM0.7327 -0.0425 0.8107 -0.0174V0H0.4321V-0.0174L0.5179 -0.0415L0.286 -0.5777L0.317 -0.5932L0.1078 -0.0404L0.1976 -0.0168V0H-0.0127V-0.0168L0.0638 -0.0419L0.3274 -0.7185H0.4358Z';

// Where the A and the dots sit in the 120 box. Worked out so that every point
// of the mark is within 55 units of the centre: with Android's foreground at
// 93%, that stays inside the circle every launcher shape keeps.
const SIZE = 75.028; // the A's em size
const ORIGIN = [13.298, 87.455]; // the A's left edge and baseline
const DOT_R = 4.202;
const DOT_Y = 83.253; // the dots rest on the baseline
const DOTS = [
  [80.948, 'terra'],
  [92.202, 'terra'],
  [103.456, 'gold'],
];

/** The A and its three dots, without the ground: Android's foreground layer. */
export function letter() {
  return (
    `<path d="${A}" transform="translate(${ORIGIN[0]} ${ORIGIN[1]}) scale(${SIZE})" fill="${COLORS.paper}"/>` +
    DOTS.map(([x, color]) => `<circle cx="${x}" cy="${DOT_Y}" r="${DOT_R}" fill="${COLORS[color]}"/>`).join('')
  );
}

const n = (v) => +v.toFixed(3);

/** Scale a drawing about the centre of the 120 box. */
export const scaled = (f, body) => `<g transform="translate(${n(60 - 60 * f)} ${n(60 - 60 * f)}) scale(${f})">${body}</g>`;

/** The green ground, light at the top and darker at the bottom. */
export function ground({ radius = 0 } = {}) {
  return (
    `<defs><linearGradient id="allora-ground" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${COLORS.top}"/><stop offset="1" stop-color="${COLORS.bottom}"/></linearGradient></defs>` +
    `<rect width="120" height="120" rx="${radius}" fill="url(#allora-ground)"/>`
  );
}

/**
 * The whole mark in a 120 box: green ground, A, dots.
 * `radius` rounds the corners (the web icon); iOS and Android round their own.
 */
export function mark({ radius = 0 } = {}) {
  return ground({ radius }) + letter();
}

/** A complete SVG file of `size` pixels drawing `body` in the 120 box. */
export const svgFile = (size, body, viewBox = '0 0 120 120') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${viewBox}">${body}</svg>`;
