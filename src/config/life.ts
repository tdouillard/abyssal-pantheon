// Tuning for the animated life layer behind the board: counts, speeds and timings, in design pixels (640 x 360).
import { Quality } from './settings';

/** The design space the backdrop is painted in; life positions use it and scale to the native size. */
export const LIFE_DESIGN = { width: 640, height: 360 } as const;

/** Ground line of the backdrop: kelp roots and bubble vents sit on it. */
export const LIFE_FLOOR_Y = 202;

/** The board area: life fades here so units stay readable. */
export const LIFE_BOARD = { left: 130, right: 510, top: 70, bottom: 330 } as const;

/** Alpha multiplier for life inside the board area. */
export const LIFE_BOARD_ALPHA = 0.3;

/** Most sprites one world may hold at high quality (checked by the plan tests). */
export const LIFE_SPRITE_CAP = 150;

/** Share of the ambient and creature counts kept per quality. Low keeps only the light rays. */
export const LIFE_DENSITY: Readonly<Record<Quality, number>> = {
  [Quality.Low]: 0,
  [Quality.Medium]: 0.5,
  [Quality.High]: 1,
};

/** Design pixels past the screen edge before a drifting sprite wraps around. */
export const LIFE_EDGE = 8;

/** Shared sway rate of wobbling sprites, in radians per second. */
export const DRIFT = { wobbleRate: 1.6 } as const;

/** Fish schools: members hover around a drifting centre in the upper water. */
export const FISH = {
  minSchool: 3,
  maxSchool: 12,
  minLength: 5,
  maxLength: 9,
  flickSeconds: 0.18,
  cruiseSpeed: 22,
  verticalSpeed: 6,
  reverseChance: 0.25,
  turnMinSeconds: 4,
  turnMaxSeconds: 9,
  spread: 12,
  wobble: 1.5,
  topY: 14,
  bottomY: 62,
  alpha: 0.85,
} as const;

/** Rare distant silhouettes that cross the far water. */
export const WHALE = {
  minGapSeconds: 30,
  maxGapSeconds: 60,
  crossSeconds: 40,
  minWidth: 60,
  maxWidth: 120,
  alpha: 0.16,
  y: 44,
} as const;

/** Jellyfish: a four-frame bell pulse with a slow bob. */
export const JELLY = {
  count: 3,
  frames: 4,
  frameSeconds: 0.25,
  driftSpeed: 4,
  bobPixels: 3,
  bobSeconds: 3.5,
  minY: 40,
  maxY: 150,
  alpha: 0.6,
} as const;

/** Kelp strands rooted at the left and right floor edges. */
export const KELP = {
  strands: 4,
  segments: 10,
  segmentHeight: 8,
  rootDrop: 14,
  edgeInset: 10,
  spacing: 24,
  sway: 3,
  swaySpeed: 1.2,
  phaseStep: 0.45,
  alpha: 0.9,
} as const;

/** Bubble columns from floor vents; vent worlds get more bubbles and a heat shimmer. */
export const BUBBLES = {
  columns: 2,
  ventColumns: 3,
  perColumn: 5,
  ventPerColumn: 8,
  speed: 14,
  wobble: 2,
  alpha: 0.7,
  shimmerAlpha: 0.12,
  shimmerSpeed: 4,
  spots: [70, 580, 300] as readonly number[],
} as const;

/** Light shafts from the surface: diagonal bands with a slow drifting alpha. */
export const RAYS = {
  shallowCount: 4,
  otherCount: 2,
  shallowAlpha: 0.2,
  otherAlpha: 0.07,
  height: 150,
  band: 4,
  lean: 0.18,
  peak: 0.85,
  top: -12,
  spread: 40,
  sway: 12,
  swaySpeed: 0.25,
  pulseSeconds: 6,
  fadeY: 200,
} as const;

/** Caustic light net flickering on the floor of shallow worlds. */
export const CAUSTICS = {
  count: 8,
  depthMax: 0.3,
  minY: 206,
  maxY: 300,
  alpha: 0.35,
  pulseSeconds: 3,
} as const;

/** Counts of drifting pixel particles per world (scaled by quality density). */
export const AMBIENT = {
  embers: 14,
  snow: 14,
  glints: 5,
  rain: 20,
  spores: 12,
  ink: 5,
  motes: 8,
} as const;

/** Storm flashes: a full-width white wash that decays quickly. */
export const LIGHTNING = {
  minGapSeconds: 6,
  maxGapSeconds: 14,
  flashAlpha: 0.22,
  decayPerSecond: 2.5,
} as const;
