// Staged scenes for screenshots: ?shot=<name>&seed=N paints one frame of a scene instead of
// running the loop, so each screenshot is the game's own code at a chosen moment.

import { find, foundCount, miss } from './round.js';
import { takeHint } from './hint.js';
import { SCREEN_FINALE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './render.js';

/** Find the first `n` differences of the current round, at `at` seconds of play. */
function findSome(run, n, at) {
  const round = run.rounds[run.index];
  let k = 0;
  for (const d of round.differences) {
    if (k >= n) break;
    if (!d.found) {
      find(round, d, at);
      k += 1;
    }
  }
}

/** Mark a round with a few finds and one miss, as a player halfway through would. */
function stagePlay(run, finds) {
  const round = run.rounds[run.index];
  round.secondsLeft = 118;
  findSome(run, finds, 10);
  miss(round, round.differences[round.differences.length - 1].x + 60, 180, 15);
  return { screen: SCREEN_PLAY, run, now: 22, medals: null };
}

export function stageShot(name, run) {
  switch (name) {
    case 'title':
      return { screen: SCREEN_TITLE, run, now: 0, medals: null };
    case 'play':
      return stagePlay(run, 3);
    case 'mark': {
      const state = stagePlay(run, 5);
      const round = state.run.rounds[state.run.index];
      round.lastFind.at = state.now - 1;
      // The newest ring is caught mid-pop.
      const newest = round.differences.filter((d) => d.found).at(-1);
      if (newest) newest.foundAt = state.now - 0.12;
      return state;
    }
    case 'hint': {
      const state = stagePlay(run, 2);
      const round = state.run.rounds[state.run.index];
      round.hintTarget = takeHint(round, state.now);
      round.hintUntil = state.now + 4;
      return state;
    }
    case 'pause':
      return { screen: SCREEN_PAUSED, run, now: 22, medals: null };
    case 'roundend': {
      const state = stagePlay(run, 8);
      state.screen = SCREEN_ROUND_END;
      return state;
    }
    case 'finale': {
      // Four rounds played out, each closed, then the finale.
      run.rounds.forEach((round, i) => {
        if (i !== 3) run.index = i;
        if (i === 1) miss(round, 200, 200, 10);
        findSome(run, i === 3 ? 6 : round.differences.length, 20);
        round.secondsLeft = i === 3 ? 26 : 40;
        round.closed = true;
        run.points += round.points;
        run.total += foundCount(round);
      });
      run.index = 3;
      return { screen: SCREEN_FINALE, run, now: 30, medals: null };
    }
    default:
      return { screen: SCREEN_TITLE, run, now: 0, medals: null };
  }
}
