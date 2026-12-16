// The hint: it points at the hardest difference still unfound and rings it for a few seconds,
// costing a slice of the clock. Each round's first hint is free of time, so a player who is
// stuck is helped without being punished for asking.

import { RULES } from './config.js';
import { kindOf } from './taxonomy.js';

/** Seconds a hint costs: the first in a round costs none, then a growing slice of the clock. */
export function hintCost(round) {
  return round.hintUses === 0 ? 0 : Math.round(RULES.secondsPerRound * 0.05 * round.hintUses);
}

/** The difference a hint points at: the one hardest to find (the smallest reach first). */
export function hintTarget(round) {
  const left = round.differences.filter((d) => !d.found);
  if (left.length === 0) return null;
  return left.reduce((a, b) => (b.r < a.r ? b : a));
}

/** Take a hint at `now` (seconds of play): ring its target and pay its cost. */
export function takeHint(round, now) {
  const target = hintTarget(round);
  if (!target) return null;
  round.hintUses += 1;
  round.secondsLeft = Math.max(1, round.secondsLeft - hintCost(round));
  round.hintUntil = now + 4;
  return target;
}

/**
 * The last find's line, spoken in the footer: why the change was there (what the kind is), and
 * how to spot the next one (the kind's search advice).
 */
export function hintLine(difference) {
  const kind = kindOf(difference.el.name, difference.variant);
  return { label: kind.label, why: `${kind.label}: ${kind.why}`, next: kind.hint };
}
