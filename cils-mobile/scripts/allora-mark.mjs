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

/** The A alone, and where each dot sits: for drawings that move the dots (the web intro). */
export function letterParts() {
  return {
    a: `<path d="${A}" transform="translate(${ORIGIN[0]} ${ORIGIN[1]}) scale(${SIZE})" fill="${COLORS.paper}"/>`,
    dots: DOTS.map(([x, color]) => ({ cx: x, cy: DOT_Y, r: DOT_R, fill: COLORS[color] })),
  };
}

// The name, "Allora", for the launch screens: an outline (Newsreader at weight
// 600 and optical size 72, spaced by the font's own kerning), em units, y down
// from the baseline. BOX is its outline's extent.
const WORD = 'M0.1656 -0.2531V-0.2895H0.5183V-0.2531ZM0.7105 -0.0402 0.7885 -0.0164V0H0.4448V-0.0164L0.5324 -0.0392L0.2943 -0.5857L0.3189 -0.5959L0.1051 -0.0398L0.1967 -0.016V0H-0.0116V-0.016L0.0649 -0.0413L0.3321 -0.7208H0.4096ZM0.9909 -0.0308 1.0503 -0.0148V0H0.7856V-0.0148L0.8451 -0.0308V-0.6265Q0.8386 -0.631 0.8269 -0.639Q0.8153 -0.647 0.7993 -0.6581Q0.7833 -0.6692 0.7638 -0.6828V-0.695L0.984 -0.7441H0.9909V-0.6478ZM1.2919 -0.0308 1.3513 -0.0148V0H1.0866V-0.0148L1.1461 -0.0308V-0.6265Q1.1396 -0.631 1.1279 -0.639Q1.1163 -0.647 1.1003 -0.6581Q1.0843 -0.6692 1.0648 -0.6828V-0.695L1.285 -0.7441H1.2919V-0.6478ZM1.6618 -0.0173Q1.6993 -0.0173 1.7233 -0.0418Q1.7473 -0.0664 1.7586 -0.1173Q1.77 -0.1683 1.77 -0.247Q1.77 -0.329 1.759 -0.3839Q1.748 -0.4388 1.7242 -0.4666Q1.7005 -0.4945 1.6623 -0.4945Q1.6248 -0.4945 1.6009 -0.47Q1.577 -0.4454 1.5656 -0.3946Q1.5541 -0.3437 1.5541 -0.265Q1.5541 -0.1833 1.5651 -0.1281Q1.5761 -0.073 1.5999 -0.0452Q1.6237 -0.0173 1.6618 -0.0173ZM1.6574 0.0121Q1.5831 0.0121 1.525 -0.0219Q1.4669 -0.0559 1.4336 -0.1161Q1.4003 -0.1764 1.4003 -0.255Q1.4003 -0.3345 1.4354 -0.3951Q1.4705 -0.4558 1.5309 -0.4899Q1.5912 -0.5241 1.6667 -0.5241Q1.7425 -0.5241 1.8005 -0.4902Q1.8584 -0.4563 1.8912 -0.3961Q1.924 -0.3359 1.924 -0.257Q1.924 -0.1775 1.8883 -0.1168Q1.8526 -0.056 1.7922 -0.0219Q1.7318 0.0121 1.6574 0.0121ZM2.3531 -0.5221Q2.3791 -0.5221 2.3943 -0.5064Q2.4094 -0.4907 2.4094 -0.4645Q2.4094 -0.4318 2.3884 -0.4096Q2.3673 -0.3874 2.3366 -0.3874Q2.3188 -0.3874 2.3048 -0.3908Q2.2908 -0.3942 2.277 -0.3976Q2.2631 -0.401 2.245 -0.401Q2.2303 -0.401 2.2181 -0.397Q2.2058 -0.393 2.1947 -0.3854Q2.1836 -0.3778 2.1718 -0.3661L2.1715 -0.389Q2.2122 -0.434 2.24 -0.4606Q2.2677 -0.4872 2.2873 -0.5004Q2.3068 -0.5137 2.3221 -0.5179Q2.3374 -0.5221 2.3531 -0.5221ZM2.1852 -0.4251V-0.0308L2.2546 -0.0148V0H1.9799V-0.0148L2.0393 -0.0308V-0.403Q2.0328 -0.4089 2.0249 -0.4155Q2.017 -0.4222 2.0049 -0.4325Q1.9929 -0.4428 1.9744 -0.4596V-0.4718L2.1783 -0.5273H2.1852ZM2.7414 -0.3273 2.7427 -0.3033Q2.6898 -0.2855 2.657 -0.269Q2.6243 -0.2525 2.607 -0.2353Q2.5898 -0.2181 2.5834 -0.1984Q2.577 -0.1787 2.577 -0.1543Q2.577 -0.1128 2.5962 -0.0934Q2.6153 -0.074 2.645 -0.074Q2.6661 -0.074 2.6817 -0.0825Q2.6973 -0.091 2.706 -0.1083Q2.7148 -0.1256 2.7148 -0.1522V-0.3868Q2.7148 -0.4309 2.692 -0.4548Q2.6692 -0.4788 2.6223 -0.4788Q2.5991 -0.4788 2.5783 -0.4762Q2.5574 -0.4736 2.5443 -0.4687L2.5672 -0.4951Q2.5642 -0.4662 2.5605 -0.4445Q2.5568 -0.4229 2.5522 -0.4083Q2.5476 -0.3936 2.5413 -0.3854Q2.5337 -0.3755 2.5186 -0.3693Q2.5034 -0.3631 2.4856 -0.3631Q2.4623 -0.3631 2.4505 -0.3713Q2.4387 -0.3795 2.4387 -0.3948Q2.4387 -0.4169 2.4606 -0.4395Q2.4825 -0.4622 2.5185 -0.4814Q2.5545 -0.5007 2.5983 -0.5124Q2.6422 -0.5241 2.6858 -0.5241Q2.7495 -0.5241 2.7879 -0.5057Q2.8262 -0.4873 2.8434 -0.4537Q2.8606 -0.4202 2.8606 -0.3744V-0.096Q2.8606 -0.082 2.865 -0.0733Q2.8694 -0.0646 2.8778 -0.0606Q2.8861 -0.0566 2.897 -0.0566Q2.9111 -0.0566 2.9249 -0.0606Q2.9386 -0.0646 2.9532 -0.0733V-0.0524Q2.9152 -0.0135 2.8832 -0.0007Q2.8512 0.0121 2.8125 0.0121Q2.7771 0.0121 2.756 -0.0019Q2.735 -0.0159 2.7255 -0.0443Q2.716 -0.0726 2.7145 -0.1157L2.7194 -0.1125Q2.7099 -0.0727 2.6905 -0.045Q2.671 -0.0173 2.6436 -0.0029Q2.6162 0.0115 2.5824 0.0115Q2.5134 0.0115 2.4737 -0.0233Q2.434 -0.0581 2.434 -0.1198Q2.434 -0.1516 2.445 -0.1765Q2.4559 -0.2014 2.4875 -0.224Q2.5191 -0.2466 2.5802 -0.2712Q2.6413 -0.2959 2.7414 -0.3273Z';
const WORD_BOX = [-0.0116, -0.7441, 2.9532, 0.0121];

/** Height over width of the word "Allora". */
export const WORDMARK_RATIO = (WORD_BOX[3] - WORD_BOX[1]) / (WORD_BOX[2] - WORD_BOX[0]);

/** The word "Allora", `width` units wide, its outline's top-left corner at x, y. */
export function wordmark({ x = 0, y = 0, width = 100, fill = COLORS.top } = {}) {
  const s = width / (WORD_BOX[2] - WORD_BOX[0]);
  const tx = x - WORD_BOX[0] * s;
  const ty = y - WORD_BOX[1] * s;
  return `<path d="${WORD}" transform="translate(${+tx.toFixed(3)} ${+ty.toFixed(3)}) scale(${+s.toFixed(4)})" fill="${fill}"/>`;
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
