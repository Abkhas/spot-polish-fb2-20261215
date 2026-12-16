// The harbor painter. A port is a stack of elements: sky and water first, then boats, lamps,
// buildings and birds. Every element is drawn from its caption and a variant index, and a
// variant of 0 is the element's usual look. A difference swaps one element's variant in the
// right-hand picture, so both pictures are the same code painting the same port twice.
//
// Coordinates are in picture pixels (478x437 interiors), y down, the horizon around y=250.

import { alpha, mix, shift } from './palette.js';

/** The horizon: above it sky, below it water. */
export const HORIZON = 252;

/**
 * Every element the harbor can hold, with the variants a difference may swap in.
 * `depth` draws far things first; `weight` is how much of a difference it makes when it changes.
 */
export const ELEMENTS = {
  sun: { caption: 'the sun', variants: ['low and pale', 'high and warm', 'half hidden'], depth: 0 },
  cloud: { caption: 'a cloud', variants: ['thin', 'heavy', 'split in two'], depth: 1 },
  bird: { caption: 'a bird', variants: ['three gulls', 'one gull', 'none'], depth: 2 },
  tower: { caption: 'the lighthouse tower', variants: ['short', 'tall', 'banded'], depth: 3 },
  lamp: { caption: 'a harbor lamp', variants: ['unlit', 'lit', 'two lamps'], depth: 4 },
  crane: { caption: 'the dock crane', variants: ['lowered', 'raised', 'none'], depth: 4 },
  sailboat: { caption: 'a sailboat', variants: ['two sails', 'one sail', 'no sail'], depth: 5 },
  rowboat: { caption: 'a rowboat', variants: ['empty', 'with a rower', 'two boats'], depth: 6 },
  buoy: { caption: 'a buoy', variants: ['red', 'green', 'none'], depth: 6 },
  warehouse: { caption: 'a warehouse', variants: ['low roof', 'tall roof', 'no door'], depth: 3 },
  flag: { caption: 'a flag', variants: ['one pennant', 'two pennants', 'none'], depth: 5 },
  dinghy: { caption: 'a dinghy', variants: ['moored', 'drifting', 'turned over'], depth: 7 },
  lanterns: { caption: 'a string of lanterns', variants: ['three hung', 'five hung', 'one hung'], depth: 5 },
  gull: { caption: 'a gull on the post', variants: ['perched', 'flying', 'none'], depth: 7 },
  crate: { caption: 'a stack of crates', variants: ['three high', 'two high', 'one high'], depth: 7 },
};

/** Element names in painting order (far to near), stable whatever the port holds. */
export const DRAW_ORDER = Object.keys(ELEMENTS).sort((a, b) => ELEMENTS[a].depth - ELEMENTS[b].depth);

/** How many different captions may share one caption word across rounds (kept for the atlas). */
export function captionOf(name, variant) {
  const element = ELEMENTS[name];
  if (!element || variant === 0) return element?.caption ?? name;
  return `${element.caption}, ${element.variants[variant - 1]}`;
}

// ---- shared drawing pieces ----

function sky(ctx, look) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, look.skyTop);
  g.addColorStop(1, look.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 478, HORIZON + 2);
}

function sea(ctx, look) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, 437);
  g.addColorStop(0, look.seaTop);
  g.addColorStop(1, look.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, 478, 437 - HORIZON);
  // Long calm glints, a few pixels tall, catching the light.
  ctx.fillStyle = alpha(look.glint, 0.5);
  for (let y = HORIZON + 14; y < 430; y += 11) {
    const w = 30 + ((y * 37) % 60);
    const x = ((y * 53) % 400) - 20;
    ctx.fillRect(x, y, w, 2);
  }
}

