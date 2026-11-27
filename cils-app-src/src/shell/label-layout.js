/*
 * Where each word label goes on a Visivo photo.
 *
 * Every label wants to sit next to its dot. On a phone the photo is only about
 * 320 px wide, so labels kept at fixed spots run into each other, hide behind
 * the photo credit or hang off the photo. This picks, for each label, the
 * nearest spot that covers no other label, no dot and no credit, inside the
 * photo. A label that fits nowhere is folded away: its dot stays, and tapping
 * the dot shows the word.
 *
 * Pure (sizes in, positions out), so the tests run it without a browser.
 */

const GAP = 14; // from the middle of a dot to the edge of its label
const DOT = 22; // the square around each dot that labels keep clear of
const MARGIN = 4; // how far labels stay from the photo's edges
const DOT_RADIUS = 7; // leader lines start at the edge of the dot
const STEPS = [0, 6, 12, 20, 30, 42, 56, 72, 90];

function overlap(a, b) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

function dotBox(pin) {
  return { x: pin.x - DOT / 2, y: pin.y - DOT / 2, w: DOT, h: DOT };
}

function nearestPoint(pin, box) {
  return [Math.min(Math.max(pin.x, box.x), box.x + box.w), Math.min(Math.max(pin.y, box.y), box.y + box.h)];
}

// Does the line x1,y1 → x2,y2 pass through the box (edges excluded)?
function lineHitsBox([x1, y1, x2, y2], box) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const sides = [
    [-dx, x1 - (box.x + 1)],
    [dx, box.x + box.w - 1 - x1],
    [-dy, y1 - (box.y + 1)],
    [dy, box.y + box.h - 1 - y1],
  ];
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q < 0) return false;
    } else if (p < 0) {
      t0 = Math.max(t0, q / p);
    } else {
      t1 = Math.min(t1, q / p);
    }
    if (t0 >= t1) return false;
  }
  return true;
}

// Do two lines cross each other?
function linesCross(a, b) {
  const side = (x1, y1, x2, y2, x, y) => Math.sign((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1));
  return (
    side(b[0], b[1], b[2], b[3], a[0], a[1]) * side(b[0], b[1], b[2], b[3], a[2], a[3]) < 0 &&
    side(a[0], a[1], a[2], a[3], b[0], b[1]) * side(a[0], a[1], a[2], a[3], b[2], b[3]) < 0
  );
}

// The line from a dot's centre to the nearest point of its label.
function tether(pin, box) {
  return [pin.x, pin.y, ...nearestPoint(pin, box)];
}

// Every spot worth trying for one label, around its dot, nearest rings first.
function candidates(pin, size, width, height) {
  const { w, h } = size;
  const spots = [];
  for (const step of STEPS) {
    const d = GAP + step;
    const slant = d * 0.7;
    const raw = [
      ['up', pin.x - w / 2, pin.y - d - h],
      ['up', pin.x - w * 0.2, pin.y - d - h],
      ['up', pin.x - w * 0.8, pin.y - d - h],
      ['down', pin.x - w / 2, pin.y + d],
      ['down', pin.x - w * 0.2, pin.y + d],
      ['down', pin.x - w * 0.8, pin.y + d],
      ['right', pin.x + d, pin.y - h / 2],
      ['left', pin.x - d - w, pin.y - h / 2],
      ['up', pin.x + slant * 0.5, pin.y - slant - h],
      ['up', pin.x - slant * 0.5 - w, pin.y - slant - h],
      ['down', pin.x + slant * 0.5, pin.y + slant],
      ['down', pin.x - slant * 0.5 - w, pin.y + slant],
    ];
    for (const [side, x, y] of raw) {
      const spot = {
        x: Math.max(MARGIN, Math.min(x, width - MARGIN - w)),
        y: Math.max(MARGIN, Math.min(y, height - MARGIN - h)),
        w,
        h,
        side,
      };
      spot.line = tether(pin, spot);
      spots.push(spot);
    }
  }
  return spots;
}

// What a spot costs: collisions first, then lines that would make it unclear
// which word belongs to which dot, then distance from the dot, then side.
function cost(spot, index, spots, pins, obstacles) {
  let total = 0;
  spots.forEach((other, j) => {
    if (j === index || !other || other.hidden) return;
    total += 10000 * overlap(spot, other);
    if (lineHitsBox(spot.line, other)) total += 4000; // its line runs behind another label
    if (lineHitsBox(other.line, spot)) total += 4000; // it covers another label's line
    if (linesCross(spot.line, other.line)) total += 900;
  });
  pins.forEach((pin, j) => {
    total += 3000 * overlap(spot, dotBox(pin));
    if (j !== index && lineHitsBox(spot.line, dotBox(pin))) total += 1500; // its line runs over another dot
  });
  for (const box of obstacles) total += 3000 * overlap(spot, box);
  const pin = pins[index];
  const [nx, ny] = nearestPoint(pin, spot);
  total += 2 * Math.abs(Math.hypot(pin.x - nx, pin.y - ny) - GAP);
  if (spot.side !== pin.side) total += 6;
  return total;
}

