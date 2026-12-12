// Drifting motifs: jellyfish (bells with trailing tendrils and glowing orbs) and giant tentacles with suckers.
import { DESIGN, FOG, GROUND } from '../../../../config/backdrop';
import { arcPts, band, curve, dot, glow, horizon, lamp, mass, range, ribbon, rimmed, stalk, type Pt } from '../shapes';
import { BLACK_RGB, mixRgb } from '../zone';
import type { Env, MotifPainter } from '../types';

const TURN = Math.PI * 2;
const JELLY_HAZE_Y = 170;
const JELLY_FAR_COUNT = 8;
const FLANK_LEFT = 130;
const FLANK_RIGHT = 510;
const TENDRIL_WIDTH = 1.6;
const TENDRIL_TIP = 0.5;
const TENDRIL_SWAY = 6;
const BELL_TOP = 0.7;
const BELL_SKIRT = 0.25;
const ORB_GLOW = 0.55;
const TENTACLE_BASE = 22;
const TENTACLE_TIP = 5;
const SUCKER_STEP = 3;
const COIL_WIDTH = 16;
const COIL_TIP = 4;

/** A bell: a dome with a skirt and several tendrils hanging below it. `wash` fades it toward the fog. */
function bell(ctx: CanvasRenderingContext2D, env: Env, x: number, y: number, r: number, len: number, wash: number): void {
  const { z, rand, light } = env;
  const body = mixRgb(mixRgb(z.accent, z.fog, 0.2), z.fog, wash);
  const rim = mixRgb(mixRgb(z.accent, z.light, 0.5), z.fog, wash);
  const dome: Pt[] = [...arcPts(x, y, r, r * BELL_TOP, Math.PI, TURN, 10), [x + r, y + r * BELL_SKIRT], [x - r, y + r * BELL_SKIRT]];
  rimmed(ctx, dome, body, rim, light);
  for (let t = 0; t < 4; t++) {
    const tx = x + (t - 1.5) * r * 0.5;
    const sway = range(rand, -TENDRIL_SWAY, TENDRIL_SWAY);
    const pts = curve([tx, y + r * BELL_SKIRT], [tx + sway, y + len * 0.33], [tx - sway, y + len * 0.66], [tx, y + len], 12);
    stalk(ctx, pts, TENDRIL_WIDTH, TENDRIL_TIP, mixRgb(body, z.light, 0.15));
  }
}

const jellyFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, JELLY_HAZE_Y, 10, 60), mixRgb(z.water, z.fog, FOG.far));
  for (let i = 0; i < JELLY_FAR_COUNT; i++) {
    const x = rand() < 0.5 ? range(rand, 0, FLANK_LEFT) : range(rand, FLANK_RIGHT, DESIGN.width);
    bell(ctx, env, x, range(rand, 60, 150), range(rand, 8, 14), range(rand, 30, 50), FOG.ridge);
  }
};

const jellyFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, lamps, rand } = env;
  bell(ctx, env, 60, 80, 16, 110, 0);
  bell(ctx, env, 30, 165, 12, 80, 0);
  glow(ctx, 112, 150, 22, z.accent, ORB_GLOW);
  dot(ctx, 112, 150, 2, 2, mixRgb(z.accent, z.light, 0.7));
  lamp(ctx, lamps, 112, 150, rand);
  glow(ctx, 18, 250, 16, z.light, ORB_GLOW * 0.7);
};

const jellyNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.accent, BLACK_RGB, 0.7);
  for (let i = 0; i < 6; i++) {
    const x = range(env.rand, 4, 126);
    const drop = range(env.rand, 60, 110);
    mass(ctx, ribbon([[x, 0], [x + range(env.rand, -TENDRIL_SWAY, TENDRIL_SWAY), drop / 2], [x, drop]], 6, 2), dark, env.light);
  }
};

/** A giant tentacle rising from the bottom edge: tapered, with a row of suckers and a curled tip. */
function tentacle(ctx: CanvasRenderingContext2D, env: Env, x: number, dir: number): void {
  const { z, rand } = env;
  const pts = curve([x, DESIGN.height], [x + dir * 44, 280], [x - dir * 40, 160], [x + dir * range(rand, 10, 28), 40], 24);
  const body = mixRgb(z.tower, z.accent, 0.25);
  stalk(ctx, pts, TENTACLE_BASE, TENTACLE_TIP, body);
  const sucker = mixRgb(z.accent, z.light, 0.4);
  for (let i = 2; i < pts.length - 2; i += SUCKER_STEP) {
    const p = pts[i] as Pt;
    dot(ctx, p[0] + dir * 2, p[1], 1.6, 1.6, sucker);
  }
}

const tentacleFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  tentacle(ctx, env, 30, 1);
  tentacle(ctx, env, 92, -1);
  tentacle(ctx, env, 60, 1);
  lamp(ctx, env.lamps, 60, 120, env.rand);
};

const tentacleFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, GROUND - 40, 12, 64), mixRgb(z.tower, z.fog, FOG.far));
  for (const [x, dir] of [[40, 1], [600, -1]] as const) {
    const pts = curve([x, 260], [x + dir * 60, 160], [x - dir * 40, 110], [x + dir * 30, 60], 20);
    stalk(ctx, pts, COIL_WIDTH, COIL_TIP, mixRgb(z.tower, z.fog, FOG.ridge));
  }
};

const tentacleNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.tower, BLACK_RGB, 0.45);
  for (const [x, dir] of [[6, 1], [56, 1]] as const) {
    mass(ctx, ribbon(curve([x, DESIGN.height], [x + dir * 30, 300], [x - dir * 10, 270], [x + dir * 36, 236], 10), 26, 3), dark, env.light);
  }
};

export const JELLY: MotifPainter = { far: jellyFar, flank: jellyFlank, near: jellyNear };
export const TENTACLE: MotifPainter = { far: tentacleFar, flank: tentacleFlank, near: tentacleNear };
