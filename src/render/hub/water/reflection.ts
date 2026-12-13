// Mirrors the painted town into the water row by row with a sway and ripple breaks, then tints and fades it with depth.
import { noise, bayer } from '../kit';
import { hexToRgb, type Rgb } from '../../../utils/color';
import type { HubPalette } from '../types';
import { deepRgb, depthOf, fadeRun, piecewise, type WaterFrame } from './frame';
import { DEPTH_STEPS, REFLECTION_VISIBILITY, RIPPLE, SWAY, WATER_BOTTOM, WATER_TOP, WATER_WIDTH } from './tuning';

const CHANNELS = 3;
const PIXEL_BYTES = 4;

/** Share of the mirror that shows at depth d (0..1). */
export function reflectionVisibility(d: number): number {
  return piecewise(REFLECTION_VISIBILITY, d);
}

/** Paints every water row: a mirrored source row with its sway, or a flat ripple break line. */
export function mirrorRows(frame: WaterFrame, upper: HTMLCanvasElement): void {
  for (let y = WATER_TOP; y <= WATER_BOTTOM; y++) {
    if (isRippleBreak(y, frame.storm, frame.time)) paintBreak(frame, y);
    else mirrorRow(frame.ctx, upper, WATER_TOP - 1 - (y - WATER_TOP), y, rowOffset(y, frame));
  }
}

/** Reads the water rows back once, tints them toward the reflection colour and fades them toward the deep with dither. */
export function tintDepth(frame: WaterFrame): void {
  const { ctx, palette } = frame;
  const image = ctx.getImageData(0, WATER_TOP, WATER_WIDTH, WATER_BOTTOM - WATER_TOP + 1);
  const tint = hexToRgb(palette.reflectionTint);
  for (let row = 0; row <= WATER_BOTTOM - WATER_TOP; row++) tintRow(image.data, row, WATER_TOP + row, palette, tint);
  ctx.putImageData(image, 0, WATER_TOP);
}

/** True when this row is replaced by a flat surface line; the stripe pattern drifts with time. */
export function isRippleBreak(y: number, storm: boolean, time: number): boolean {
  const chance = storm ? RIPPLE.stormChance : RIPPLE.calmChance;
  return ((y * RIPPLE.rowStep + time * RIPPLE.drift) % 1) < chance;
}

/** Sideways offset of a row in px: a depth-scaled sine plus a shared slow sway. */
export function rowOffset(y: number, frame: WaterFrame): number {
  const amp = SWAY.depthAmp * depthOf(y) * (frame.storm ? SWAY.stormScale : 1);
  const own = Math.sin(y * SWAY.rowFreq + frame.time * SWAY.timeFreq) * amp;
  const shared = Math.sin(y * SWAY.sharedRowFreq - frame.time * SWAY.sharedFreq);
  return Math.round(own) + Math.round(shared);
}

/** Copies one source row shifted by dx; the gap at the row end is filled with its edge pixel. */
function mirrorRow(ctx: CanvasRenderingContext2D, upper: HTMLCanvasElement, sy: number, y: number, dx: number): void {
  const last = WATER_WIDTH - 1;
  ctx.drawImage(upper, 0, sy, WATER_WIDTH, 1, dx, y, WATER_WIDTH, 1);
  if (dx > 0) ctx.drawImage(upper, 0, sy, 1, 1, 0, y, dx, 1);
  if (dx < 0) ctx.drawImage(upper, last, sy, 1, 1, WATER_WIDTH + dx, y, -dx, 1);
}

/** A flat surface line in the surface tint with sparse lighter glints. */
function paintBreak(frame: WaterFrame, y: number): void {
  const { ctx, palette } = frame;
  ctx.fillStyle = palette.water[0];
  ctx.fillRect(0, y, WATER_WIDTH, 1);
  const visible = 1 - depthOf(y) * 0.85;
  for (let x = 0; x < WATER_WIDTH; x++) {
    if (noise(x, y, RIPPLE.seed) < RIPPLE.glintChance) continue;
    fadeRun(ctx, x, y, 2 + Math.floor(noise(x, y, RIPPLE.seed + 1) * 3), palette.moonHalo, visible);
  }
}

/** Mixes one row toward the tint, then toward the depth colour in quarter steps, dithered between them. */
function tintRow(data: Uint8ClampedArray, row: number, y: number, palette: HubPalette, tint: Rgb): void {
  const d = depthOf(y);
  const deep = deepRgb(palette, d);
  const level = (1 - reflectionVisibility(d)) * DEPTH_STEPS;
  const lo = Math.floor(level);
  const frac = level - lo;
  const mix = palette.reflectionMix;
  const thresholds = [bayer(0, y), bayer(1, y), bayer(2, y), bayer(3, y)];
  for (let x = 0; x < WATER_WIDTH; x++) {
    const w = Math.min(1, (lo + ((thresholds[x & 3] ?? 0) < frac ? 1 : 0)) / DEPTH_STEPS);
    const i = (row * WATER_WIDTH + x) * PIXEL_BYTES;
    for (let c = 0; c < CHANNELS; c++) {
      const src = data[i + c] ?? 0;
      const tinted = src + ((tint[c] ?? 0) - src) * mix;
      data[i + c] = tinted + ((deep[c] ?? 0) - tinted) * w;
    }
  }
}
