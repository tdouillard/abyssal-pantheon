// Ship's-deck scene (deck mode): palette and geometry of the painted sea, planks, rails, props and chalk grid.
export const DECK = {
  /** Sea bands from the horizon (lightest) down to the deep. */
  sea: ['#a9cfc9', '#86bcbc', '#5f9fa8', '#3f8191', '#2c6577', '#1f4d5f'],
  /** Share of the native height over which the sea darkens from the horizon. */
  seaDepthShare: 0.75,
  /** Side of the square Bayer matrix that dithers between neighbouring sea bands. */
  ditherSize: 4,
  /** Ordered-dither thresholds, row-major, 0 to ditherSize squared minus 1. */
  bayer: [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
  seaGlint: '#d8efe8',
  /** Glints only appear below this native row, so the horizon stays clean. */
  glintTop: 30,
  /** Glint cells are this many pixels wide; a chosen glint is glintLength pixels long. */
  glintCell: 4,
  glintLength: 2,
  glintChance: 0.004,
  /** Deck wood tones, darkest first. Index 0 is also the grain and mast cap colour. */
  wood: ['#4b2f1a', '#5b3a20', '#6a4526', '#78502d'],
  /** Hull-edge and rail colours (the darkest tone, kept for the bulwark only). */
  seam: '#2c1a0d',
  highlight: '#8a6136',
  rail: '#3a2414',
  /** Plank-level detail: mid-dark seams, a faint lit edge, and small nail heads. Kept close to the wood tones for a calm deck. */
  plankSeam: '#5b3a20',
  plankEdge: '#6a4526',
  nail: '#7d5630',
  rope: '#c9b089',
  crate: '#7a5530',
  chalk: '#ece0c4',
  /** Planks are vertical strips this many pixels wide, cut into joints along their length. */
  plankWidth: 7,
  jointSpacing: 90,
  /** Seed salt for the per-plank joint offset, so joints do not line up across the deck. */
  jointSeed: 7,
  /** Share of plank edges that get a seam, and of plank joints that get a joint line (both hash-based). */
  seamShare: 0.3,
  seamSeed: 5,
  jointShare: 0.5,
  /** Share of plank joints that get nail heads, and their seed salt. */
  nailShare: 0.15,
  nailSeed: 11,
  /** Share of 2-pixel grain cells drawn darkest, and their cell width. */
  grainShare: 0.03,
  grainCell: 2,
  /** Nail heads sit inset from each plank edge, on rows from top (inclusive) to bottom (exclusive) of a joint. */
  nailSpot: { inset: 2, top: 2, bottom: 3 },
  /** Hull outline: the board plus a side margin, with a bow that tapers above the top row. */
  bow: { margin: 16, gap: 10, length: 64 },
  railWidth: 6,
  mast: { drop: 34, radius: 7, capRadius: 5, capRise: 1 },
  /** Coiled rope rings in the bottom-left corner, drawn squashed by the board tilt. */
  ringRadii: [6, 9, 12],
  ringInset: 2,
  ringDrop: 30,
  /** Angular step in radians when tracing a ring. */
  ringStep: 0.05,
  /** Crates sit on the right margin: offset from the hull's right edge and top, with a frame of this size. */
  crates: [
    { right: 8, down: 30 },
    { right: 6, down: 44 },
  ],
  crateWidth: 13,
  crateHeight: 11,
  crateReach: 6,
  crateInset: 1,
  /** Chalk hex outline: inset from the hex radius, a dash gap every chalkDash pixels, and alpha per half. */
  chalkInset: 0.94,
  chalkDash: 3,
  chalkAlpha: { player: 0.7, enemy: 0.35 },
} as const;
