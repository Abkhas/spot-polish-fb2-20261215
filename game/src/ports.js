// The port generator: lays out the elements of a harbor for a seed, then picks the differences
// that the right-hand picture shows. The left picture is the port as it is; the right one has
// each chosen element drawn with another variant, so every difference is a real change in the
// same painting, at a spot the player can point at.

import { ELEMENTS } from './scene.js';
import { RING, RULES } from './config.js';
import { shuffled } from './random.js';

const W = 478;
const H = 437;

/** The rough radius of each element's change: its ring, and how far it keeps from others. */
const REACH = {
  sun: 44, cloud: 46, bird: 40, tower: 52, lamp: 36, crane: 60, sailboat: 58, rowboat: 46,
  buoy: 30, warehouse: 62, flag: 36, dinghy: 32, lanterns: 60, gull: 32, crate: 32,
};

/**
 * The layout: far things first, each element put on a place free of the ones already set, so
 * no two ever overlap. Rows are the sky, the far bank, the water and the near shore.
 */
const LAYOUT = [
  { name: 'sun', row: 0, vary: 0.3 },
  { name: 'cloud', row: 0, count: 2, vary: 0.5 },
  { name: 'bird', row: 0 },
  { name: 'tower', row: 1 },
  { name: 'warehouse', row: 1, vary: 0.4 },
  { name: 'crane', row: 1, vary: 0.4 },
  { name: 'lanterns', row: 2 },
  { name: 'sailboat', row: 2, vary: 0.4 },
  { name: 'lamp', row: 2 },
  { name: 'buoy', row: 2 },
  { name: 'flag', row: 2, vary: 0.3 },
  { name: 'rowboat', row: 3, vary: 0.4 },
  { name: 'dinghy', row: 3 },
  { name: 'gull', row: 3 },
  { name: 'crate', row: 3 },
];

/** Each row's band: the vertical center elements of that row sit near, and how tall it is. */
const ROWS = [
  { y: 112, band: 70 },
  { y: 262, band: 46 },
  { y: 318, band: 44 },
  { y: 392, band: 40 },
];

/** Six places across the picture: a row has room for five of them, not four. */
const ACROSS = [58, 130, 202, 274, 346, 418];

/**
 * Relax the places apart: while two elements are too near, push them away from each other
 * (along their line, or straight up and down when they sit on one another) and pull them back
 * inside the picture. A few passes settle any crowded row.
 */
function relax(placed) {
  for (let pass = 0; pass < 24; pass += 1) {
    for (let i = 0; i < placed.length; i += 1) {
      for (let j = i + 1; j < placed.length; j += 1) {
        const a = placed[i];
        const b = placed[j];
        const want = a.reach + b.reach + 6;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= want) continue;
        if (dist < 0.01) {
          dx = 0;
          dy = 1;
        } else {
          dx /= dist;
          dy /= dist;
        }
        const push = (want - dist) / 2;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }
    for (const p of placed) {
      p.x = Math.max(24, Math.min(W - 24, p.x));
      p.y = Math.max(26, Math.min(H - 12, p.y));
    }
  }
}

/** The place of each element in a port. */
export function createPort(random) {
  const placed = LAYOUT.flatMap((item) => {
    const row = ROWS[item.row];
    const spots = shuffled(random, ACROSS).slice(0, item.count ?? 1);
    return spots.map((x0) => ({
      name: item.name,
      x: x0 + (random() - 0.5) * 18,
      y: row.y + (random() - 0.5) * row.band * (item.vary ?? 1),
      reach: REACH[item.name] ?? 36,
    }));
  });
  relax(placed);
  return {
    elements: placed.map((p) => ({ name: p.name, x: Math.round(p.x), y: Math.round(p.y), s: 1, variant: 0 })),
  };
}

/** Where each element's change sits, from its anchor: most changes are around the anchor. */
const OFFSET = {
  crane: { dx: 14, dy: -18 },
  sailboat: { dx: 6, dy: -34 },
  rowboat: { dx: 8, dy: 4 },
  lanterns: { dx: 0, dy: 4 },
  tower: { dx: 0, dy: -40 },
  lamp: { dx: 0, dy: -30 },
  flag: { dx: 10, dy: -40 },
  gull: { dx: 0, dy: -12 },
  dinghy: { dx: 0, dy: 2 },
  crate: { dx: 0, dy: -20 },
  sun: { dx: 0, dy: -50 },
};

/**
 * The point a difference is marked at, and its ring's radius: the mark is 38 to 62 across
 * (RING), sized to the element it circles, and the rings of one picture keep clear of each other.
 */
function reachOf(el) {
  const reach = REACH[el.name] ?? 36;
  const off = OFFSET[el.name] ?? { dx: 0, dy: -reach * 0.35 };
  const r = Math.max(RING.minRadius, Math.min(RING.maxRadius, 14 + reach * 0.28));
  return { x: el.x + off.dx, y: el.y + off.dy, r };
}

/**
 * Choose the round's differences in a port: one per element at most, far enough apart that
 * their rings never touch.
 */
export function chooseDifferences(random, port, count) {
  const candidates = [];
  for (const el of port.elements) {
    const variants = ELEMENTS[el.name].variants.length;
    for (let v = 1; v <= variants; v += 1) candidates.push({ el, variant: v });
  }
  const chosen = [];
  for (const { el, variant } of shuffled(random, candidates)) {
    if (chosen.length >= count) break;
    if (chosen.some((c) => c.el.name === el.name)) continue;
    const spot = reachOf(el);
    if (!chosen.every((c) => Math.hypot(c.x - spot.x, c.y - spot.y) >= c.r + spot.r + 10)) continue;
    chosen.push({ el, variant, x: spot.x, y: spot.y, r: spot.r });
  }
  return chosen;
}

/** Apply the differences to a copy of the port: the right picture's elements. */
export function withDifferences(port, differences) {
  const changed = new Map(differences.map((d) => [d.el, d.variant]));
  return {
    elements: port.elements.map((el) => (changed.has(el) ? { ...el, variant: changed.get(el) } : { ...el })),
  };
}

/** Whether every element sits inside the picture (a generator guard, tested at build). */
export function portInFrame(port) {
  return port.elements.every((el) => el.x > 10 && el.x < W - 10 && el.y > 20 && el.y < H - 6);
}
