// The finale: the run's closing page, with a medallion for each round (a lamp lit by how well
// the round went) and the run's standing. A perfect round is a gold medallion, a completed one
// silver, a round run out of time bronze.

export const MEDALS = {
  gold: { name: 'gold lantern', fill: '#f5c451', ink: '#4a3306', rim: '#b98a1e' },
  silver: { name: 'silver lantern', fill: '#cfd6df', ink: '#2c3542', rim: '#8b95a3' },
  bronze: { name: 'bronze lantern', fill: '#c98a5a', ink: '#3d2413', rim: '#8a5a33' },
};

/** The medallion's colors by name, for the finale page. */
export function medalLook(name) {
  return MEDALS[name] ?? MEDALS.bronze;
}

/** The medallion of a finished round. */
export function medalOf(round) {
  const found = round.differences.filter((d) => d.found).length;
  if (round.closed && found === round.differences.length && round.misses === 0) return 'gold';
  if (round.closed && found === round.differences.length) return 'silver';
  return 'bronze';
}

/** Each round with its medallion, in round order. */
export function medallions(run) {
  return run.rounds.map((round) => ({ index: round.index, medal: medalOf(round), points: round.points, found: round.differences.filter((d) => d.found).length, total: round.differences.length }));
}

/** What the run's medallions add up to, spoken under them. */
export function medalSummary(list) {
  const counts = new Map();
  for (const m of list) counts.set(m.medal, (counts.get(m.medal) ?? 0) + 1);
  return [...counts.entries()].map(([medal, n]) => `${n} ${MEDALS[medal]?.name ?? medal}${n === 1 ? '' : 's'}`).join(', ');
}
