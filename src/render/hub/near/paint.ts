// Shared painting helpers for the harbour: rectangles, lines, shape masks, warm lamp light and the lit ramps of paper, bone and sail.
import { mixHex } from '../../../utils/color';
import { hazeBox, Mask, outlineMask, shadeMask } from '../kit';
import { HUB_NATIVE, type HubPalette } from '../types';

export type Ctx = CanvasRenderingContext2D;
export type Ramp = readonly string[];
export type Pt = readonly [number, number];

/** A warm light source for the static lamp pass: tints pixels within `reach` pixels. */
export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly reach: number;
}

const FULL_TURN = Math.PI * 2;
const LAMP_MIX = 0.6;
const STONE_GRAIN = 0.1;

/** Moon light comes from the upper left, so lit edges face up-left. */
export const MOON_LIGHT = { dx: -1, dy: -1 } as const;

/** Fills a rectangle with one colour. */
export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string): void {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}

/** Plots one pixel. */
export function pixel(ctx: Ctx, x: number, y: number, colour: string): void {
  ctx.fillStyle = colour;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** Plots a filled disc pixel by pixel (no antialiasing), for portholes and rings. */
export function plotDisc(ctx: Ctx, cx: number, cy: number, r: number, colour: string): void {
  ctx.fillStyle = colour;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r) ctx.fillRect(Math.round(cx) + dx, Math.round(cy) + dy, 1, 1);
    }
  }
}

/** A ramp entry clamped to its range. */
export function tone(ramp: Ramp, index: number): string {
  const i = Math.max(0, Math.min(ramp.length - 1, Math.round(index)));
  return ramp[i] ?? ramp[0] ?? '#000000';
}

/** A one-pixel line between two points. */
export function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, colour: string): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  ctx.fillStyle = colour;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 1, 1);
  }
}

/** Fills a polygon path with the current fill style. */
export function polyPath(ctx: Ctx, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** Fills a circle path with the current fill style (used inside masks only). */
export function discPath(ctx: Ctx, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, FULL_TURN);
  ctx.fill();
}

/** A mask covering a polygon. */
export function polyMask(pts: readonly Pt[]): Mask {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs));
  const y0 = Math.floor(Math.min(...ys));
  const w = Math.ceil(Math.max(...xs)) - x0 + 1;
  const h = Math.ceil(Math.max(...ys)) - y0 + 1;
  return Mask.draw(x0, y0, w, h, (ctx) => polyPath(ctx, pts));
}

/** A mask covering a rectangle. */
export function rectMask(x: number, y: number, w: number, h: number): Mask {
  return Mask.draw(x, y, w, h, (ctx) => ctx.fillRect(x, y, w, h));
}

/** A mask covering a disc. */
export function discMask(cx: number, cy: number, r: number): Mask {
  const x0 = Math.floor(cx - r) - 1;
  const y0 = Math.floor(cy - r) - 1;
  const size = Math.ceil(r * 2) + 3;
  return Mask.draw(x0, y0, size, size, (ctx) => discPath(ctx, cx, cy, r));
}

/** Shades a mask with the moon light and outlines it in its darkest tone, never black. */
export function solid(ctx: Ctx, mask: Mask, ramp: Ramp, seed = 0, grain = STONE_GRAIN): void {
  shadeMask(ctx, mask, { ramp, light: MOON_LIGHT, seed, grain });
  outlineMask(ctx, mask, tone(ramp, 0));
}

/** Shades a mask with the moon light and no outline (for parts that sit inside another). */
export function shade(ctx: Ctx, mask: Mask, ramp: Ramp, seed = 0): void {
  shadeMask(ctx, mask, { ramp, light: MOON_LIGHT, seed, grain: STONE_GRAIN });
}

/** Warm lamp light: tints opaque pixels toward the lamp colour with a dithered falloff. Run once, after the static painting. */
export function warmLight(ctx: Ctx, lamps: readonly Lamp[], colour: string): void {
  hazeBox(ctx, 0, 0, HUB_NATIVE.width, HUB_NATIVE.height, colour, (x, y) => {
    let best = 0;
    for (const lamp of lamps) {
      const d = Math.hypot(x - lamp.x, y - lamp.y) / lamp.reach;
      if (d < 1) best = Math.max(best, (1 - d) * LAMP_MIX);
    }
    return best;
  });
}

/** Lit paper for charts and notes: stone light mixed toward warm lamp light. */
export function paperRamp(p: HubPalette): Ramp {
  return [mixHex(p.stone[4], p.wood[4], 0.5), mixHex(p.stone[4], p.lamp[2], 0.45), mixHex(p.stone[4], p.lamp[2], 0.8)];
}

/** Pale bone for teeth, ribs, skin and fish skeletons. */
export function boneRamp(p: HubPalette): Ramp {
  return [mixHex(p.stone[2], p.lamp[2], 0.35), mixHex(p.stone[4], p.lamp[2], 0.5), mixHex(p.stone[4], p.lamp[2], 0.85)];
}

/** Canvas sails: cloth washed toward pale stone and warm lamp light so they read as sailcloth, not banners. */
export function sailRamp(p: HubPalette): Ramp {
  return p.cloth.map((c) => mixHex(mixHex(c, p.stone[4], 0.4), p.lamp[2], 0.3));
}

/** Dark iron: from the darkest stone to a cool highlight. */
export function ironRamp(p: HubPalette): Ramp {
  return [p.stone[0], p.stone[1], p.stone[2], p.stone[4]];
}
