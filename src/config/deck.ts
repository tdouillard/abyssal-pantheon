// Ship's-deck scene (deck mode): palette, geometry, props and timing for the sea, planks, rails, gear and animation.
export const DECK = {
  /** Sea bands from the horizon (lightest) down to the deep. */
  sea: ['#b8dcd2', '#93c5c0', '#6fa9ab', '#4f8f98', '#37768a', '#245d70', '#1a4656'],
  /** Share of the native height over which the sea darkens from the horizon. */
  seaDepthShare: 0.8,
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
  /** Deep-water streaks: a cell starts one with troughChance, troughLength pixels long, at troughAlpha. */
  seaTrough: '#123240',
  troughCell: 14,
  troughChance: 0.06,
  troughLength: 7,
  troughAlpha: 0.25,
  /** Animated crest dashes on the open sea, drawn by the life layer. */
  waves: { rowStep: 6, cell: 26, dash: 5, share: 0.5, alpha: 0.45, speed: 7, speedSpread: 0.6 },
  /** Foam flecks along the rails: a row shows one with foamShare, at foamAlpha, foamGap pixels off the rail. */
  foam: '#eaf7f1',
  foamShare: 0.6,
  foamAlpha: 0.55,
  foamGap: 1,
  /** Plank base colour (expanded to a hue-shifted six-step ramp) and the tones a plank joint picks from. */
  plankBase: '#7a4e2c',
  plankTones: { low: 1, high: 2 },
  /** Columns within this many pixels of the centre line are worn: one tone lighter. */
  wornPathHalf: 9,
  /** Planks are vertical strips this many pixels wide, cut into joints along their length. */
  plankWidth: 7,
  jointSpacing: 90,
  /** Seed salt for the per-plank joint offset, so joints do not line up across the deck. */
  jointSeed: 7,
  /** Share of plank edges that get a dark seam, and of plank joints that get a joint line (both hash-based). */
  seamShare: 0.3,
  seamSeed: 5,
  jointShare: 0.5,
  /** Share of plank joints that get nail heads, and their seed salt. */
  nailShare: 0.15,
  nailSeed: 11,
  /** Nail heads sit inset from each plank edge, on rows from top (inclusive) to bottom (exclusive) of a joint. */
  nailSpot: { inset: 2, top: 2, bottom: 3 },
  /** Grain lines run down each plank in runs of grainRun pixels; a run carries a line with grainShare. */
  grainRun: 14,
  grainShare: 0.5,
  grainSeed: 13,
  /** Share of plank joints that carry a knot, and its seed salt. */
  knotShare: 0.05,
  knotSeed: 17,
  /** Stains: a stainCell-wide grid cell holds one with stainShare, radius stainRadius to stainRadius plus stainSpread. */
  stainCell: 56,
  stainShare: 0.4,
  stainSeed: 23,
  stainRadius: 3,
  stainSpread: 3,
  stainAlpha: 0.35,
  stainColour: '#2a170a',
  /** Dark seam colour for hull edges, balusters and outlines. */
  seam: '#2c1a0d',
  nail: '#7d5630',
  highlight: '#8a6136',
  /** Hull outline: the board plus a side margin (clear of the hex cells), with a bow that tapers above the top row. */
  bow: { margin: 24, gap: 10, length: 64 },
  railWidth: 6,
  /** Balusters cross the rail every balusterSpacing rows. */
  balusterSpacing: 5,
  rail: '#4a2c16',
  cap: '#a8743f',
  baluster: '#2f1b0d',
  mast: { drop: 34, radius: 7, capRadius: 5, capRise: 1 },
  /** Rigging: stays run from the mast to the frame's top edge (spread pixels above the mast), swaying by sway pixels. */
  rigging: { spread: 90, lineAlpha: 0.8, sway: 2, swayRate: 0.6, shadowAlpha: 0.22, shadowOffset: 3, shadowColour: '#120a04' },
  rope: '#c9b089',
  /** Coiled rope rings in the bottom-left corner, drawn squashed by the board tilt. */
  ringRadii: [6, 9, 12],
  ringInset: 2,
  ringDrop: 30,
  ringShadowAlpha: 0.5,
  /** Angular step in radians when tracing a ring. */
  ringStep: 0.05,
  /** Crates sit on the right margin: offset from the hull's right edge and top, with a frame of this size. */
  crates: [
    { right: 8, down: 30 },
    { right: 6, down: 44 },
  ],
  crate: '#7a5530',
  crateWidth: 13,
  crateHeight: 11,
  crateReach: 6,
  crateInset: 1,
  /** Side props: lantern, barrel, net, cannon, wheel, mop and bucket, as fractions of the native height. */
  placement: { lantern: 0.3, barrels: 0.5, net: 0.44, cannon: 0.36, wheel: 0.6, mop: 0.68, bucket: 0.77 },
  /** Lanterns hang this many pixels inside each rail; glow is a disc of glowRadius, flickering around glowAlpha. */
  lantern: { inset: 7, glowRadius: 6, glowAlpha: 0.18, flicker: 0.12, flickerRate: 5, glass: '#ffd27a', flame: '#fff3c2' },
  /** Barrels are a lighter, weathered oak (own ramp) so they read apart from the planks; staves every staveEvery columns. */
  barrel: { width: 9, height: 12, hoops: [2, 8], stackOverlap: 3, base: '#94693f', staveEvery: 3 },
  barrelInset: 3,
  cannon: { width: 18, height: 6, muzzle: '#1f1f24' },
  wheel: { radius: 7, spokes: 8, arcStep: 0.12, rim: '#a8743f', rimLit: '#d6ad78' },
  mop: { width: 4, height: 14, head: 4 },
  bucket: { width: 7, height: 8, handleRise: 2, inset: 4, narrowEvery: 3 },
  iron: '#4a4d55',
  ironLight: '#8a8f99',
  tin: '#5f8f96',
  cloth: '#c9a96a',
  /** Net: meshes every cell pixels over a width by height box, `gap` pixels outside the rail, with floats on floatShare of knots. */
  net: { width: 13, height: 16, gap: 2, cell: 3, floatShare: 0.3, alpha: 0.75, colour: '#9c8a62', float: '#e0643a' },
  /** Hatch in the bow: a frame of hatchWidth by hatchHeight, hatchOffsetX left of the mast, hatchOffsetY above the top row. */
  hatch: { width: 22, height: 16, offsetX: 26, offsetY: 24, bar: 4 },
  /** Gulls cross the sky band between bandTop and bandBottom (fractions of the height), one per period in periods (seconds). */
  gulls: { periods: [19, 27], flight: 7, flapRate: 2.5, bandTop: 0.03, bandBottom: 0.16, colour: '#1d2b33', alpha: 0.9 },
  /** Life layer: the overlay repaints at fps frames per second. */
  life: { fps: 10 },
  /** Chalk hex outline: inset from the hex radius, a dash gap every chalkDash pixels, and alpha per half. */
  chalk: '#ece0c4',
  chalkInset: 0.94,
  chalkDash: 3,
  chalkAlpha: { player: 0.7, enemy: 0.35 },
} as const;
