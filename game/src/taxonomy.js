// The taxonomy of differences: each difference a round can hold is one of these kinds, and the
// kind decides how fair it is to find and how the hint speaks of it. The tally of the kinds the
// harbor can show is the atlas's count.

export const KINDS = [
  { id: 'added', label: 'something added', why: 'an extra shape stands where the picture was empty', hint: 'look for a shape that has no twin' },
  { id: 'removed', label: 'something gone', why: 'a shape of the left picture is missing on the right', hint: 'look for a gap where something stood' },
  { id: 'moved', label: 'something moved', why: 'a shape sits a little off its twin', hint: 'compare a shape against its twin' },
  { id: 'recolored', label: 'a color changed', why: 'one shape wears another color', hint: 'follow one color across the pair' },
  { id: 'counted', label: 'one more or fewer', why: 'a repeated shape is one more or one fewer', hint: 'count a row of small shapes' },
  { id: 'reshaped', label: 'a shape changed', why: 'a shape is drawn in another form', hint: 'study a silhouette against its twin' },
];

/** The kind of a difference, read from what the element does when its variant changes. */
export function kindOf(name, variant) {
  return KINDS.find((k) => k.id === kindId(name, variant));
}

/** The kind's id, for the tally and the atlas. */
function kindId(name, variant) {
  if (name === 'bird' || name === 'lanterns' || name === 'crate') return 'counted';
  if (name === 'rowboat' || name === 'dinghy') return 'moved';
  if (name === 'buoy' && variant === 2) return 'removed';
  if (name === 'flag' && variant === 2) return 'removed';
  if (name === 'crane' && variant === 2) return 'removed';
  if (name === 'gull' && variant === 2) return 'removed';
  if (name === 'tower') return 'reshaped';
  if (name === 'sun') return 'moved';
  if (name === 'cloud') return 'reshaped';
  if (name === 'lamp' || name === 'warehouse' || name === 'sailboat') return 'recolored';
  return 'reshaped';
}

/** How many differences of each kind a set holds, in KINDS order, only the kinds present. */
export function tally(differences) {
  const counts = new Map();
  for (const d of differences) {
    const k = kindId(d.el.name, d.variant);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return KINDS.filter((k) => counts.has(k.id)).map((k) => ({ ...k, count: counts.get(k.id) }));
}

/** The kinds a whole harbor can show, counted: every kind with at least one element that makes it. */
export const TAXONOMY_COUNT = KINDS.length;
