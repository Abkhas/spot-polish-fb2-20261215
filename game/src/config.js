// Every layout number and color in one place. The sheet is a fixed 1024x640 logical frame; the
// renderer scales it to the window, so nothing below depends on the screen size.

export const SHEET = { width: 1024, height: 640 };

/** The header strip across the top of the sheet. */
export const HEADER = { height: 52 };

/**
 * The two picture panels, side by side: 503x464 frames whose interiors are 478x437.
 * Left is the reference picture, right is the changed one.
 */
export const PANEL = {
  width: 503,
  height: 464,
  interiorWidth: 478,
  interiorHeight: 437,
  border: 12,
  leftX: 8,
  rightX: 513,
  y: 62,
};

/** A difference ring's radius, in picture pixels: the hunt's mark is 38 to 62 across. */
export const RING = { minRadius: 19, maxRadius: 31 };

/** Where the rest of the chrome sits inside the sheet: the atlas and the rival side by side,
 * then the reading band across the full width. */
export const FOOTER = { height: 64 };
export const RIVAL = { x: 592, y: 526, width: 424, height: 46 };
export const ATLAS = { x: 8, y: 526, width: 576, height: 46 };

/** Round rules. */
export const RULES = {
  secondsPerRound: 150,
  wrongPenaltySeconds: 5,
  rounds: 4,
  differencesPerRound: 8,
  /** The share of each picture's area that differences may sit in (keeps marks off the frame). */
  marginX: 26,
  marginY: 26,
  /** The smallest gap between two differences, center to center. */
  spacing: 96,
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';

/** Daylight off the water, then the lamps come on: the harbor's palette. */
export const PALETTE = {
  void: '#0b1220',
  headerInk: '#e9eef5',
  headerMuted: '#93a3b8',
  panelFrame: '#2a3a52',
  panelFrameGlow: '#3c5374',
  interior: '#efe4cf',
  interiorNight: '#18253a',
  ink: '#1c2a3a',
  inkMuted: '#5d6f86',
  ring: '#ffd166',
  ringInk: '#2b2110',
  found: '#7fd1a8',
  wrong: '#ff5d5d',
  good: '#b9f3d2',
  paper: '#f6efe1',
  lamp: '#ffd27a',
  lampWarm: '#ffb74d',
  water: '#2c6f8f',
  waterDeep: '#1c4f6b',
  boatRed: '#d96c5f',
  boatCream: '#f3e6cd',
  hull: '#7a4b3a',
  sail: '#f7f0e0',
  rivalInk: '#e9eef5',
  rivalMuted: '#93a3b8',
  rivalBar: '#324a66',
  atlasInk: '#e9eef5',
  atlasDot: '#ffd166',
  atlasDotEmpty: '#3a4d66',
};

/** Where the best standing is kept between visits (this browser only). */
export const BEST_KEY = 'twin-lantern-ports.best';
