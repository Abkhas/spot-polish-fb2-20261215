// The rival lampkeepers: three other hunters on the same harbor, each with a pace of their own.
// Their finds are counted from the clock, so they are the same on every visit of a seed, and
// the footer shows only the one nearest you in the hunt, never the whole field.

export const RIVALS = [
  { name: 'Maren Quill', pace: 26, color: '#8fd3c7', mark: 'MQ' },
  { name: 'Ost Kettleby', pace: 31, color: '#f0b27a', mark: 'OK' },
  { name: 'Iris Vane', pace: 36, color: '#b9a6e8', mark: 'IV' },
];

/** How many finds a rival has after `elapsed` seconds of a round. */
export function rivalFinds(rival, elapsed, total) {
  return Math.min(total, Math.floor(elapsed / rival.pace));
}

/** The rival nearest you: the one whose count is closest to yours, the first of a tie. */
export function nearestRival(finds, elapsed, total) {
  let best = RIVALS[0];
  let bestGap = Infinity;
  for (const rival of RIVALS) {
    const gap = Math.abs(rivalFinds(rival, elapsed, total) - finds);
    if (gap < bestGap) {
      best = rival;
      bestGap = gap;
    }
  }
  return { rival: best, finds: rivalFinds(best, elapsed, total) };
}
