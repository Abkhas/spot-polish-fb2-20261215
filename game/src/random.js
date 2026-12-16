// A small seeded generator (mulberry32): the same seed always paints the same harbor.

export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer from min (inclusive) to max (exclusive). */
export function intBetween(random, min, max) {
  return min + Math.floor(random() * (max - min));
}

/** One item of a list. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** The same list in another order (a fresh copy). */
export function shuffled(random, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
