// Boot and the one loop. The game is a run of four rounds, each a harbor of its own: click the
// differences, the clock and the misses take their toll, and the finale counts the lamps. The
// screens are title, play, paused, round end and finale.
//
// ?seed=N fixes the harbors. ?shot=title|play|mark|hint|pause|roundend|finale (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady.

import { SHEET } from './config.js';
import { createRandom } from './random.js';
import { planRun } from './plan.js';
import { createRound, find, foundCount, hitTest, miss, remaining, tick } from './round.js';
import { ACTION_CONFIRM, ACTION_HINT, ACTION_PAUSE, createInput } from './input.js';
import { takeHint } from './hint.js';
import { createRenderer, SCREEN_FINALE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './render.js';
import { sounds } from './sound.js';
import { medallions } from './finale.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function toSheet(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const cw = rect.width;
  const ch = rect.height;
  const scale = Math.min(cw / SHEET.width, ch / SHEET.height);
  return {
    x: (clientX - rect.left - (cw - SHEET.width * scale) / 2) / scale,
    y: (clientY - rect.top - (ch - SHEET.height * scale) / 2) / scale,
  };
}

/** A whole run: its four rounds, its score and where it stands. */
function createRun(seedValue) {
  const plans = planRun(seedValue);
  const rounds = plans.map((plan) => createRound(plan));
  return {
    seed: seedValue,
    rounds,
    index: 0,
    points: 0,
    total: 0,
    totalPossible: rounds.reduce((n, r) => n + r.differences.length, 0),
  };
}

function bankRound(run) {
  const round = run.rounds[run.index];
  round.closed = true;
  run.points += round.points;
  run.total += foundCount(round);
}

function runGame() {
  const input = createInput(canvas, toSheet);
  let run = createRun(seed);
  let screen = SCREEN_TITLE;
  let now = 0;
  let last = performance.now() / 1000;

  function announce(message) {
    status.textContent = message;
  }

  function beginRun() {
    // Each hunt is a new throw of the harbor, so the next visit never shows the same ports.
    run = createRun(Math.floor(Math.random() * 0x7fffffff));
    run.rounds[0].lastHint = null;
    screen = SCREEN_PLAY;
    announce(`Round 1. ${run.rounds[0].differences.length} differences.`);
  }

  function nextRound() {
    bankRound(run);
    if (run.index + 1 >= run.rounds.length) {
      screen = SCREEN_FINALE;
      sounds.roundEnd();
      announce(`Finished: ${run.total} of ${run.totalPossible} differences, ${run.points} points.`);
      return;
    }
    run.index += 1;
    run.rounds[run.index].lastHint = null;
    screen = SCREEN_PLAY;
    announce(`Round ${run.index + 1}. ${run.rounds[run.index].differences.length} differences.`);
  }

  function click(x, y) {
    const round = run.rounds[run.index];
    const spot = renderer.pictureAt(x, y);
    if (!spot || round.done) return;
    const hit = hitTest(round, spot.x, spot.y);
    if (hit) {
      const gained = find(round, hit, now);
      round.hintTarget = null;
      sounds.find(round.streak);
      announce(`Found. ${gained} points. ${remaining(round)} left.`);
      if (round.done) {
        // Let the last ring pop before the round's page covers the harbor.
        setTimeout(() => {
          if (screen === SCREEN_PLAY && round.done) {
            screen = SCREEN_ROUND_END;
            sounds.roundEnd();
          }
        }, 450);
      }
    } else {
      miss(round, spot.x, spot.y, now);
      sounds.miss();
      announce(`Miss. 5 seconds lost. ${remaining(round)} left.`);
      if (round.secondsLeft <= 0) screen = SCREEN_ROUND_END;
    }
  }

  function handle() {
    const actions = input.takeActions();
    const round = run.rounds[run.index];
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) beginRun();
      else if (screen === SCREEN_ROUND_END) nextRound();
      else if (screen === SCREEN_FINALE) {
        screen = SCREEN_TITLE;
      } else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY && input.pointer()) {
        const p = input.pointer();
        click(p.x, p.y);
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_HINT && screen === SCREEN_PLAY && round && !round.done) {
      const target = takeHint(round, now);
      round.hintTarget = target;
      round.lastHint = target ? { target, at: now } : null;
      if (target) {
        sounds.hint();
        announce(`Hint: ${target.r < 24 ? 'a small shape' : 'a shape'} near the ${target.x < 239 ? 'left' : 'right'} of the picture.`);
      }
    }
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    now = ms / 1000;
    const dt = Math.min(now - last, 0.25);
    last = now;
    handle();
    if (screen === SCREEN_PLAY) {
      const round = run.rounds[run.index];
      if (tick(round, dt)) {
        screen = SCREEN_ROUND_END;
        sounds.roundEnd();
        announce('The clock ran out.');
      }
    }
    renderer.draw({ screen, run, now });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  announce('Twin Lantern Ports. Press Space or click to start.');
  requestAnimationFrame(frame);
}

function runShot(name) {
  const run = createRun(seed);
  const state = stageShot(name, run);
  let painted = 0;
  function paint() {
    renderer.draw(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else runGame();
