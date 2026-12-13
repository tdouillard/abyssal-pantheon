// Shared painting of the colossi: piece masks in local coordinates, ramp shading, detail dots and distance haze.
import { Mask, dot, hazeBox, noise, outlineMask, shadeMask } from '../kit';
import { pointIn, type Box } from './geometry';

export type { Box };

const HAZE_FAR = 0.55;
const GRAIN = 0.1;
const LIGHT = { dx: -1, dy: -1 } as const;
const SHADE_DEPTH = 6;
const LIT_DEPTH = 3;

/** A mask of a piece drawn in its local coordinates (0, 0 at the box's top-left). */
export function pieceMask(box: Box, paint: (c: CanvasRenderingContext2D) => void): Mask {
  return Mask.draw(box.x, box.y, box.width, box.height, (c) => {
    c.translate(box.x, box.y);
    paint(c);
  });
}

/** Shades a piece with a colossus ramp, adds its dark outline, then hazes it toward the distance colour. */
export function shadeColossus(
  ctx: CanvasRenderingContext2D,
  box: Box,
  mask: Mask,
  ramp: readonly string[],
  haze: string,
  seed: number,
  details?: () => void,
): void {
  shadeMask(ctx, mask, { ramp, light: LIGHT, litDepth: LIT_DEPTH, shadeDepth: SHADE_DEPTH, grain: GRAIN, seed });
  outlineMask(ctx, mask, ramp[0] ?? haze);
  details?.();
  hazeBox(ctx, box.x, box.y, box.width, box.height, haze, (_x, y) => HAZE_FAR * ((y - box.y) / box.height));
}

/** Draws a line of single pixels between two points (inclusive). */
export function lineDots(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    dot(ctx, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, colour);
  }
}

/** Single pixel at local (u, v) of a box. */
export function dotIn(ctx: CanvasRenderingContext2D, box: Box, u: number, v: number, colour: string): void {
  const p = pointIn(box, u, v);
  dot(ctx, p.x, p.y, colour);
}

/** Line of pixels between two local points of a box. */
export function lineIn(ctx: CanvasRenderingContext2D, box: Box, u0: number, v0: number, u1: number, v1: number, colour: string): void {
  const a = pointIn(box, u0, v0);
  const b = pointIn(box, u1, v1);
  lineDots(ctx, a.x, a.y, b.x, b.y, colour);
}

/** Scatters single pixels of a colour over a mask where the hash noise passes (barnacles, pearls). */
export function speckle(ctx: CanvasRenderingContext2D, mask: Mask, colour: string, chance: number, seed: number, keep: (x: number, y: number) => boolean = () => true): void {
  mask.each((x, y) => {
    if (keep(x, y) && noise(x, y, seed) > 1 - chance) dot(ctx, x, y, colour);
  });
}

/** Strokes a sampled arc of single pixels around a local centre. */
export function arcIn(ctx: CanvasRenderingContext2D, box: Box, cu: number, cv: number, r: number, a0: number, a1: number, colour: string): void {
  const steps = Math.ceil(r * Math.abs(a1 - a0) * 2);
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    dotIn(ctx, box, cu + Math.cos(a) * r, cv + Math.sin(a) * r, colour);
  }
}
