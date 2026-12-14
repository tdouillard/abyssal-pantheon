// Art QA budgets and the export sizes shared by the scene, the art exporter and the palette tests.

/** Native render size every layer is authored at. */
export const NATIVE = { width: 640, height: 360 } as const;
/** Backdrop parallax travel in native pixels. */
export const PARALLAX = { far: 2, near: 5 } as const;
/** Boss arena: the calm dark box behind the board (native px, matches the board zone) and its soft edge and tint strength. */
export const BOSS_ZONE = { x0: 130, x1: 510, y0: 90, y1: 300, edge: 28, strength: 0.55 } as const;
/** Boss motion: body bob in whole pixels and its rate, the glow pulse rate and depth, and the flash on pulseBoss(). */
/** Board tiles are see-through in boss rounds so the colossus behind the board stays visible. */
export const BOSS_TILE_ALPHA = 0.42;

export const BOSS_MOTION = { bobPx: 2, bobHz: 0.18, glowHz: 0.5, glowPulse: 0.22, glowBase: 0.8, glowFlash: 0.5 } as const;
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

/** Unit HUD geometry in native pixels: bars sit above the head, trait badges above the stars. */
export const BAR = { width: 28, hp: 3, mana: 2, gap: 1, backing: 1, lift: 6, hpTick: 1000, manaTick: 20 } as const;
/** Item and star marks stacked above the bar; trait badges (dark tile, trait-colour frame, glyph inside) stacked above the stars. */
export const MARK = { itemSize: 5, itemOutline: 1, itemSpacing: 8, itemGap: 2, starGap: 6, badgeSize: 15, badgeOutline: 1, badgeSpacing: 16, badgeRise: 2 } as const;
/** Item marks take a colour from this palette by hashing the item id, so each item keeps one colour. */
export const ITEM_PALETTE = [0xf2cc6b, 0x7fc8ff, 0xd9614e, 0x6fd08c, 0xc9a7ff, 0xffb86b] as const;
/** Bar and HUD ink colours that are not team or FX tokens. */
export const HUD_COLOR = { ink: 0x0d1418, mana: 0x5fd4ff, shield: 0xe8f4ff, star: 0xf2cc6b } as const;

export const AuraKind = { None: 'none', Silver: 'silver', Gold: 'gold' } as const;
export type AuraKind = (typeof AuraKind)[keyof typeof AuraKind];
export interface StarStyle {
  /** Sprite scale for this star level (the mockup's 1, 1.25 and 1.5). */
  readonly scale: number;
  readonly aura: AuraKind;
}
/** Star presentation by level. The gold aura pulses on Medium and High only. */
export const STAR_STYLE: Record<number, StarStyle> = {
  1: { scale: 1, aura: AuraKind.None },
  2: { scale: 1.25, aura: AuraKind.Silver },
  3: { scale: 1.5, aura: AuraKind.Gold },
};
/** Aura colours, alpha and pulse; the aura spans this multiple of the base ring. */
export const AURA = {
  silver: 0xd6e2ea,
  gold: 0xf2cc6b,
  silverAlpha: 0.35,
  goldAlpha: 0.5,
  widen: 1.6,
  pulseRate: 4,
  pulseDepth: 0.35,
} as const;
