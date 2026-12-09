// Pixel backdrop: paint the zone soft at native size (cave, focal landmark, light, fog, water), then reduce colours.
import type { WorldDef } from '../../../core/content/world';
import { hashString, makeCanvas, paintRng } from '../../color';
import { CENTER_X, FOCAL, GROUND, LIGHT_AT, type LampPoint } from './focal';
import { quantize } from './quantize';
import { facets, jag, shafts, strands, type Pt, type Rand } from './shapes';
import { BLACK_RGB, css, mixRgb, type ZoneColors, zoneColors } from './zone';

/** Design space every composition is authored in; it is scaled to the native canvas before painting. */
export const DESIGN = { width: 640, height: 360 } as const;
const FAR_COLORS = 40;
const NEAR_COLORS = 16;
const GLINTS = 90;
const REFLECT_SQUASH = 1.15;

export interface Backdrop {
  readonly far: HTMLCanvasElement;
  readonly near: HTMLCanvasElement;
  /** Flickering lights and water glints, in native pixels. */
  readonly lamps: readonly LampPoint[];
  readonly glints: readonly LampPoint[];
  readonly lampColor: number;
  readonly glintColor: number;
}

const toHexNumber = (c: readonly number[]): number => (Math.round(c[0] ?? 0) << 16) | (Math.round(c[1] ?? 0) << 8) | Math.round(c[2] ?? 0);

function gradientSky(ctx: CanvasRenderingContext2D, z: ZoneColors): void {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, css(z.deep));
  sky.addColorStop(1, css(mixRgb(z.deep, z.fog, 0.35)));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, DESIGN.width, DESIGN.height);
  const glow = ctx.createRadialGradient(LIGHT_AT.x, LIGHT_AT.y, 0, LIGHT_AT.x, LIGHT_AT.y, 230);
  glow.addColorStop(0, css(z.light));
  glow.addColorStop(0.35, css(mixRgb(z.light, z.fog, 0.55)));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, DESIGN.width, GROUND + 8);
}

function caveWalls(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  const far = { dark: mixRgb(z.rock, z.rockLit, 0.5), lit: z.light, fog: z.fog, fogT: 0.3, count: 260 };
  facets(ctx, jag([[165, 0], [262, 0], [250, 40], [236, 92], [252, 140], [232, 202], [150, 202]], 8, rand), far, LIGHT_AT, rand);
  facets(ctx, jag([[418, 0], [478, 0], [525, 202], [408, 202], [430, 150], [414, 95], [432, 40]], 8, rand), far, LIGHT_AT, rand);
  ctx.fillStyle = css(z.fog);
  ctx.globalAlpha = 0.12;
  ctx.fillRect(0, 120, DESIGN.width, 85);
  ctx.globalAlpha = 1;
}

function midWalls(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  const mid = { dark: z.rock, lit: z.rockLit, fog: z.fog, fogT: 0.12, count: 420 };
  const wide = { ...LIGHT_AT, radius: 260 };
  facets(ctx, jag([[0, 0], [192, 0], [176, 32], [150, 72], [162, 120], [136, 160], [150, 202], [0, 202]], 14, rand), mid, wide, rand);
  facets(ctx, jag([[468, 0], [640, 0], [640, 202], [500, 202], [484, 150], [506, 100], [480, 50]], 14, rand), mid, wide, rand);
  const haze = ctx.createLinearGradient(0, 165, 0, GROUND + 3);
  haze.addColorStop(0, 'rgba(0,0,0,0)');
  haze.addColorStop(1, css(z.fog));
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = haze;
  ctx.fillRect(0, 165, DESIGN.width, 40);
  ctx.globalAlpha = 1;
}

