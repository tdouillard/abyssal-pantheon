// Shared inputs and pixel helpers for the water layers: depth, the ordered-dither fade every layer uses, and deep colours.
import { hexToRgb, mixHex, type Rgb } from '../../../utils/color';
import { bayer } from '../kit';
import type { AmbientEvent, HubMoodId, HubPalette, ReactionView } from '../types';
import { WATER_ROWS, WATER_TOP } from './tuning';

/** What one water layer needs for this frame. */
export interface WaterFrame {
  readonly ctx: CanvasRenderingContext2D;
  readonly palette: HubPalette;
  readonly moodId: HubMoodId;
  /** Storm mood: stronger sway, more ripple breaks, rain. */
  readonly storm: boolean;
  readonly time: number;
  readonly react: ReactionView;
  /** Running ambient events (flying fish, jellies). */
  readonly events: readonly AmbientEvent[];
  /** Quay x positions of the lamps that are switched off: no streak under them. */
  readonly darkLamps: readonly number[];
}

/** Clamps a number to 0..1. */
export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Depth of a row: 0 at the waterline, 1 at the bottom of the picture. */
export function depthOf(y: number): number {
  return clamp01((y - WATER_TOP) / (WATER_ROWS - 1));
}

/** Value at t on a piecewise-linear curve through ascending (t, value) stops, clamped at both ends. */
export function piecewise(stops: ReadonlyArray<readonly [number, number]>, t: number): number {
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (!first || !last) return 0;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < stops.length; i++) {
    const [t0, v0] = stops[i - 1] ?? first;
    const [t1, v1] = stops[i] ?? last;
    if (t <= t1) return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
  }
  return last[1];
}

/** Draws one pixel when the ordered dither at its position passes `visible` (0..1). The only fade the water uses. */
export function fadeDot(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string, visible: number): void {
  if (visible <= 0 || bayer(x, y) >= visible) return;
  ctx.fillStyle = colour;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** A horizontal run of dithered pixels from (x, y). */
export function fadeRun(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, colour: string, visible: number): void {
  for (let i = 0; i < length; i++) fadeDot(ctx, x + i, y, colour, visible);
}

/** Five dark-to-light tones of the titan's skin and shell. */
export type Ramp = readonly [string, string, string, string, string];

/** Shell and body ramp sunk toward the water, so the titan reads as dark and submerged. */
export function submergedRamp(palette: HubPalette): Ramp {
  const [s0, s1, s2, s3, s4] = palette.stone;
  const [, w1, w2] = palette.water;
  return [mixHex(s0, w2, 0.45), mixHex(s1, w2, 0.5), mixHex(s2, w1, 0.55), mixHex(s3, w1, 0.65), mixHex(s4, w1, 0.75)];
}

/** The head's skin ramp: a touch lighter than the shell, so the silhouette reads against it. */
export function headRamp(palette: HubPalette): Ramp {
  const [s0, s1, s2, s3, s4] = palette.stone;
  const [, w1] = palette.water;
  return [mixHex(s0, w1, 0.35), mixHex(s1, w1, 0.4), mixHex(s2, w1, 0.45), mixHex(s3, w1, 0.5), mixHex(s4, w1, 0.6)];
}

/** Deep water colour at depth d: surface tint, then mid depth, then the abyss. */
export function deepRgb(palette: HubPalette, d: number): Rgb {
  const [top, mid, abyss] = palette.water;
  return d < 0.5 ? hexToRgb(mixHex(top, mid, d * 2)) : hexToRgb(mixHex(mid, abyss, (d - 0.5) * 2));
}
