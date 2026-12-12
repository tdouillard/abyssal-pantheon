// Wreck motifs: whale bones (ribs, a skull, vertebrae) and a sunken ship (broken hull, torn sail, chains).
import { DESIGN, FOG, GROUND } from '../../../../config/backdrop';
import { arcPts, band, dot, fill, horizon, lamp, line, mass, range, ribbon, rimmed, stalk, type Pt, type Rand } from '../shapes';
import { BLACK_RGB, mixRgb, type ZoneColors } from '../zone';
import type { Env, MotifPainter } from '../types';

const TURN = Math.PI * 2;
const BONE_HORIZON = 200;
const RIB_FAR = 6;
const RIB_BASE = GROUND + 10;
const RIB_STEPS = 14;
const CHAIN_LINKS = 8;
const CHAIN_GAP = 13;
const PLANKS = 4;

/** A rib: an arch from the floor, stroked thick at its base and thin at its tip. */
function rib(ctx: CanvasRenderingContext2D, env: Env, cx: number, base: number, rx: number, ry: number): void {
  const pts: Pt[] = arcPts(cx, base, rx, ry, Math.PI, TURN, RIB_STEPS);
  stalk(ctx, pts, 6, 2, mixRgb(env.z.light, env.z.fog, 0.25));
}

const bonesFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, BONE_HORIZON - 40, 10, 80), mixRgb(z.rock, z.fog, FOG.far));
  for (let i = 0; i < RIB_FAR; i++) {
    const cx = i % 2 ? range(rand, 0, 120) : range(rand, 520, 640);
    const arc = arcPts(cx, BONE_HORIZON, range(rand, 30, 50), range(rand, 60, 100), Math.PI, TURN, 16);
    line(ctx, arc, mixRgb(z.light, z.fog, FOG.ridge), 3);
  }
};

/** A whale skull: a rimmed oval with an eye socket and a jaw line. */
function skull(ctx: CanvasRenderingContext2D, env: Env, x: number, y: number): void {
  const { z, light } = env;
  rimmed(ctx, arcPts(x, y, 30, 20, 0, TURN, 18), mixRgb(z.light, z.fog, 0.3), z.light, light);
  dot(ctx, x - 10, y - 4, 5, 4, mixRgb(z.light, BLACK_RGB, 0.6));
  line(ctx, [[x - 26, y + 8], [x, y + 14], [x + 22, y + 6]], mixRgb(z.light, z.fog, 0.1), 3);
}

/** A row of vertebrae shrinking to the right. */
function vertebrae(ctx: CanvasRenderingContext2D, z: ZoneColors, x: number, y: number, rand: Rand): void {
  for (let i = 0; i < 5; i++) dot(ctx, x + i * 13, y, 5 - i * 0.6, 4 - i * 0.4, mixRgb(z.light, z.fog, 0.2 + rand() * 0.1));
}

const bonesFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  rib(ctx, env, 40, RIB_BASE, 24, 110);
  rib(ctx, env, 84, RIB_BASE, 22, 84);
  rib(ctx, env, 112, RIB_BASE, 18, 60);
  skull(ctx, env, 52, 300);
  vertebrae(ctx, z, 4, 348, rand);
  lamp(ctx, env.lamps, 60, 260, rand);
};

const bonesNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.light, BLACK_RGB, 0.55);
  mass(ctx, ribbon(arcPts(40, DESIGN.height, 40, 130, Math.PI, TURN, 14), 16, 4), dark, env.light);
  mass(ctx, ribbon(arcPts(DESIGN.width - 40, DESIGN.height, 36, 100, Math.PI, TURN, 14), 14, 4), dark, env.light);
};

const shipFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, BONE_HORIZON - 20, 6, 100), mixRgb(z.rock, z.fog, FOG.far));
  for (const x of [28, 590]) {
    const hull = mixRgb(z.tower, z.fog, FOG.ridge);
    fill(ctx, [[x - 22, GROUND - 16], [x + 22, GROUND - 16], [x + 16, GROUND - 6], [x - 16, GROUND - 6]], hull);
    line(ctx, [[x, GROUND - 16], [x, GROUND - 60]], hull, 2);
    fill(ctx, [[x + 2, GROUND - 54], [x + 16, GROUND - 40], [x + 2, GROUND - 40]], mixRgb(z.light, z.fog, FOG.ridge));
  }
};

/** A sunken hull: rounded planks with a dark stern and a lit rim. */
function hull(ctx: CanvasRenderingContext2D, env: Env): void {
  const { z, light } = env;
  const pts: Pt[] = [[8, 300], [60, 290], [112, 300], [124, 326], [84, 350], [18, 352]];
  rimmed(ctx, pts, mixRgb(z.tower, BLACK_RGB, 0.25), mixRgb(z.tower, z.light, 0.35), light);
  for (let k = 1; k <= PLANKS; k++) {
    const y = 300 + k * 10;
    line(ctx, [[14, y], [118, y + 2]], mixRgb(z.tower, BLACK_RGB, 0.5), 1);
  }
}

/** A broken mast with a torn sail and rigging running down to the hull. */
function mastAndSail(ctx: CanvasRenderingContext2D, env: Env): void {
  const { z } = env;
  const dark = mixRgb(z.tower, BLACK_RGB, 0.4);
  stalk(ctx, [[70, 300], [66, 200], [62, 120]], 6, 3, dark);
  fill(ctx, [[62, 124], [100, 132], [94, 160], [86, 150], [80, 176], [72, 160], [62, 180]], mixRgb(z.fog, z.light, 0.4));
  line(ctx, [[62, 120], [22, 296]], dark, 1);
  line(ctx, [[62, 120], [112, 298]], dark, 1);
}

const shipFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  hull(ctx, env);
  mastAndSail(ctx, env);
  for (let k = 0; k < CHAIN_LINKS; k++) dot(ctx, 20, 6 + k * CHAIN_GAP, 2.5, 4, mixRgb(env.z.tower, env.z.light, 0.3 + (k % 2) * 0.2));
};

const shipNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.tower, BLACK_RGB, 0.6);
  mass(ctx, [[0, DESIGN.height], [0, 280], [36, 270], [44, DESIGN.height]], dark, env.light);
  line(ctx, [[0, 300], [38, 304]], mixRgb(dark, env.z.light, 0.2), 1);
  for (let k = 0; k < 3; k++) dot(ctx, 120 + k * 8, 4 + k * 8, 3, 3, mixRgb(env.z.tower, BLACK_RGB, 0.5));
};

export const BONES: MotifPainter = { far: bonesFar, flank: bonesFlank, near: bonesNear };
export const SHIP: MotifPainter = { far: shipFar, flank: shipFlank, near: shipNear };
