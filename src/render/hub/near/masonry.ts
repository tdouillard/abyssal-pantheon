// Masonry and roofing: block courses with joints and per-block tone, shingled slate, moss creeping up from the water and barnacles.
import { bayer, hazeBox, noise, type Mask } from '../kit';
import { pixel, solid, tone, type Ctx, type Ramp } from './paint';

const COURSE = 5;
const BLOCK = 11;
const BLOCK_HALF = 5;
const BLOCK_TINT = 0.25;
const SPECK = 0.93;
const SLATE_ROW = 4;
const SLATE_JOINT = 6;
const SLATE_SHIFT = 3;
const MOSS_FRINGE = 0.6;
const MOSS_LIFT = 2;
const MOSS_MAX = 6;
const TONE_CHOICES = 3;

/** Per-block tone step (-1, 0 or 1) from the block's course and column. */
function blockOffset(x: number, y: number, mask: Mask, seed: number): number {
  const course = Math.floor((y - mask.y) / COURSE);
  const block = Math.floor((x - mask.x + (course % 2) * BLOCK_HALF) / BLOCK);
  return Math.floor(noise(block, course, seed) * TONE_CHOICES) - 1;
}

/** A cut-stone wall over a mask: moon-lit ramp, per-block tone, mortar courses, joints and speckle. */
export function masonry(ctx: Ctx, mask: Mask, stone: Ramp, seed: number): void {
  solid(ctx, mask, stone, seed);
  const top = tone(stone, stone.length - 1);
  const dark = tone(stone, 0);
  hazeBox(ctx, mask.x, mask.y, mask.width, mask.height, top, (x, y) => (blockOffset(x, y, mask, seed) > 0 ? BLOCK_TINT : 0));
  hazeBox(ctx, mask.x, mask.y, mask.width, mask.height, dark, (x, y) => (blockOffset(x, y, mask, seed) < 0 ? BLOCK_TINT : 0));
  mask.each((x, y) => {
    const ry = y - mask.y;
    const course = Math.floor(ry / COURSE);
    const joint = ry % COURSE === 0 || (x - mask.x + (course % 2) * BLOCK_HALF) % BLOCK === 0;
    if (joint) pixel(ctx, x, y, dark);
    else if (ry % COURSE === 1 && noise(x, y, seed + 1) > 0.5) pixel(ctx, x, y, top);
    else if (noise(x, y, seed + 2) > SPECK) pixel(ctx, x, y, tone(stone, stone.length - 2));
  });
}

/** Roof slate over a mask: staggered shingle rows, bright rain streaks when wet, and moss on the eave. */
export function slate(ctx: Ctx, mask: Mask, roof: Ramp, moss: Ramp, seed: number, wet: boolean): void {
  solid(ctx, mask, roof, seed, 0.06);
  const eave = mask.y + mask.height - 1;
  mask.each((x, y) => {
    const ry = y - mask.y;
    const shift = (Math.floor(ry / SLATE_ROW) % 2) * SLATE_SHIFT;
    if (ry % SLATE_ROW === 0 || (x - mask.x + shift) % SLATE_JOINT === 0) pixel(ctx, x, y, tone(roof, 0));
    else if (wet && noise(x, y, seed + 9) > 0.965) pixel(ctx, x, y, tone(roof, roof.length - 1));
    else if (y >= eave - 1 && noise(x, y, seed + 4) > MOSS_FRINGE) pixel(ctx, x, y, tone(moss, noise(x, y, seed + 5) > 0.6 ? 2 : 1));
  });
}

/** Moss creeping up a face from its bottom edge, dithered at the fringe. */
export function mossCreep(ctx: Ctx, mask: Mask, moss: Ramp, seed: number): void {
  const bottom = mask.y + mask.height - 1;
  mask.each((x, y) => {
    const height = MOSS_LIFT + Math.floor(noise(x, 0, seed) * MOSS_MAX);
    const depth = bottom - y;
    if (depth >= height) return;
    if (depth === height - 1) {
      if (bayer(x, y) < 0.6) pixel(ctx, x, y, tone(moss, 0));
      return;
    }
    pixel(ctx, x, y, tone(moss, depth < 2 ? 2 : 1));
  });
}

/** Barnacle clusters on the lowest rows of a face. */
export function barnacles(ctx: Ctx, mask: Mask, stone: Ramp, seed: number, rows: number): void {
  const bottom = mask.y + mask.height - 1;
  mask.each((x, y) => {
    if (bottom - y >= rows) return;
    if (noise(x, y, seed) > 0.9) pixel(ctx, x, y, tone(stone, stone.length - 1));
  });
}
