// The sheet: the whole screen drawn as one 1024x640 page, then scaled to the window. Header,
// two picture panels, the rival strip, the atlas, and the footer line. Every text size here is
// chosen to stay readable when the sheet is shown at half size.

import { ATLAS, FONT, FONT_DISPLAY, FOOTER, HEADER, PALETTE, PANEL, RING, RIVAL, SHEET } from './config.js';
import { paintPort, lookFor } from './scene.js';
import { clockExact, foundCount, remaining } from './round.js';
import { nearestRival } from './rival.js';
import { atlasDots, atlasProgress, ATLAS_KINDS } from './atlas.js';
import { medalLook, medalSummary, medallions } from './finale.js';
import { hintLine } from './hint.js';
import { KINDS } from './taxonomy.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ROUND_END = 'round-end';
export const SCREEN_FINALE = 'finale';

/** Two offscreen pictures, repainted only when the round or its marks change. */
function createPortBuffers() {
  const left = document.createElement('canvas');
  const right = document.createElement('canvas');
  for (const canvas of [left, right]) {
    canvas.width = PANEL.interiorWidth;
    canvas.height = PANEL.interiorHeight;
  }
  return { left, right, round: -1, found: -1, hint: -1 };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const buffers = createPortBuffers();
  let scale = 1;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SHEET.width * dpr);
    canvas.height = Math.round(SHEET.height * dpr);
    scale = Math.min(canvas.width / SHEET.width, canvas.height / SHEET.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - SHEET.width * scale) / 2, (canvas.height - SHEET.height * scale) / 2);
  }

  window.addEventListener('resize', resize);
  resize();

  function text(string, x, y, size, color, { font = FONT, weight = '400', align = 'left', baseline = 'alphabetic' } = {}) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(string, x, y);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- the header ----

  function header(state) {
    ctx.fillStyle = PALETTE.void;
    ctx.fillRect(0, 0, SHEET.width, HEADER.height);
    text('TWIN LANTERN PORTS', 20, HEADER.height / 2, 21, PALETTE.headerInk, { font: FONT_DISPLAY, weight: '700', baseline: 'middle' });
    const round = state.run?.rounds[state.run.index];
    if (round) {
      text(`ROUND ${state.run.index + 1}/${state.run.rounds.length}`, 368, HEADER.height / 2, 15, PALETTE.headerMuted, { weight: '600', baseline: 'middle' });
      // The clock, right of center, in tabular figures so it never jitters.
      const low = round.secondsLeft <= 20;
      // What the clock is, stated small before it, so the big figure is never a mystery.
      text('TIME LEFT', 580, HEADER.height / 2, 10, PALETTE.headerMuted, { weight: '700', align: 'right', baseline: 'middle' });
      text(clockExact(round.secondsLeft), 640, HEADER.height / 2, 30, low ? PALETTE.wrong : PALETTE.headerInk, { weight: '700', align: 'center', baseline: 'middle' });
      // The bank: what you have scored.
      text('BANK', 700, HEADER.height / 2 - 9, 12, PALETTE.headerMuted, { weight: '600', baseline: 'middle' });
      text(String(state.run.points + (round.closed ? 0 : round.points)), 700, HEADER.height / 2 + 9, 20, PALETTE.headerInk, { weight: '700', baseline: 'middle' });
      // The carry: the streak of finds that raises each next find.
      text('CARRY', 810, HEADER.height / 2 - 9, 12, PALETTE.headerMuted, { weight: '600', baseline: 'middle' });
      text(round.streak > 0 ? `x${round.streak}` : '-', 810, HEADER.height / 2 + 9, 20, round.streak > 0 ? PALETTE.lamp : PALETTE.headerMuted, { weight: '700', baseline: 'middle' });
    } else {
      text('A spot the difference harbor', 300, HEADER.height / 2, 15, PALETTE.headerMuted, { baseline: 'middle' });
    }
  }

  // ---- the pictures ----

  function repaintPorts(state) {
    const run = state.run;
    if (!run) return;
    const round = run.rounds[run.index];
    const found = foundCount(round);
    const hint = round.hintUntil > state.now ? round.hintTarget?.el.x : -1;
    if (buffers.round === run.seed * 10 + run.index && buffers.found === found && buffers.hint === hint) return;
    buffers.round = run.seed * 10 + run.index;
    buffers.found = found;
    buffers.hint = hint;
    const look = lookFor(run.index, PALETTE);
    paintPort(buffers.left.getContext('2d'), round.port, look);
    paintPort(buffers.right.getContext('2d'), round.changed, look);
  }

  function mark(ctx2, x, y, r, kind, pulse) {
    if (kind === 'found') {
      // A soft dark halo under the ring, so a green ring still reads over a green buoy.
      ctx2.strokeStyle = 'rgba(8, 20, 16, 0.35)';
      ctx2.lineWidth = 6;
      ctx2.beginPath();
      ctx2.arc(x, y, r * (1 + pulse * 0.15), 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.strokeStyle = PALETTE.found;
      ctx2.lineWidth = 3;
      ctx2.beginPath();
      ctx2.arc(x, y, r * (1 + pulse * 0.15), 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.fillStyle = PALETTE.found;
      ctx2.font = `700 20px ${FONT}`;
      ctx2.textAlign = 'center';
      ctx2.textBaseline = 'middle';
      ctx2.fillText('✓', x, y);
    } else if (kind === 'wrong') {
      ctx2.strokeStyle = PALETTE.wrong;
      ctx2.lineWidth = 3;
      const k = r * 0.45;
      ctx2.beginPath();
      ctx2.moveTo(x - k, y - k);
      ctx2.lineTo(x + k, y + k);
      ctx2.moveTo(x + k, y - k);
      ctx2.lineTo(x - k, y + k);
      ctx2.stroke();
    } else if (kind === 'hint') {
      const ringR = r + 8 + Math.sin(pulse * Math.PI * 2) * 3;
      ctx2.strokeStyle = 'rgba(20, 14, 4, 0.4)';
      ctx2.lineWidth = 5;
      ctx2.setLineDash([6, 5]);
      ctx2.beginPath();
      ctx2.arc(x, y, ringR, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.strokeStyle = PALETTE.ring;
      ctx2.lineWidth = 2.5;
      ctx2.setLineDash([6, 5]);
      ctx2.beginPath();
      ctx2.arc(x, y, ringR, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.setLineDash([]);
    }
  }

  function panel(state, x, buffer, side) {
    const { y, width, height, border } = PANEL;
    // The frame: a broad painted band with a thin inner light line.
    ctx.fillStyle = PALETTE.panelFrame;
    roundRect(x, y, width, height, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelFrameGlow;
    ctx.lineWidth = 2;
    roundRect(x + border - 2, y + border - 2, PANEL.interiorWidth + 4, PANEL.interiorHeight + 4, 6);
    ctx.stroke();
    // The picture.
    const px = x + border;
    const py = y + border;
    ctx.drawImage(buffer, px, py);
    // The side's word, in the band above the picture.
    text(side === 'left' ? 'HARBOR AS IT IS' : 'HARBOR AS YOU SEE IT', x + width / 2, y + 5.5, 9, PALETTE.headerMuted, { align: 'center', baseline: 'middle', weight: '600' });

    const run = state.run;
    if (!run) return;
    const round = run.rounds[run.index];
    const pulse = (state.now % 1);
    // The marks: a ring on each found difference (it pops when it lands, then holds), a cross
    // on each miss while it shows. One ring is drawn where both pictures agree: the left one.
    for (const d of round.differences) {
      if (!d.found || side !== 'left') continue;
      const age = d.foundAt === undefined ? 1 : state.now - d.foundAt;
      const pop = age < 0.45 ? 1 + (1 - age / 0.45) * 0.5 : 1;
      ctx.save();
      ctx.translate(px, py);
      mark(ctx, d.x, d.y, d.r * pop, 'found', age < 0.45 ? 1 - age / 0.45 : pulse);
      ctx.restore();
    }
    if (side === 'left' && round.lastMiss && state.now - round.lastMiss.at < 0.9) {
      ctx.save();
      ctx.translate(px, py);
      mark(ctx, round.lastMiss.x, round.lastMiss.y, 26, 'wrong', 0);
      ctx.restore();
      const fade = 1 - (state.now - round.lastMiss.at) / 0.9;
      text('-5s', px + round.lastMiss.x + 32, py + round.lastMiss.y - 18, 18, `rgba(255, 93, 93, ${fade.toFixed(2)})`, { weight: '700' });
    }
    if (round.hintUntil > state.now && round.hintTarget) {
      ctx.save();
      ctx.translate(px, py);
      mark(ctx, round.hintTarget.x, round.hintTarget.y, round.hintTarget.r, 'hint', (state.now * 0.8) % 1);
      ctx.restore();
    }
  }

  // ---- the rival strip ----

  function rival(state) {
    const { x, y, width, height } = RIVAL;
    ctx.fillStyle = PALETTE.void;
    roundRect(x, y, width, height, 10);
    ctx.fill();
    const run = state.run;
    if (!run) return;
    const round = run.rounds[run.index];
    const elapsed = round.secondsTotal - round.secondsLeft;
    const finds = foundCount(round);
    const { rival: near, finds: nearFinds } = nearestRival(finds, elapsed, round.differences.length);
    // The rival's lamp with their initials, then who they are and how far they are.
    ctx.fillStyle = near.color;
    ctx.beginPath();
    ctx.arc(x + 22, y + 30, 13, 0, Math.PI * 2);
    ctx.fill();
    text(near.mark, x + 22, y + 31, 11, '#10202a', { align: 'center', baseline: 'middle', weight: '700' });
    text('NEAREST RIVAL', x + 44, y + 18, 11, PALETTE.rivalMuted, { weight: '700' });
    text(near.name, x + 44, y + 36, 16, PALETTE.rivalInk, { weight: '600' });
    text(`${nearFinds}/${round.differences.length}`, x + width - 14, y + 36, 16, near.color, { weight: '700', align: 'right' });
    // One short bar: the rival's finds in their color, a tick where you stand.
    const barX = x + 44;
    const barY = y + 46;
    const barW = width - 58;
    ctx.fillStyle = PALETTE.rivalBar;
    roundRect(barX, barY, barW, 5, 2);
    ctx.fill();
    ctx.fillStyle = near.color;
    roundRect(barX, barY, (barW * nearFinds) / round.differences.length, 5, 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.rivalInk;
    roundRect(barX + Math.max(0, (barW * finds) / round.differences.length - 1.5), barY - 2, 3, 9, 1);
    ctx.fill();
  }

  // ---- the atlas ----

  function atlas(state) {
    const { x, y, width, height } = ATLAS;
    ctx.fillStyle = PALETTE.void;
    roundRect(x, y, width, height, 10);
    ctx.fill();
    const run = state.run;
    const mid = y + height / 2;
    text('ATLAS', x + 16, mid, 11, PALETTE.rivalMuted, { weight: '700', baseline: 'middle' });
    const dots = run ? atlasDots(run) : [];
    if (run) {
      const { found, total } = atlasProgress(run);
      text(`${found} of ${total}`, x + width - 16, mid, 13, PALETTE.atlasInk, { weight: '700', align: 'right', baseline: 'middle' });
    } else {
      text(`${KINDS.length} kinds of difference the harbor can show`, x + width - 16, mid, 13, PALETTE.atlasInk, { align: 'right', baseline: 'middle' });
    }
    const dotStart = x + 74;
    const span = width - 74 - (run ? 96 : 330);
    const gap = dots.length > 1 ? Math.min(22, span / (dots.length - 1)) : 14;
    dots.forEach((dot, i) => {
      const dx = dotStart + i * gap;
      ctx.fillStyle = dot.found ? PALETTE.atlasDot : dot.live ? PALETTE.rivalMuted : PALETTE.atlasDotEmpty;
      ctx.beginPath();
      ctx.arc(dx, mid, dot.found ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // ---- the footer ----

  function footer(state) {
    const y = SHEET.height - FOOTER.height;
    ctx.fillStyle = PALETTE.void;
    ctx.fillRect(0, y, SHEET.width, FOOTER.height);
    const run = state.run;
    if (!run) return;
    const round = run.rounds[run.index];
    const mid = y + FOOTER.height / 2;

    // The giant counter: differences still to find, and the word that says what it is.
    const left = remaining(round);
    text(String(left), 24, mid + 1, 46, left === 0 ? PALETTE.found : PALETTE.lamp, { font: FONT_DISPLAY, weight: '700', baseline: 'middle' });
    text(left === 1 ? 'difference left' : 'differences left', 24 + (left > 9 ? 62 : 38), mid + 1, 16, PALETTE.headerMuted, { weight: '600', baseline: 'middle' });

    // The last find: what it was, why it was there, and how to spot the next.
    const last = round.lastFind;
    if (last && state.now - last.at < 6) {
      const line = hintLine(last.difference);
      text(`LAST FIND  +${last.gained}  ${line.label}`, 190, y + 17, 12, PALETTE.lamp, { weight: '700' });
      text(`Why: ${line.why}`, 190, y + 37, 14, PALETTE.headerInk);
      text(`Next: ${line.next}`, 190, y + 55, 14, PALETTE.headerMuted);
    } else {
      text('Click a difference on either picture.', 190, y + 17, 14, PALETTE.headerInk);
      text('H asks for a hint, P pauses.', 190, y + 36, 14, PALETTE.headerMuted);
      text(`${round.differences.length} differences hide in this harbor.`, 190, y + 54, 14, PALETTE.headerMuted);
    }
  }

  // ---- pages ----

  function titlePage(state) {
    ctx.fillStyle = PALETTE.void;
    ctx.fillRect(0, 0, SHEET.width, SHEET.height);
    text('TWIN LANTERN PORTS', SHEET.width / 2, 96, 52, PALETTE.headerInk, { font: FONT_DISPLAY, weight: '700', align: 'center' });
    text('A spot the difference harbor', SHEET.width / 2, 134, 21, PALETTE.headerMuted, { align: 'center' });
    if (state.run) {
      // The cover: the first harbor, both pictures, framed small and calm under the title.
      const round = state.run.rounds[0];
      const look = lookFor(0, PALETTE);
      const big = document.createElement('canvas');
      big.width = PANEL.interiorWidth;
      big.height = PANEL.interiorHeight;
      paintPort(big.getContext('2d'), round.port, look);
      const w = 372;
      const h = w * (PANEL.interiorHeight / PANEL.interiorWidth);
      const y = 166;
      for (const [i, px] of [[0, SHEET.width / 2 - w - 14], [1, SHEET.width / 2 + 14]]) {
        ctx.fillStyle = PALETTE.panelFrame;
        roundRect(px - 8, y - 8, w + 16, h + 16, 8);
        ctx.fill();
        ctx.drawImage(big, 0, 0, PANEL.interiorWidth, PANEL.interiorHeight, px, y, w, h);
        text(i === 0 ? 'one harbor' : 'the other', px + w / 2, y + h + 26, 13, PALETTE.headerMuted, { align: 'center' });
      }
    }
    text('Press Space or click to sail in', SHEET.width / 2, 546, 21, PALETTE.lamp, { align: 'center', weight: '600' });
    text('Click a difference on either picture. H asks for a hint, P pauses.', SHEET.width / 2, 580, 15, PALETTE.headerMuted, { align: 'center' });
    text('4 harbors, 150 seconds each, 8 differences a harbor, and a rival on your wake.', SHEET.width / 2, 608, 14, PALETTE.headerMuted, { align: 'center' });
  }

  function roundEndPage(state) {
    const round = state.run.rounds[state.run.index];
    ctx.fillStyle = 'rgba(11, 18, 32, 0.82)';
    ctx.fillRect(0, 0, SHEET.width, SHEET.height);
    const done = round.done;
    text(done ? 'HARBOR CLEARED' : 'THE CLOCK RAN OUT', SHEET.width / 2, 210, 46, done ? PALETTE.found : PALETTE.wrong, { font: FONT_DISPLAY, weight: '700', align: 'center' });
    text(`${foundCount(round)} of ${round.differences.length} differences found`, SHEET.width / 2, 258, 20, PALETTE.headerInk, { align: 'center' });
    text(`+${round.points} points`, SHEET.width / 2, 300, 28, PALETTE.lamp, { align: 'center', weight: '700' });
    text(round.misses === 0 ? 'No misses: a clean harbor.' : `${round.misses} ${round.misses === 1 ? 'miss' : 'misses'}, ${round.misses * 5} seconds lost.`, SHEET.width / 2, 336, 16, PALETTE.headerMuted, { align: 'center' });
    text(state.run.index + 1 < state.run.rounds.length ? 'Press Space or click for the next harbor' : 'Press Space or click for the last page', SHEET.width / 2, 400, 18, PALETTE.headerInk, { align: 'center' });
  }

  function finalePage(state) {
    ctx.fillStyle = PALETTE.void;
    ctx.fillRect(0, 0, SHEET.width, SHEET.height);
    const medals = medallions(state.run);
    text('THE LAMPS ARE COUNTED', SHEET.width / 2, 92, 42, PALETTE.headerInk, { font: FONT_DISPLAY, weight: '700', align: 'center' });
    text(`You found ${state.run.total} of ${state.run.totalPossible} differences, for ${state.run.points} points.`, SHEET.width / 2, 130, 18, PALETTE.headerMuted, { align: 'center' });
    medals.forEach((m, i) => {
      const cx = SHEET.width / 2 + (i - (medals.length - 1) / 2) * 196;
      const cy = 246;
      const medal = medalLook(m.medal);
      ctx.fillStyle = medal.fill;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = medal.rim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.stroke();
      text(String(m.index + 1), cx, cy + 2, 38, medal.ink, { font: FONT_DISPLAY, weight: '700', align: 'center', baseline: 'middle' });
      text(medal.name, cx, cy + 66, 14, PALETTE.headerMuted, { align: 'center' });
      text(`${m.found}/${m.total}  ${m.points} pts`, cx, cy + 87, 14, PALETTE.headerInk, { align: 'center', weight: '600' });
    });
    text(medalSummary(medals), SHEET.width / 2, 370, 15, PALETTE.headerMuted, { align: 'center' });
    text(`${ATLAS_KINDS.length} kinds of difference; the atlas below lights one dot per find.`, SHEET.width / 2, 432, 15, PALETTE.headerMuted, { align: 'center' });
    text('Press Space or click to hunt again', SHEET.width / 2, 474, 18, PALETTE.lamp, { align: 'center', weight: '600' });
  }

  /** Draw one frame of the game. */
  function draw(state) {
    ctx.save();
    ctx.fillStyle = PALETTE.void;
    ctx.fillRect(0, 0, SHEET.width, SHEET.height);
    if (state.screen === SCREEN_TITLE) titlePage(state);
    else if (state.screen === SCREEN_FINALE) {
      finalePage(state);
      atlas(state);
    } else {
      header(state);
      repaintPorts(state);
      panel(state, PANEL.leftX, buffers.left, 'left');
      panel(state, PANEL.rightX, buffers.right, 'right');
      rival(state);
      atlas(state);
      footer(state);
      if (state.screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(11, 18, 32, 0.7)';
        ctx.fillRect(0, 0, SHEET.width, SHEET.height);
        text('PAUSED', SHEET.width / 2, 300, 44, PALETTE.headerInk, { font: FONT_DISPLAY, weight: '700', align: 'center' });
        text('Press P or click to go on', SHEET.width / 2, 342, 17, PALETTE.headerMuted, { align: 'center' });
      } else if (state.screen === SCREEN_ROUND_END) roundEndPage(state);
    }
    ctx.restore();
  }

  /** Where a sheet point falls: the picture (and which side) or nothing. */
  function pictureAt(x, y) {
    for (const [side, px] of [['left', PANEL.leftX], ['right', PANEL.rightX]]) {
      const ix = x - px - PANEL.border;
      const iy = y - PANEL.y - PANEL.border;
      if (ix >= 0 && ix < PANEL.interiorWidth && iy >= 0 && iy < PANEL.interiorHeight) return { side, x: ix, y: iy };
    }
    return null;
  }

  return { draw, pictureAt, resize };
}
