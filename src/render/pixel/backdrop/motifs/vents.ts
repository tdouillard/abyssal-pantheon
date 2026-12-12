// Vent motifs: black smoker chimneys with pale smoke (spires) and squat ember-lit chimneys over lava cracks (vents).
import { DESIGN, FOG, GROUND } from '../../../../config/backdrop';
import { arcPts, band, curve, dot, fill, glow, horizon, jag, lamp, line, mass, range, rimmed, type Pt } from '../shapes';
import { BLACK_RGB, mixRgb } from '../zone';
import type { Env, MotifPainter } from '../types';

const TURN = Math.PI * 2;
const SPIRE_HORIZON = 150;
const SPIRE_COUNT = 10;
const SMOKE_PUFFS = 5;
const RAGGED = 3;
const BAND_GAP = 14;
const EMBER_GLOW = 0.8;
const CRACK_STEPS = 8;

/** A tapered chimney from base to top with a ragged mouth. */
function chimney(x: number, base: number, top: number, w0: number, w1: number): Pt[] {
  return [
    [x - w0 / 2, base],
    [x - w1 / 2, top],
    [x - w1 / 4, top - RAGGED],
    [x + w1 / 4, top - 1],
    [x + w1 / 2, top],
    [x + w0 / 2, base],
  ];
}

const spiresFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, SPIRE_HORIZON, 8, 100), mixRgb(z.rock, z.fog, FOG.far));
  for (let i = 0; i < SPIRE_COUNT; i++) {
    const x = range(rand, 0, DESIGN.width);
    const top = GROUND - range(rand, 60, 120);
    fill(ctx, chimney(x, GROUND, top, range(rand, 6, 12), 2), mixRgb(z.tower, z.fog, FOG.ridge));
    glow(ctx, x, top - 8, 14, z.fog, 0.25);
  }
};

/** A black smoker: a tapered chimney with mineral bands, a glowing mouth and a rising plume. */
function smoker(ctx: CanvasRenderingContext2D, env: Env, x: number, top: number, w0: number, w1: number): void {
  const { z, rand, light, lamps } = env;
  const body = mixRgb(z.tower, BLACK_RGB, 0.5);
  rimmed(ctx, chimney(x, GROUND + 6, top, w0, w1), body, mixRgb(z.rockLit, z.light, 0.2), light);
  for (let y = top + BAND_GAP; y < GROUND; y += BAND_GAP) line(ctx, [[x - w0 / 3, y], [x + w0 / 3, y - 2]], mixRgb(body, z.rockLit, 0.3), 1);
  glow(ctx, x, top, 14, z.warm, EMBER_GLOW);
  dot(ctx, x, top - 1, 2, 1, mixRgb(z.warm, z.light, 0.4));
  lamp(ctx, lamps, x, top, rand);
  for (let k = 0; k < SMOKE_PUFFS; k++) {
    dot(ctx, x + Math.sin(k * 1.3) * 3, top - 8 - k * 9, 4 + k * 1.5, 3 + k, mixRgb(z.fog, z.light, 0.25 + k * 0.05));
  }
}

const spiresFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  smoker(ctx, env, 40, GROUND - 100, 26, 14);
  smoker(ctx, env, 98, GROUND - 70, 20, 11);
};

const spiresNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.deep, BLACK_RGB, 0.3);
  mass(ctx, [[0, DESIGN.height], [0, 270], [14, 240], [24, 262], [36, 250], [44, DESIGN.height]], dark, env.light);
};

const ventsFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, 170, 8, 80), mixRgb(z.rock, z.fog, FOG.far));
  for (let i = 0; i < 9; i++) {
    const x = range(rand, 0, DESIGN.width);
    fill(ctx, arcPts(x, GROUND, range(rand, 24, 40), range(rand, 12, 22), Math.PI, TURN, 10), mixRgb(z.rock, z.fog, FOG.ridge));
    glow(ctx, x, GROUND - 16, 10, z.warm, 0.5);
  }
};

/** A squat chimney with an ember crown and a crack of lava running out from its base. */
function emberVent(ctx: CanvasRenderingContext2D, env: Env, x: number, top: number, w: number): void {
  const { z, rand, light, lamps } = env;
  const body = mixRgb(z.rock, BLACK_RGB, 0.2);
  rimmed(ctx, chimney(x, GROUND + 6, top, w, w * 0.7), body, mixRgb(z.rock, z.warm, 0.4), light);
  glow(ctx, x, top, 16, z.warm, EMBER_GLOW);
  dot(ctx, x, top, 3, 2, mixRgb(z.warm, z.light, 0.4));
  lamp(ctx, lamps, x, top - 2, rand);
  const crack: Pt[] = [];
  for (let s = 0; s <= CRACK_STEPS; s++) crack.push([x + s * 6 * (rand() < 0.5 ? 1 : -1), GROUND + 10 + s * 2]);
  line(ctx, crack, mixRgb(z.warm, BLACK_RGB, 0.2), 1.5);
}

const ventsFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  emberVent(ctx, env, 30, GROUND - 40, 22);
  emberVent(ctx, env, 66, GROUND - 58, 26);
  emberVent(ctx, env, 104, GROUND - 30, 18);
  line(ctx, curve([0, 330], [40, 300], [80, 350], [128, 320], 16), mixRgb(env.z.warm, BLACK_RGB, 0.1), 1);
};

const ventsNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.rock, BLACK_RGB, 0.45);
  mass(ctx, jag(arcPts(0, DESIGN.height, 74, 66, Math.PI, TURN, 12), 3, env.rand), dark, env.light);
  mass(ctx, jag(arcPts(DESIGN.width, DESIGN.height, 66, 58, Math.PI, TURN, 12), 3, env.rand), dark, env.light);
};

export const SPIRES: MotifPainter = { far: spiresFar, flank: spiresFlank, near: spiresNear };
export const VENTS: MotifPainter = { far: ventsFar, flank: ventsFlank, near: ventsNear };