// How badly a placed label collides with what must stay visible.
function clash(index, spots, pins, obstacles) {
  const spot = spots[index];
  let total = 0;
  spots.forEach((other, j) => {
    if (j !== index && other && !other.hidden) total += overlap(spot, other);
  });
  pins.forEach((pin) => {
    // Covering up to a third of a dot still leaves it visible and tappable.
    const hidden = overlap(spot, dotBox(pin));
    if (hidden > (DOT * DOT) / 3) total += hidden;
  });
  for (const box of obstacles) total += overlap(spot, box);
  return total;
}

// The thin line from a dot to its label, starting at the edge of the dot.
export function leaderLine(pin, box) {
  const [nx, ny] = nearestPoint(pin, box);
  const length = Math.hypot(nx - pin.x, ny - pin.y);
  if (length <= DOT_RADIUS + 3) return null;
  return [pin.x + ((nx - pin.x) / length) * DOT_RADIUS, pin.y + ((ny - pin.y) / length) * DOT_RADIUS, nx, ny];
}

/**
 * Moves dots that sit closer than `minDistance` apart, each as little as
 * needed, so every dot stays visible and can be tapped on its own. Dots also
 * keep half that distance from the photo's edges.
 */
export function spreadDots(pins, minDistance, width, height) {
  const dots = pins.map((p) => ({ ...p }));
  const half = minDistance / 2;
  for (let round = 0; round < 60; round++) {
    let moved = false;
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const dx = dots[j].x - dots[i].x;
        const dy = dots[j].y - dots[i].y;
        const d = Math.hypot(dx, dy);
        if (d >= minDistance - 0.01) continue;
        const ux = d ? dx / d : 1;
        const uy = d ? dy / d : 0;
        const push = (minDistance - d) / 2 + 0.01;
        dots[i].x -= ux * push;
        dots[i].y -= uy * push;
        dots[j].x += ux * push;
        dots[j].y += uy * push;
        moved = true;
      }
    }
    for (const dot of dots) {
      dot.x = Math.min(Math.max(dot.x, half), width - half);
      dot.y = Math.min(Math.max(dot.y, half), height - half);
    }
    if (!moved) break;
  }
  return dots;
}

/**
 * @param {object} input
 * @param {number} input.width   photo width in px
 * @param {number} input.height  photo height in px
 * @param {{x:number,y:number,side?:string}[]} input.pins  dot centres in px; side: 'up' | 'down' | 'left' | 'right'
 * @param {{w:number,h:number}[]} input.sizes  each label's size in px
 * @param {{x:number,y:number,w:number,h:number}[]} [input.obstacles]  areas to keep clear (the photo credit)
 * @returns {{x:number,y:number,w:number,h:number,hidden:boolean,line:number[]|null}[]}
 */
export function placeLabels({ width, height, pins, sizes, obstacles = [] }) {
  const n = pins.length;
  const spots = new Array(n).fill(null);
  // Labels in crowded corners choose first; ties go top to bottom.
  const crowd = pins.map(
    (p) => pins.filter((q) => Math.abs(q.x - p.x) < width * 0.25 && Math.abs(q.y - p.y) < height * 0.25).length,
  );
  const order = [...pins.keys()].sort((a, b) => crowd[b] - crowd[a] || pins[a].y - pins[b].y);

  const best = (i) => {
    let pick = null;
    let low = Infinity;
    for (const spot of candidates(pins[i], sizes[i], width, height)) {
      const c = cost(spot, i, spots, pins, obstacles);
      if (c < low) {
        low = c;
        pick = spot;
      }
    }
    return { ...pick, hidden: false };
  };

  const settle = () => {
    for (let round = 0; round < 8; round++) {
      let moved = false;
      for (const i of order) {
        if (spots[i] && spots[i].hidden) continue;
        const before = spots[i];
        spots[i] = null;
        spots[i] = best(i);
        if (!before || before.x !== spots[i].x || before.y !== spots[i].y) moved = true;
      }
      if (!moved) return;
    }
  };

  for (const i of order) spots[i] = best(i);
  settle();

  // Fold away the worst offender until nothing collides, letting the rest
  // move into the space it leaves.
  for (;;) {
    let worst = -1;
    let most = 0;
    for (const i of order) {
      if (spots[i].hidden) continue;
      const c = clash(i, spots, pins, obstacles);
      if (c > most) {
        most = c;
        worst = i;
      }
    }
    if (worst < 0) break;
    spots[worst] = { ...spots[worst], hidden: true };
    settle();
  }

  return spots.map((spot, i) => ({
    x: spot.x,
    y: spot.y,
    w: spot.w,
    h: spot.h,
    hidden: spot.hidden,
    line: leaderLine(pins[i], spot),
  }));
}