/** Reflective water for shallow worlds, a silt floor with kelp for deeper ones. */
function floor(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand, scaleY: number, glints: LampPoint[]): void {
  const canvas = ctx.canvas;
  if (z.surface) {
    const copy = makeCanvas(canvas.width, canvas.height);
    copy.ctx.drawImage(canvas, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const ground = Math.round(GROUND * scaleY);
    for (let row = 0; row < canvas.height - ground; row++) {
      const sy = ground - 1 - row * REFLECT_SQUASH;
      if (sy < 0) break;
      ctx.drawImage(copy.canvas, 0, sy, canvas.width, 1, Math.sin(row * 0.55) * (1 + row * 0.03), ground + row, canvas.width, 1);
    }
    ctx.restore();
  }
  const water = ctx.createLinearGradient(0, GROUND, 0, DESIGN.height);
  water.addColorStop(0, css(mixRgb(z.water, z.fog, 0.3)));
  water.addColorStop(1, css(z.water));
  ctx.globalAlpha = z.surface ? 0.6 : 1;
  ctx.fillStyle = water;
  ctx.fillRect(0, GROUND, DESIGN.width, DESIGN.height - GROUND);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(mixRgb(z.fog, z.light, 0.4));
  ctx.fillRect(0, GROUND - 1, DESIGN.width, 1);
  if (!z.surface) strands(ctx, 0, DESIGN.width, DESIGN.height, 30, mixRgb(z.moss, z.water, 0.4), rand);
  const transform = ctx.getTransform();
  for (let i = 0; i < GLINTS; i++) {
    const y = GROUND + 1 + Math.floor(rand() ** 2 * 150);
    const x = CENTER_X + (rand() - 0.5) * (80 + (y - GROUND) * 1.6);
    const len = 3 + rand() * 12;
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.fillRect(x, y, len, 1);
    const p = transform.transformPoint(new DOMPoint(x + rand() * len, y));
    glints.push({ x: p.x, y: p.y, phase: rand() * Math.PI * 2 });
  }
  ctx.globalAlpha = 1;
}

function nearFrame(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  const dark = mixRgb(z.deep, BLACK_RGB, 0.3);
  const style = { dark, lit: z.rock, fog: z.fog, fogT: 0, count: 140 };
  const wide = { ...LIGHT_AT, radius: 330 };
  facets(ctx, jag([[0, 0], [78, 0], [62, 60], [84, 120], [58, 205], [0, 220]], 16, rand), style, wide, rand);
  facets(ctx, jag([[640, 0], [566, 0], [584, 70], [560, 130], [590, 205], [640, 220]], 16, rand), style, wide, rand);
  const top: Pt[] = [
    [0, 0],
    [DESIGN.width, 0],
  ];
  for (let x = DESIGN.width; x >= 0; x -= 12) top.push([x, 10 + rand() * 22 + (x % 60 < 12 ? 24 * rand() : 0)]);
  facets(ctx, top, { ...style, dark: mixRgb(z.deep, BLACK_RGB, 0.4), count: 120 }, { ...LIGHT_AT, radius: 200 }, rand);
}

/** Paints both layers for a world at a native size. */
export function paintBackdrop(world: WorldDef, width: number, height: number): Backdrop {
  const z = zoneColors(world);
  const rand = paintRng(hashString(world.id));
  const sx = width / DESIGN.width;
  const sy = height / DESIGN.height;
  const lamps: LampPoint[] = [];
  const glints: LampPoint[] = [];
  const far = makeCanvas(width, height);
  far.ctx.scale(sx, sy);
  gradientSky(far.ctx, z);
  caveWalls(far.ctx, z, rand);
  FOCAL[world.motif](far.ctx, z, rand, lamps);
  shafts(far.ctx, [[245, 300, 430, 330], [275, 292, 380, 345]], GROUND, z.light);
  midWalls(far.ctx, z, rand);
  floor(far.ctx, z, rand, sy, glints);
  quantize(far.ctx, FAR_COLORS);
  const near = makeCanvas(width, height);
  near.ctx.scale(sx, sy);
  nearFrame(near.ctx, z, rand);
  quantize(near.ctx, NEAR_COLORS);
  return { far: far.canvas, near: near.canvas, lamps, glints, lampColor: toHexNumber(z.warm), glintColor: toHexNumber(z.light) };
}
