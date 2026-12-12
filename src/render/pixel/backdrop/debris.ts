// Floor detail on each flank: lit rocks, pebbles, sand ripples, shells, starfish and small weed.
import { DESIGN, GROUND } from '../../../config/backdrop';
import { arcPts, curve, dot, fan, fill, line, range, rimmed, type Pt, type Rand } from './shapes';
import { BLACK_RGB, mixRgb, type ZoneColors } from './zone';
import type { Env } from './types';

const FLOOR_TOP = GROUND + 8;
const EDGE_MARGIN = 4;
const FLANK_RIGHT = 126;
const ROCKS = 6;
const ROCK_MIN = 10;
const ROCK_MAX = 20;
const PEBBLES = 9;
const RIPPLES = 5;
const SHELLS = 3;
const STARS = 2;
const SPRIGS = 4;
const STAR_POINTS = 5;
const STAR_INNER = 0.42;

/** The floor band of the left flank, in local space. */
const floorX = (rand: Rand): number => range(rand, EDGE_MARGIN, FLANK_RIGHT);
const floorY = (rand: Rand): number => range(rand, FLOOR_TOP, DESIGN.height - EDGE_MARGIN);

/** Paints the floor detail of one flank pass (the right side gets it through the mirror). */
export function paintDebris(ctx: CanvasRenderingContext2D, env: Env): void {
  const { z, rand } = env;
  ripples(ctx, z, rand);
  for (let i = 0; i < ROCKS; i++) rock(ctx, env, floorX(rand), floorY(rand), range(rand, ROCK_MIN, ROCK_MAX));
  for (let i = 0; i < PEBBLES; i++) pebble(ctx, z, floorX(rand), floorY(rand), rand);
  for (let i = 0; i < SHELLS; i++) shell(ctx, z, floorX(rand), floorY(rand), rand);
  for (let i = 0; i < STARS; i++) starfish(ctx, z, floorX(rand), floorY(rand), rand);
  for (let i = 0; i < SPRIGS; i++) sprig(ctx, z, floorX(rand), floorY(rand), rand);
}

function ripples(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  const color = mixRgb(z.stone, z.light, 0.2);
  for (let i = 0; i < RIPPLES; i++) {
    const x = floorX(rand);
    const y = floorY(rand);
    const len = range(rand, 14, 30);
    line(ctx, curve([x, y], [x + len * 0.3, y - 1.5], [x + len * 0.6, y + 1.5], [x + len, y], 10), color, 1);
  }
}

/** A dome of rock with its top lit by the focal light and a dark base. */
function rock(ctx: CanvasRenderingContext2D, env: Env, x: number, y: number, r: number): void {
  const { z, rand, light } = env;
  const dome: Pt[] = [...arcPts(x, y, r, r * 0.7, Math.PI, Math.PI * 2, 8), [x + r, y + 1], [x - r, y + 1]];
  rimmed(ctx, dome, mixRgb(z.rock, BLACK_RGB, 0.2), mixRgb(z.rockLit, z.light, 0.2), light);
  fill(ctx, arcPts(x, y, r * 0.5, r * 0.25, Math.PI, Math.PI * 2, 4), mixRgb(z.rockLit, z.light, 0.1));
  if (rand() < 0.5) dot(ctx, x + r * 0.6, y - r * 0.3, 1, 1, mixRgb(z.rockLit, z.light, 0.4));
}

function pebble(ctx: CanvasRenderingContext2D, z: ZoneColors, x: number, y: number, rand: Rand): void {
  const rx = range(rand, 1.5, 3);
  dot(ctx, x, y + 1, rx, 1.2, mixRgb(z.rock, BLACK_RGB, 0.4));
  dot(ctx, x, y, rx, 1.2, mixRgb(z.rockLit, z.fog, 0.2));
}

function shell(ctx: CanvasRenderingContext2D, z: ZoneColors, x: number, y: number, rand: Rand): void {
  fan(ctx, x, y, range(rand, 4, 6), -Math.PI * 0.9, -Math.PI * 0.1, 6, rand, mixRgb(z.warm, z.light, 0.25));
  line(ctx, [[x, y], [x, y - 4]], mixRgb(z.warm, BLACK_RGB, 0.3), 1);
}

function starfish(ctx: CanvasRenderingContext2D, z: ZoneColors, x: number, y: number, rand: Rand): void {
  const rot = rand() * Math.PI;
  const pts: Pt[] = [];
  for (let k = 0; k < STAR_POINTS * 2; k++) {
    const r = k % 2 ? STAR_INNER : 1;
    const a = rot + (k * Math.PI) / STAR_POINTS;
    pts.push([x + Math.cos(a) * 4 * r, y + Math.sin(a) * 4 * r]);
  }
  fill(ctx, pts, mixRgb(z.accent, z.light, 0.2));
}

/** A small weed sprig: a short stem with leaves on both sides. */
function sprig(ctx: CanvasRenderingContext2D, z: ZoneColors, x: number, y: number, rand: Rand): void {
  const h = range(rand, 9, 16);
  const stem: Pt[] = [[x, y], [x + range(rand, -2, 2), y - h / 2], [x, y - h]];
  line(ctx, stem, mixRgb(z.moss, BLACK_RGB, 0.2), 1.5);
  dot(ctx, x, y - h, 1.5, 1.5, mixRgb(z.moss, z.light, 0.3));
}
