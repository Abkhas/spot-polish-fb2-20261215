// The harbor atlas: one small dot for every difference in the run, lit when found, and the
// tally of the kinds of difference the harbor can show, counted.

import { KINDS } from './taxonomy.js';

/** Every difference of the run, in round order. */
export function atlasDots(run) {
  const dots = [];
  for (let i = 0; i < run.rounds.length; i += 1) {
    const round = run.rounds[i];
    const live = i === run.index;
    round.differences.forEach((d, j) => {
      dots.push({ found: d.found, live, round: i, index: j });
    });
  }
  return dots;
}

/** How many of the run's differences are found, and how many there are. */
export function atlasProgress(run) {
  let found = 0;
  let total = 0;
  for (const round of run.rounds) {
    total += round.differences.length;
    found += round.differences.filter((d) => d.found).length;
  }
  return { found, total };
}

/** The kinds of difference the harbor can show, counted by kind. */
export const ATLAS_KINDS = KINDS.map((kind) => kind.label);
