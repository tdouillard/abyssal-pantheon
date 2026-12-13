// Small pixel emblems for the ship: a brass anchor drawn in 1 px strokes so it reads on sails and banners.
import { line, plotDisc, type Ctx } from './paint';

const RING_Y = -5;
const SHANK_TOP = -3;
const SHANK_BOTTOM = 6;
const STOCK_Y = -2;
const STOCK_HALF = 2;
const FLUKE_Y = 4;
const FLUKE_HALF = 3;

/** A brass anchor centred on (cx, cy): ring, shank, stock and curved flukes. */
export function anchorSigil(ctx: Ctx, colour: string, cx: number, cy: number): void {
  plotDisc(ctx, cx, cy + RING_Y, 1, colour);
  line(ctx, cx, cy + SHANK_TOP, cx, cy + SHANK_BOTTOM, colour);
  line(ctx, cx - STOCK_HALF, cy + STOCK_Y, cx + STOCK_HALF, cy + STOCK_Y, colour);
  line(ctx, cx - FLUKE_HALF, cy + FLUKE_Y, cx, cy + SHANK_BOTTOM, colour);
  line(ctx, cx + FLUKE_HALF, cy + FLUKE_Y, cx, cy + SHANK_BOTTOM, colour);
}