/** The far bank: rooftops and a few trees under the horizon, hazed by the air. */
function bank(ctx, look) {
  ctx.fillStyle = alpha(look.bank, 0.9);
  for (let i = 0; i < 9; i += 1) {
    const w = 40 + ((i * 29) % 46);
    ctx.fillRect(i * 54 - 10, HORIZON - 10 - ((i * 13) % 16), w, 12 + ((i * 13) % 16));
  }
  // Rooftop gables, then round trees between them.
  ctx.fillStyle = alpha(look.bank, 0.95);
  for (let i = 0; i < 5; i += 1) {
    const bx = 30 + i * 96 + ((i * 37) % 18);
    ctx.beginPath();
    ctx.moveTo(bx - 12, HORIZON - 8);
    ctx.lineTo(bx, HORIZON - 24 - ((i * 7) % 10));
    ctx.lineTo(bx + 12, HORIZON - 8);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 6; i += 1) {
    const tx = 14 + i * 82 + ((i * 23) % 12);
    const ty = HORIZON - 16 - ((i * 11) % 8);
    ctx.beginPath();
    ctx.arc(tx, ty, 9 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(tx - 1.5, ty, 3, 16);
  }
  // The air between the far bank and the water: a soft haze.
  const haze = ctx.createLinearGradient(0, HORIZON - 30, 0, HORIZON + 14);
  haze.addColorStop(0, alpha(look.skyLow, 0));
  haze.addColorStop(0.7, alpha(look.skyLow, 0.35));
  haze.addColorStop(1, alpha(look.skyLow, 0));
  ctx.fillStyle = haze;
  ctx.fillRect(0, HORIZON - 30, 478, 44);
}

/** A wooden pier on the left, its posts in the water and its boards over the horizon. */
function pier(ctx, look) {
  const deckY = HORIZON - 6;
  ctx.fillStyle = look.post;
  for (let i = 0; i < 5; i += 1) ctx.fillRect(18 + i * 26, deckY + 6, 5, 20 + (i % 2) * 6);
  ctx.fillStyle = shift(look.post, -0.12);
  ctx.fillRect(10, deckY, 128, 7);
  ctx.fillStyle = alpha(look.glint, 0.25);
  ctx.fillRect(10, deckY, 128, 2);
  // A bollard and a coiled rope at the pier's end.
  ctx.fillStyle = look.post;
  ctx.fillRect(126, deckY - 8, 6, 9);
  ctx.strokeStyle = alpha(look.boatCream, 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(112, deckY + 3, 8, 3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function hull(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - w * 0.22, y + h);
  ctx.lineTo(x + w * 0.18, y + h);
  ctx.closePath();
  ctx.fill();
}

function mast(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.5, y - h, 3, h);
}

function sail(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y + h * 0.55);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
}

function glow(ctx, color, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, 0.85));
  g.addColorStop(0.45, alpha(color, 0.3));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function gull(ctx, x, y, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.quadraticCurveTo(x - s * 0.45, y - s * 0.55, x, y);
  ctx.quadraticCurveTo(x + s * 0.45, y - s * 0.55, x + s, y);
  ctx.stroke();
}

// ---- one element at one spot ----

