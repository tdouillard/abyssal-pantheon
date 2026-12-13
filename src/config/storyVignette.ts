// Layout and pixel constants for the story vignette: the scene plate, its backdrop band, the speaker on the ground line, and the motes.
export const STORY_PLATE = {
  /** Native plate size, aspect about 640:220. The stage crops it with cover, anchored to the bottom. */
  width: 640,
  height: 220,
  /** Full native height of the world backdrop; the plate shows the band starting at `bandTop`. */
  backdropHeight: 360,
  bandTop: 70,
  /** Ground line in plate pixels: the speaker's feet and shadow rest here. */
  groundY: 210,
  /** Speaker art: whole-number scale of its 24 px art and its left edge (inside the safe area of the left third). */
  portraitScale: 5,
  portraitX: 56,
  /** Head centre as a fraction of the sprite height, for the accent glow. */
  headY: 0.3,
  shadowRx: 52,
  shadowRy: 8,
  /** Accent glow behind the head: radius in plate pixels, peak weight, and how far it pulls toward the accent. */
  glowRadius: 72,
  glowStrength: 0.75,
  glowMix: 0.5,
  /** Vignette: edges pull toward the world's darkest colour, in ordered-dither steps. */
  vignetteStart: 0.95,
  vignetteRange: 0.55,
  vignetteMix: 0.7,
} as const;

/** Levels of the ordered dither (the 4x4 Bayer matrix holds 0 to 15). */
export const DITHER_LEVELS = 16;

/** 4x4 Bayer matrix, row-major, for ordered dithering. */
export const BAYER_4: readonly number[] = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Mask of the 4x4 Bayer matrix, so dither lookups wrap with a bit-and. */
export const BAYER_MASK = 3;

/** Ambient marine snow over the plate: layers from far (small, slow, dim) to near (larger, faster, brighter). */
export const STORY_MOTES = {
  colour: '#e8f6ff',
  layers: [
    { count: 16, speed: 4, size: 1, alpha: 0.35 },
    { count: 7, speed: 9, size: 2, alpha: 0.6 },
  ],
  /** Sideways drift as a share of the fall speed, and the sway amplitude in plate pixels. */
  drift: 0.35,
  sway: 3,
  swayHz: 0.4,
} as const;
