// Zone colours for the pixel backdrop, derived from a world's five palette tokens.
import type { WorldDef } from '../../../core/content/world';
import { hexToRgb, mixHex, type Rgb } from '../../../utils/color';

export interface ZoneColors {
  readonly deep: Rgb;
  readonly rock: Rgb;
  readonly rockLit: Rgb;
  readonly light: Rgb;
  readonly fog: Rgb;
  readonly water: Rgb;
  readonly warm: Rgb;
  readonly accent: Rgb;
  readonly moss: Rgb;
  readonly stone: Rgb;
  readonly tower: Rgb;
  /** Shallow worlds get a reflective water surface; deeper ones a silt floor. */
  readonly surface: boolean;
}

const BLACK = '#000000';
const WHITE = '#ffffff';
const SURFACE_DEPTH = 0.3;

export function zoneColors(world: WorldDef): ZoneColors {
  const { top, mid, base, accentA, accentB } = world.palette;
  const c = (hex: string): Rgb => hexToRgb(hex);
  return {
    deep: c(mixHex(base, BLACK, 0.35)),
    rock: c(mixHex(mid, base, 0.6)),
    rockLit: c(mixHex(top, mid, 0.35)),
    light: c(mixHex(top, WHITE, 0.5)),
    fog: c(mixHex(top, mid, 0.45)),
    water: c(mixHex(mid, base, 0.55)),
    warm: c(accentA),
    accent: c(accentB),
    moss: c(mixHex(accentB, mid, 0.5)),
    stone: c(mixHex(mid, base, 0.4)),
    tower: c(mixHex(mid, base, 0.5)),
    surface: world.depth < SURFACE_DEPTH,
  };
}

/** Mixes two colours. */
export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const css = (c: Rgb): string => `rgb(${c.map(Math.round).join(',')})`;
export const BLACK_RGB: Rgb = [0, 0, 0];