function drawElement(ctx, name, spot, variant, look) {
  const { x, y, s } = spot;
  switch (name) {
    case 'sun': {
      const high = variant === 1;
      const half = variant === 2;
      const r = (high ? 30 : 25) * s;
      const cy = high ? HORIZON - 150 : HORIZON - (variant === 0 ? 78 : 34);
      glow(ctx, look.sun, x, cy, r * 2.6);
      ctx.fillStyle = look.sun;
      ctx.beginPath();
      ctx.arc(x, cy, r, half ? Math.PI : 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cloud': {
      const heavy = variant === 1;
      const split = variant === 2;
      ctx.fillStyle = alpha(look.cloud, heavy ? 0.95 : 0.7);
      const puff = (cx, cy, pr) => {
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.arc(cx + pr * 1.2, cy + pr * 0.2, pr * 0.8, 0, Math.PI * 2);
        ctx.arc(cx - pr * 1.1, cy + pr * 0.25, pr * 0.7, 0, Math.PI * 2);
        ctx.fill();
      };
      if (split) {
        puff(x - 26 * s, y, 13 * s);
        puff(x + 24 * s, y + 4 * s, 10 * s);
      } else {
        puff(x, y, (heavy ? 20 : 14) * s);
        if (heavy) puff(x + 30 * s, y + 3 * s, 12 * s);
      }
      break;
    }
    case 'bird': {
      const count = variant === 1 ? 1 : variant === 2 ? 0 : 3;
      for (let i = 0; i < count; i += 1) gull(ctx, x + i * 34 * s - 30 * s, y + (i % 2) * 12 * s, 9 * s, look.gull);
      break;
    }
    case 'tower': {
      const tall = variant === 1;
      const banded = variant === 2;
      const h = (tall ? 150 : 112) * s;
      const w = 30 * s;
      const baseY = HORIZON + 4;
      ctx.fillStyle = look.tower;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5, baseY);
      ctx.lineTo(x + w * 0.5, baseY);
      ctx.lineTo(x + w * 0.32, baseY - h);
      ctx.lineTo(x - w * 0.32, baseY - h);
      ctx.closePath();
      ctx.fill();
      if (banded) {
        ctx.fillStyle = look.towerBand;
        for (let i = 1; i <= 3; i += 1) ctx.fillRect(x - w * 0.42, baseY - h * (i / 4), w * 0.84, 8 * s);
      }
      ctx.fillStyle = look.tower;
      ctx.fillRect(x - w * 0.5, baseY - h - 8 * s, w, 10 * s);
      glow(ctx, look.lamp, x, baseY - h - 2 * s, 34 * s);
      ctx.fillStyle = look.lamp;
      ctx.beginPath();
      ctx.arc(x, baseY - h - 2 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lamp': {
      const lit = variant !== 0;
      const two = variant === 2;
      const posts = two ? [x - 22 * s, x + 22 * s] : [x];
      for (const px of posts) {
        ctx.strokeStyle = look.post;
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.moveTo(px, y + 46 * s);
        ctx.lineTo(px, y - 26 * s);
        ctx.stroke();
        ctx.fillStyle = lit ? look.lamp : look.lampOff;
        ctx.beginPath();
        ctx.arc(px, y - 32 * s, 7 * s, 0, Math.PI * 2);
        ctx.fill();
        if (lit) glow(ctx, look.lamp, px, y - 32 * s, 30 * s);
      }
      break;
    }
    case 'crane': {
      if (variant === 2) break;
      const raised = variant === 1;
      ctx.strokeStyle = look.crane;
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(x - 26 * s, y + 60 * s);
      ctx.lineTo(x - 26 * s, y - 44 * s);
      ctx.lineTo(x + 42 * s, y - 44 * s);
      ctx.stroke();
      const hookX = raised ? x + 6 * s : x + 38 * s;
      ctx.beginPath();
      ctx.moveTo(hookX, y - 44 * s);
      ctx.lineTo(hookX, y - (raised ? 8 : 30) * s);
      ctx.stroke();
      ctx.fillStyle = look.crate;
      ctx.fillRect(hookX - 11 * s, y - (raised ? 4 : 26) * s, 22 * s, 16 * s);
      break;
    }
    case 'warehouse': {
      const tall = variant === 1;
      const noDoor = variant === 2;
      const w = 128 * s;
      const h = (tall ? 86 : 64) * s;
      ctx.fillStyle = look.warehouse;
      ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = look.roof;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 6 * s, y - h);
      ctx.lineTo(x, y - h - 24 * s);
      ctx.lineTo(x + w / 2 + 6 * s, y - h);
      ctx.closePath();
      ctx.fill();
      if (!noDoor) {
        ctx.fillStyle = look.door;
        ctx.fillRect(x - 16 * s, y - 40 * s, 32 * s, 40 * s);
      }
      ctx.fillStyle = alpha(look.door, 0.8);
      for (let i = 0; i < 3; i += 1) ctx.fillRect(x - w / 2 + 14 * s + i * 34 * s, y - h + 18 * s, 16 * s, 12 * s);
      break;
    }
    case 'sailboat': {
      const one = variant === 1;
      const bare = variant === 2;
      const bob = Math.sin(x) * 2;
      hull(ctx, x - 46 * s, y + bob, 92 * s, 22 * s, look.hull);
      mast(ctx, x, y + bob, 74 * s, look.post);
      if (!bare) {
        sail(ctx, x + 2, y - 70 * s + bob, 34 * s, 64 * s, look.sail);
        if (!one) sail(ctx, x - 2, y - 66 * s + bob, -26 * s, 56 * s, look.sail);
      }
      break;
    }
    case 'rowboat': {
      const rower = variant === 1;
      const two = variant === 2;
      hull(ctx, x - 34 * s, y, 68 * s, 14 * s, look.boatRed);
      if (rower) {
        ctx.fillStyle = look.inkWarm;
        ctx.beginPath();
        ctx.arc(x, y - 10 * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - 2 * s, y - 6 * s, 4 * s, 8 * s);
      }
      if (two) hull(ctx, x + 30 * s, y + 18 * s, 48 * s, 11 * s, look.boatCream);
      break;
    }
    case 'buoy': {
      if (variant === 2) break;
      ctx.fillStyle = variant === 1 ? look.buoyGreen : look.buoyRed;
      ctx.beginPath();
      ctx.arc(x, y, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 1.5 * s, y - 22 * s, 3 * s, 14 * s);
      ctx.fillStyle = alpha(look.glint, 0.45);
      ctx.beginPath();
      ctx.ellipse(x, y + 9 * s, 18 * s, 4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'flag': {
      const two = variant === 1;
      if (variant === 2) break;
      ctx.strokeStyle = look.post;
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 52 * s);
      ctx.stroke();
      ctx.fillStyle = look.flag;
      const pennant = (py) => {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + 30 * s, py + 7 * s);
        ctx.lineTo(x, py + 14 * s);
        ctx.closePath();
        ctx.fill();
      };
      pennant(y - 52 * s);
      if (two) pennant(y - 36 * s);
      break;
    }
    case 'dinghy': {
      const turned = variant === 2;
      if (turned) {
        ctx.fillStyle = look.boatCream;
        ctx.beginPath();
        ctx.ellipse(x, y, 26 * s, 8 * s, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      } else {
        hull(ctx, x - 26 * s, y + (variant === 1 ? 10 * s : 0), 52 * s, 11 * s, look.boatCream);
        if (variant === 1) {
          ctx.strokeStyle = alpha(look.glint, 0.5);
          ctx.beginPath();
          ctx.moveTo(x - 20 * s, y + 21 * s);
          ctx.lineTo(x - 40 * s, y + 24 * s);
          ctx.stroke();
        }
      }
      break;
    }
    case 'lanterns': {
      const count = variant === 1 ? 5 : variant === 2 ? 1 : 3;
      ctx.strokeStyle = look.post;
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(x - 60 * s, y - 20 * s);
      ctx.quadraticCurveTo(x, y - 2 * s, x + 60 * s, y - 20 * s);
      ctx.stroke();
      for (let i = 0; i < count; i += 1) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const lx = x - 60 * s + 120 * s * t;
        const ly = y - 20 * s + Math.sin(t * Math.PI) * 18 * s;
        glow(ctx, look.lamp, lx, ly + 6 * s, 18 * s);
        ctx.fillStyle = look.lamp;
        ctx.beginPath();
        ctx.ellipse(lx, ly + 6 * s, 5 * s, 7 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'gull': {
      if (variant === 2) break;
      ctx.fillStyle = look.post;
      ctx.fillRect(x - 3 * s, y, 6 * s, 40 * s);
      if (variant === 1) gull(ctx, x + 26 * s, y - 30 * s, 11 * s, look.gull);
      else {
        ctx.fillStyle = look.gullStand;
        ctx.beginPath();
        ctx.ellipse(x, y - 4 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 7 * s, y - 12 * s, 4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'crate': {
      const high = variant === 0 ? 3 : variant === 1 ? 2 : 1;
      for (let i = 0; i < high; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? look.crate : shift(look.crate, -0.18);
        ctx.fillRect(x - 15 * s + (i % 2) * 4 * s, y - (i + 1) * 18 * s, 30 * s, 17 * s);
        ctx.strokeStyle = alpha(look.inkWarm, 0.5);
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 15 * s + (i % 2) * 4 * s, y - (i + 1) * 18 * s, 30 * s, 17 * s);
      }
      break;
    }
    default:
      break;
  }
}

/**
 * Paint a port into a 478x437 interior. `port.elements` is a list of {name, x, y, s, variant}
 * and `look` holds this round's colors.
 */
export function paintPort(ctx, port, look) {
  sky(ctx, look);
  sea(ctx, look);
  bank(ctx, look);
  pier(ctx, look);
  const byName = new Map();
  for (const el of port.elements) {
    if (!byName.has(el.name)) byName.set(el.name, []);
    byName.get(el.name).push(el);
  }
  for (const name of DRAW_ORDER) {
    for (const el of byName.get(name) ?? []) drawElement(ctx, name, el, el.variant, look);
  }
  // A warm wash over everything, and a vignette, so the picture reads painted rather than flat.
  ctx.fillStyle = alpha(look.wash, 0.10);
  ctx.fillRect(0, 0, 478, 437);
  // Gulls overhead: three thin arcs in the sky, part of the place, not a difference.
  for (let i = 0; i < 3; i += 1) {
    gull(ctx, 330 + i * 26, 36 + (i % 2) * 14, 5.5 - i * 0.8, alpha(look.gull, 0.55));
  }
  const v = ctx.createRadialGradient(239, 200, 150, 239, 218, 330);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, alpha(look.vignette, 0.30));
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 478, 437);
  // A faint grain of brush strokes.
  ctx.fillStyle = alpha(look.grain, 0.05);
  for (let i = 0; i < 90; i += 1) {
    const gx = (i * 97) % 478;
    const gy = (i * 61) % 437;
    ctx.fillRect(gx, gy, 14 + (i % 9), 1.5);
  }
}

/** The look of one round: the same harbor at a different hour, from the day to the lamp light. */
export function lookFor(round, palette) {
  const hours = [
    { skyTop: '#f6c98b', skyLow: '#f9e7c8', seaTop: '#7fb6c6', seaDeep: '#3f7f99', wash: '#ffb74d', warm: 1 },
    { skyTop: '#cfe3ef', skyLow: '#f2ead9', seaTop: '#6fa3b8', seaDeep: '#356b85', wash: '#ffffff', warm: 0 },
    { skyTop: '#e8a3a0', skyLow: '#f6d2b4', seaTop: '#6d93a6', seaDeep: '#2f5f78', wash: '#ff8a65', warm: 1 },
    { skyTop: '#141d33', skyLow: '#2b3a58', seaTop: '#1d3850', seaDeep: '#0f2436', wash: '#8fb7ff', warm: -1 },
  ];
  const h = hours[round % hours.length];
  const night = round % hours.length === 3;
  const base = mix(palette.interior, night ? palette.interiorNight : palette.interior, night ? 1 : 0.25);
  return {
    skyTop: h.skyTop,
    skyLow: h.skyLow,
    seaTop: h.seaTop,
    seaDeep: h.seaDeep,
    glint: night ? '#cfe3ff' : '#ffffff',
    sun: night ? '#e8eefc' : '#ffe3a3',
    cloud: night ? '#5a6a8c' : '#ffffff',
    gull: night ? '#c8d4ea' : '#3b4a5e',
    tower: night ? shift(palette.paper, -0.72) : palette.paper,
    towerBand: night ? '#8a2f2f' : '#b34a3f',
    lamp: palette.lamp,
    lampOff: '#7d8794',
    post: night ? '#2a3345' : '#5a4633',
    crane: night ? '#33405a' : '#6b5a45',
    warehouse: night ? '#2d3a52' : shift(palette.paper, -0.12),
    roof: night ? '#412f2a' : '#a8553f',
    door: night ? '#151c2a' : '#6b4a33',
    sail: night ? '#d8d2c4' : palette.sail,
    hull: night ? '#4a3328' : palette.hull,
    boatRed: night ? '#a2493f' : palette.boatRed,
    boatCream: night ? '#cfc6b2' : palette.boatCream,
    buoyRed: '#c94f45',
    buoyGreen: '#3f8f6a',
    flag: '#c94f45',
    crate: '#a87a4f',
    inkWarm: night ? '#1a2233' : palette.ink,
    bank: night ? '#0a1322' : '#8a9a8f',
    wash: h.wash,
    vignette: night ? '#050912' : '#3a2a1a',
    grain: base,
  };
}
