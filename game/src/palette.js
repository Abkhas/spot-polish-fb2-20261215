// Color helpers: the harbor is painted from a few base colors, and each scene shifts them by a
// little so every round reads as a different hour of the same port.

/** Parse #rrggbb into [r, g, b]. */
export function toRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Back to #rrggbb. */
export function toHex(rgb) {
  return `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
}

/** A color shifted in lightness by amount (-1 dark to 1 light) and warmed or cooled by hue. */
export function shift(hex, amount, warm = 0) {
  const [r, g, b] = toRgb(hex);
  const target = amount > 0 ? 255 : 0;
  const k = Math.abs(amount);
  return toHex([
    r + (target - r) * k + warm * 14,
    g + (target - g) * k + warm * 4,
    b + (target - b) * k - warm * 12,
  ]);
}

/** Mix two colors, t from 0 (a) to 1 (b). */
export function mix(a, b, t) {
  const ra = toRgb(a);
  const rb = toRgb(b);
  return toHex([ra[0] + (rb[0] - ra[0]) * t, ra[1] + (rb[1] - ra[1]) * t, ra[2] + (rb[2] - ra[2]) * t]);
}

/** The same color at an alpha, as rgba(). */
export function alpha(hex, a) {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
