// Layout and pixel constants for the story vignette: the scene plate, its backdrop band, the speaker on the ground line, and the motes.
export const STORY_PLATE = {
  /** Native plate size, aspect about 640:220. The stage crops it with cover, anchored to the bottom. */
  width: 640,
  height: 220,
  /** Full native height of the world backdrop; the plate shows the band starting at `bandTop`. */
  backdropHeight: 360,
  bandTop: 70,
  /**
   * Speaker cameo: a framed inset in the lower-left with the 24 px art at x2, the plate's own native grid scaled
   * like everything else. Its frame is `cameoFrame` pixels wide, the art sits `cameoPad` pixels inside the frame.
   */
  cameoScale: 2,
  cameoPad: 8,
  cameoFrame: 3,
  /** Left edge: clear of the widest cover crop (about 72 px a side at 1920x1080). */
  cameoX: 88,
  cameoBottomGap: 12,
  /** Accent glow behind the speaker: radius in plate pixels, peak weight, and how far it pulls toward the accent. */
  glowRadius: 40,
  glowStrength: 0.75,
  glowMix: 0.5,
  /** Vignette: edges pull toward the world's darkest colour, in ordered-dither steps. */
  vignetteStart: 0.95,
  vignetteRange: 0.55,
  vignetteMix: 0.7,
} as const;

/** Cameo frame and background colours: the UI's brass, ink and outline tokens, mirrored at native pixels. */
export const CAMEO_COLOURS = {
  outline: '#1a1008',
  brassHi: '#e6b65a',
  brass: '#b8893a',
  brassDark: '#6e5424',
  inkHi: '#18242b',
  ink: '#0d1418',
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
