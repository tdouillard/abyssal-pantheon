// Art QA budgets and the export sizes shared by the scene, the art exporter and the palette tests.

/** Native render size every layer is authored at. */
export const NATIVE = { width: 640, height: 360 } as const;
/** Backdrop parallax travel in native pixels. */
export const PARALLAX = { far: 2, near: 5 } as const;
/** Boss key art covers this share of the native height. */
export const BOSS_ART_HEIGHT = 0.62;
/** Boss danger-zone telegraph: tint opacity, pulse depth and speed, and the countdown ring (colour is the `--danger` token). */
export const DANGER = {
  fill: 0.3,
  pulse: 0.12,
  pulseHz: 4,
  pulseHzGain: 6,
  edge: 0.95,
  inset: 0.95,
  ringRadius: 0.5,
  ringWidth: 2,
  ringTrack: 0.55,
} as const;
/** Colours the boss silhouette is reduced to. */
export const BOSS_COLORS = 24;

/** Colour budgets per asset kind (opaque and translucent pixels count, alpha folded into the colour). */
export const COLOR_BUDGET = {
  backgroundFar: 40,
  backgroundNear: 16,
  boss: 24,
  /** One unit frame: ramps of 4 to 6 tones over about 8 materials plus outline, rim and glow. */
  unit: 48,
} as const;

/** Share of opaque pixels allowed to be isolated true stray specks (no same-colour 8-neighbour, dither and ramp accents excluded). */
export const STRAY_LIMIT = { background: 0.06, sprite: 0.03 } as const;

/** Stray-metric exemptions (see the header of utils/pixelStats.ts). */
/** Dither dots repeat on a lattice this many pixels apart. */
export const DITHER_PERIOD = 2;
/** A dither dot needs at least this many opaque orthogonal sides, so edge specks are not mistaken for dither. */
export const DITHER_MIN_SIDES = 3;
/** A glint or outline accent differs from at least this many opaque orthogonal sides. */
export const GLINT_MIN_SIDES = 2;
/** Max RGB distance to a neighbour for a pixel to count as the same material ramp (one or two tone steps). */
export const RAMP_DISTANCE = 90;

/** Share of non-flat 8x8 tiles that are built from 2x2 blocks (a sign of a pixel-doubled layer). */
export const MIXED_SCALE_LIMIT = 0.05;

/**
 * Ceiling the unit palette test enforces (measured max over all units: 48 colours, 2.9% true stray, so it now equals the budgets above).
 * Never loosen it: if new unit art misses a budget, fix the art.
 */
export const UNIT_RATCHET = { colorSlack: 0, strayShare: STRAY_LIMIT.sprite } as const;

/** Units sampled by the palette test: first frame of each animation, every facing. */
export const UNIT_SAMPLE = { facings: 8, frame: 0 } as const;
/** How many units the palette test checks (the exporter writes them all). */
export const UNIT_TEST_COUNT = 12;
