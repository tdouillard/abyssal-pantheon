// Paints the tileable cloud strip: each puff shaded on its own with a drop shadow, plus mist and wisps.
import { Mask, bayer, noise, shadeMask } from '../kit';
import { CLOUD_STRIP, hubCanvas, type HubMood } from '../types';
import { MOON } from './geometry';
import { CLOUD_LAYOUT_SEED, STRIP_WIDTH, ceilingPuffs, clusterPuffs, seededRandom, wispLayout, type Puff } from './cloudLayout';

const STRIP_HEIGHT = CLOUD_STRIP.height;
const SHADOW_DROP = 3;
const MOON_REACH = 110;
const MIST_TOP = 150;
const MIST_CENTRE = 168;
const MIST_HALF = 18;
const MIST_DENSITY = 0.5;
const MIST_CELL = 16;
const MIST_SEED = 9;
const LIGHT = { dx: -1, dy: -1 } as const;
const SHADE_LIT = 3;
const SHADE_DARK = 5;
const GRAIN = 0.12;

/** Disc mask in strip pixels, clipped to the strip. */
function discMask(cx: number, cy: number, r: number): Mask {
  const x0 = Math.max(0, Math.floor(cx - r - 1));
  const x1 = Math.min(STRIP_WIDTH - 1, Math.ceil(cx + r + 1));
  const y0 = Math.max(0, Math.floor(cy - r - 1));
  const y1 = Math.min(STRIP_HEIGHT - 1, Math.ceil(cy + r + 1));
  const w = Math.max(0, x1 - x0 + 1);
  const h = Math.max(0, y1 - y0 + 1);
  const bits = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x0 + x + 0.5 - cx;
      const dy = y0 + y + 0.5 - cy;
      if (dx * dx + dy * dy <= r * r) bits[y * w + x] = 1;
    }
  }
  return new Mask(x0, y0, w, h, bits);
}

/** Dark crescent under a puff, so the lobe above a lower one casts its shade on it. */
function dropShadow(ctx: CanvasRenderingContext2D, own: Mask, cx: number, cy: number, r: number, colour: string): void {
  ctx.fillStyle = colour;
  discMask(cx, cy + SHADOW_DROP, r).each((x, y) => {
    if (!own.has(x, y)) ctx.fillRect(x, y, 1, 1);
  });
}

/** One puff: its drop shadow, then its own shading. Puffs near the moon get the hot rim colour on their lit edge. */
function paintPuff(ctx: CanvasRenderingContext2D, puff: Puff, ramp: readonly [string, string, string, string, string]): void {
  for (const shift of [-STRIP_WIDTH, 0, STRIP_WIDTH]) {
    const cx = puff.x + shift;
    if (cx + puff.r < 0 || cx - puff.r > STRIP_WIDTH) continue;
    const own = discMask(cx, puff.y, puff.r);
    dropShadow(ctx, own, cx, puff.y, puff.r, ramp[0]);
    const near = Math.abs(cx - MOON.x) < MOON_REACH;
    const shadeRamp = near ? [ramp[1], ramp[2], ramp[3], ramp[4]] : [ramp[1], ramp[2], ramp[3], ramp[3]];
    shadeMask(ctx, own, { ramp: shadeRamp, light: LIGHT, litDepth: SHADE_LIT, shadeDepth: SHADE_DARK, grain: GRAIN, seed: CLOUD_LAYOUT_SEED });
  }
}

/** Puffs drawn lowest first, so the upper puffs overlap the lower ones' tops. */
function paintBanks(ctx: CanvasRenderingContext2D, ramp: readonly [string, string, string, string, string]): void {
  const rand = seededRandom(CLOUD_LAYOUT_SEED);
  const puffs = [...ceilingPuffs(rand), ...clusterPuffs(rand)].sort((a, b) => b.y - a.y);
  for (const puff of puffs) paintPuff(ctx, puff, ramp);
}

/** Sparse dithered mist band low over the sea. */
function paintMist(ctx: CanvasRenderingContext2D, colour: string): void {
  ctx.fillStyle = colour;
  for (let y = MIST_TOP; y < MIST_CENTRE + MIST_HALF; y++) {
    const band = 1 - Math.abs(y - MIST_CENTRE) / MIST_HALF;
    if (band <= 0) continue;
    for (let x = 0; x < STRIP_WIDTH; x++) {
      const cell = noise(Math.floor(x / MIST_CELL), y, MIST_SEED);
      if (bayer(x, y) < band * (0.3 + 0.7 * cell) * MIST_DENSITY) ctx.fillRect(x, y, 1, 1);
    }
  }
}

function paintWisps(ctx: CanvasRenderingContext2D, ramp: readonly [string, string, string, string, string]): void {
  const rand = seededRandom(CLOUD_LAYOUT_SEED + 1);
  for (const wisp of wispLayout(rand)) {
    const y = Math.round(wisp.y);
    ctx.fillStyle = ramp[2];
    ctx.fillRect(Math.round(wisp.x), y, Math.round(wisp.length), 1);
    ctx.fillStyle = ramp[1];
    ctx.fillRect(Math.round(wisp.x) + 2, y + 1, Math.round(wisp.length / 2), 1);
  }
}

/** Transparent, horizontally tileable cloud strip (CLOUD_STRIP size). The composer scrolls it. */
export function paintClouds(mood: HubMood): HTMLCanvasElement {
  const { canvas, ctx } = hubCanvas(STRIP_WIDTH, STRIP_HEIGHT);
  const ramp = mood.palette.cloud;
  paintBanks(ctx, ramp);
  paintMist(ctx, ramp[2]);
  paintWisps(ctx, ramp);
  return canvas;
}
