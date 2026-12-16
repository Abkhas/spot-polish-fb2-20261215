// The round's rules: its clock, the finds, the misses and the score. Pure state and small
// updates, no drawing: the renderer reads it and the loop feeds it.

import { RULES } from './config.js';

/** Points a find is worth: more for a quicker find, more for the later ones in a round. */
export function findPoints(differencesLeft, secondsLeft, streak) {
  const speed = Math.round((secondsLeft / RULES.secondsPerRound) * 40);
  const late = (RULES.differencesPerRound - differencesLeft) * 10;
  return 100 + speed + late + Math.min(streak, 6) * 10;
}

/** A fresh round: a port, its differences, the clock and the tally. */
export function createRound(plan) {
  return {
    index: plan.index,
    port: plan.port,
    changed: plan.changed,
    differences: plan.differences.map((d) => ({ ...d, found: false })),
    secondsLeft: RULES.secondsPerRound,
    secondsTotal: RULES.secondsPerRound,
    misses: 0,
    points: 0,
    streak: 0,
    bestStreak: 0,
    lastFind: null,
    lastMiss: null,
    closed: false,
    hintUntil: 0,
    hintCharge: 0,
    hintUses: 0,
    done: false,
    outOfTime: false,
  };
}

export function remaining(round) {
  return round.differences.filter((d) => !d.found).length;
}

export function foundCount(round) {
  return round.differences.length - remaining(round);
}

/** Which difference, if any, is at a point in picture coordinates. */
export function hitTest(round, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const d of round.differences) {
    if (d.found) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= Math.max(d.r, 26) && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  return best;
}

/** A click that found nothing: the clock pays for it. */
export function miss(round, x, y, now) {
  round.misses += 1;
  round.streak = 0;
  round.secondsLeft = Math.max(0, round.secondsLeft - RULES.wrongPenaltySeconds);
  round.lastMiss = { x, y, at: now };
  if (round.secondsLeft <= 0) round.outOfTime = remaining(round) > 0;
}

/** A click that found a difference: mark it, score it. */
export function find(round, difference, now) {
  if (difference.found) return 0;
  const wasLeft = remaining(round);
  difference.found = true;
  difference.foundAt = now;
  round.streak += 1;
  round.bestStreak = Math.max(round.bestStreak, round.streak);
  const gained = findPoints(wasLeft, round.secondsLeft, round.streak);
  round.points += gained;
  round.lastFind = { difference, gained, at: now };
  if (remaining(round) === 0) round.done = true;
  return gained;
}

/** One tick of the clock; returns true when the round just ran out. */
export function tick(round, dt) {
  if (round.done) return false;
  round.secondsLeft = Math.max(0, round.secondsLeft - dt);
  if (round.secondsLeft <= 0) {
    round.outOfTime = true;
    return true;
  }
  return false;
}

/** The clock as m:ss. */
export function clockText(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The clock as m:ss, to the tenth of a second under ten seconds left. */
export function clockExact(seconds) {
  if (seconds > 10) return clockText(seconds);
  const tenths = Math.max(0, Math.ceil(seconds * 10)) / 10;
  const whole = Math.floor(tenths);
  return `0:${String(whole).padStart(2, '0')}.${Math.round((tenths - whole) * 10)}`;
}
