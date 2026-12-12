// Frozen motif: a glacier wall with striations, hanging icicles, faceted crystal shards and pale ice spikes at the edges.
import { DESIGN, FOG, GROUND } from '../../../../config/backdrop';
import { band, fill, horizon, lamp, line, mass, range, rimmed, type Pt } from '../shapes';
import { BLACK_RGB, mixRgb } from '../zone';
import type { Env, MotifPainter } from '../types';

const GLACIER_TOP = 130;
const STRIATION_STEP = 8;
const BERG_COUNT = 5;
const ICICLE_COUNT = 7;
const ICICLE_HALF = 3;
const CRYSTAL_SHOULDER = 0.7;
const FAR_SHARDS = 14;

/** A far glacier wall: a flat-ish cliff top with vertical striations and icebergs on the horizon. */
const iceFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  const wall = mixRgb(z.light, z.fog, FOG.far);
  band(ctx, horizon(rand, GLACIER_TOP, 5, 120), wall);
  for (let x = 0; x < DESIGN.width; x += STRIATION_STEP) {
    const top = GLACIER_TOP + range(rand, 4, 14);
    line(ctx, [[x, top], [x + range(rand, -2, 2), GROUND]], mixRgb(z.water, z.fog, FOG.ridge), 1);
  }
  for (let i = 0; i < FAR_SHARDS; i++) {
    const x = range(rand, 0, DESIGN.width);
    fill(ctx, [[x - 6, GROUND - 40], [x, GROUND - range(rand, 70, 100)], [x + 6, GROUND - 40]], mixRgb(z.light, z.fog, FOG.ridge));
  }
  for (let i = 0; i < BERG_COUNT; i++) {
    const x = range(rand, 0, DESIGN.width);
    const r = range(rand, 8, 14);
    fill(ctx, [[x - r, GROUND - 10], [x - r * 0.2, GROUND - 10 - r], [x + r * 0.4, GROUND - 10 - r * 1.3], [x + r, GROUND - 10]], mixRgb(z.light, z.fog, FOG.ridge));
  }
};

/** A hanging icicle: a thin rimmed spike from the top edge. */
function icicle(ctx: CanvasRenderingContext2D, env: Env, x: number, len: number): void {
  const { z, light } = env;
  rimmed(ctx, [[x - ICICLE_HALF, 0], [x + ICICLE_HALF, 0], [x + 1, len * 0.5], [x, len]], mixRgb(z.light, z.fog, 0.1), z.light, light);
}

/** A hexagonal crystal standing on the floor: the right face catches the light. */
function crystal(ctx: CanvasRenderingContext2D, env: Env, x: number, base: number, h: number, w: number): void {
  const { z, rand } = env;
  const shoulder = base - h * CRYSTAL_SHOULDER;
  fill(ctx, [[x - w / 2, base], [x - w / 2, shoulder], [x, base - h], [x + w / 2, shoulder], [x + w / 2, base]], mixRgb(z.water, z.light, 0.45));
  fill(ctx, [[x, base - h], [x + w / 2, shoulder], [x + w / 2, base], [x, base]], mixRgb(z.light, z.fog, 0.2));
  line(ctx, [[x, base - h], [x, base]], mixRgb(z.light, BLACK_RGB, 0.2), 1);
  lamp(ctx, env.lamps, x, base - h * 0.5, rand);
}

const iceFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { rand } = env;
  for (let i = 0; i < ICICLE_COUNT; i++) icicle(ctx, env, range(rand, 4, 126), range(rand, 24, 64));
  crystal(ctx, env, 26, GROUND + 12, 110, 16);
  crystal(ctx, env, 58, GROUND + 22, 70, 12);
  crystal(ctx, env, 100, GROUND + 14, 90, 14);
  fill(ctx, [[0, GROUND + 40], [0, GROUND + 26], [128, GROUND + 22], [128, GROUND + 36]], mixRgb(env.z.light, env.z.fog, 0.3));
};

const iceNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const shard: Pt[] = [[0, DESIGN.height], [0, 250], [22, 300], [30, DESIGN.height]];
  mass(ctx, shard, mixRgb(env.z.water, BLACK_RGB, 0.25), env.light);
  mass(ctx, [[0, 300], [14, 262], [20, 300]], mixRgb(env.z.light, env.z.water, 0.4), env.light);
};

export const ICE: MotifPainter = { far: iceFar, flank: iceFlank, near: iceNear };
