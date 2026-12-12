// Reef motifs: coral (branching towers, brain coral, anemones, sea fans) and kelp (stalks with leaves and float bulbs).
import { DESIGN, FOG, GROUND } from '../../../../config/backdrop';
import type { Rgb } from '../../../../utils/color';
import { arcPts, band, curve, dot, fan, fill, horizon, leaf, lamp, line, mass, range, ribbon, stalk, type Pt, type Rand } from '../shapes';
import { BLACK_RGB, mixRgb, type ZoneColors } from '../zone';
import type { Env, MotifPainter } from '../types';

const REEF_HORIZON = 150;
const TWIG_SHRINK = 0.72;
const TWIG_SPREAD = 0.45;
const TWIG_JITTER = 0.3;
const TWIG_MIN = 3;
const TWIG_WIDTH = 1.8;
const TWIG_TIP_WIDTH = 1.1;
const FAN_SPOKES = 7;
const KELP_FAR_COUNT = 60;
const KELP_STALKS = 5;
const KELP_STEPS = 16;
const KELP_SPAN = 24;
const UP = -Math.PI / 2;
const TURN = Math.PI * 2;

/** One branching coral limb: tapered wood that splits in two until its depth runs out. */
function twig(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number, depth: number, rand: Rand, color: Rgb): void {
  if (depth === 0 || len < TWIG_MIN) return;
  const x2 = x + Math.cos(angle) * len;
  const y2 = y + Math.sin(angle) * len;
  stalk(ctx, [[x, y], [x2, y2]], depth * TWIG_WIDTH, depth * TWIG_TIP_WIDTH, color);
  for (const turn of [-TWIG_SPREAD, TWIG_SPREAD]) {
    twig(ctx, x2, y2, angle + turn + (rand() - 0.5) * TWIG_JITTER, len * TWIG_SHRINK, depth - 1, rand, color);
  }
}

const coralFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, REEF_HORIZON, 14, 48), mixRgb(z.rock, z.fog, FOG.far));
  for (let i = 0; i < 16; i++) {
    const color = mixRgb(i % 2 ? z.warm : z.accent, z.fog, FOG.ridge);
    fan(ctx, range(rand, 0, DESIGN.width), REEF_HORIZON + range(rand, -10, 14), range(rand, 7, 15), -Math.PI * 0.9, -Math.PI * 0.1, FAN_SPOKES, rand, color);
  }
};

/** A brain coral: a rounded head with sinuous grooves. */
function brainCoral(ctx: CanvasRenderingContext2D, z: ZoneColors, x: number, y: number, r: number): void {
  fill(ctx, arcPts(x, y, r, r * 0.6, 0, TURN, 8), mixRgb(z.accent, z.rock, 0.2));
  const groove = mixRgb(z.accent, BLACK_RGB, 0.45);
  for (let i = 0; i < 4; i++) {
    const gy = y - r * 0.45 + i * r * 0.3;
    line(ctx, curve([x - r * 0.8, gy], [x - r * 0.3, gy - 3], [x + r * 0.3, gy + 3], [x + r * 0.8, gy], 8), groove, 1);
  }
  dot(ctx, x + r * 0.3, y - r * 0.4, 1, 1, mixRgb(z.accent, z.light, 0.4));
}

/** Anemone: a bulb with a ring of tentacles ending in pale tips. */
function anemone(ctx: CanvasRenderingContext2D, env: Env, x: number, y: number, height: number): void {
  const { z, rand } = env;
  const body = mixRgb(z.accent, z.warm, 0.5);
  for (let i = 0; i < 6; i++) {
    const dx = (i - 2.5) * 2.6;
    const tip: Pt = [x + dx + range(rand, -4, 4), y - height * range(rand, 0.6, 1)];
    stalk(ctx, [[x + dx, y], [(x + dx + tip[0]) / 2, (y + tip[1]) / 2], tip], 2.2, 1, body);
    dot(ctx, tip[0], tip[1], 2, 2, mixRgb(body, z.light, 0.5));
  }
}

const coralFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  twig(ctx, 66, GROUND + 8, UP - 0.12, 34, 5, rand, z.warm);
  twig(ctx, 86, GROUND + 8, UP + 0.2, 26, 4, rand, z.accent);
  brainCoral(ctx, z, 26, 262, 15);
  anemone(ctx, env, 112, GROUND + 8, 26);
  fan(ctx, 100, 150, 26, -Math.PI * 0.85, -Math.PI * 0.15, 10, rand, mixRgb(z.moss, z.accent, 0.3));
  lamp(ctx, env.lamps, 66, GROUND - 60, rand);
};

const coralNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.deep, BLACK_RGB, 0.2);
  twig(ctx, 8, 0, Math.PI / 2 - 0.45, 74, 5, env.rand, dark);
  twig(ctx, 44, 0, Math.PI / 2 + 0.3, 50, 5, env.rand, dark);
  mass(ctx, [[0, DESIGN.height], [0, 300], [20, 330], [50, DESIGN.height]], dark, env.light);
};

const kelpFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  const color = mixRgb(z.moss, z.fog, FOG.ridge);
  for (let i = 0; i < KELP_FAR_COUNT; i++) {
    const x = range(rand, 0, DESIGN.width);
    const top = range(rand, 60, 120);
    const pts: Pt[] = Array.from({ length: 9 }, (_, s): Pt => [x + Math.sin(s * 0.8 + i) * 4, DESIGN.height - ((DESIGN.height - top) * s) / 8]);
    stalk(ctx, pts, 2.6, 1, color);
  }
};

/** One kelp stalk: a bent tapered stem with paired leaves and float bulbs. */
function kelpStalk(ctx: CanvasRenderingContext2D, env: Env, x0: number, top: number): void {
  const { z, rand } = env;
  const phase = rand() * 6;
  const sway = range(rand, -10, 10);
  const pts: Pt[] = Array.from({ length: KELP_STEPS + 1 }, (_, s): Pt => {
    const t = s / KELP_STEPS;
    return [x0 + Math.sin(t * 3 + phase) * sway * t, DESIGN.height - (DESIGN.height - top) * t];
  });
  stalk(ctx, pts, 4.5, 1.5, mixRgb(z.moss, BLACK_RGB, 0.25));
  const leafColour = mixRgb(z.moss, z.light, 0.15);
  pts.forEach((p, s) => {
    if (s % 2 !== 0 || s === 0) return;
    const side = s % 4 === 0 ? 1 : -1;
    leaf(ctx, p[0], p[1], range(rand, 10, 16), UP + side * 0.9, 2.8, leafColour);
    if (s % 4 === 0) dot(ctx, p[0], p[1], 2.2, 2.8, mixRgb(z.moss, z.light, 0.5));
  });
}

const kelpFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  for (let i = 0; i < KELP_STALKS; i++) kelpStalk(ctx, env, 18 + i * KELP_SPAN + range(env.rand, -6, 6), range(env.rand, 40, 80));
  lamp(ctx, env.lamps, 60, 60, env.rand);
};

const kelpNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.moss, BLACK_RGB, 0.55);
  leaf(ctx, 4, DESIGN.height - 20, 132, UP - 0.5, 17, dark);
  leaf(ctx, 10, DESIGN.height - 4, 104, UP + 0.35, 13, dark);
  mass(ctx, ribbon([[2, DESIGN.height], [16, 300], [4, 240]], 5, 2), dark, env.light);
};

export const CORAL: MotifPainter = { far: coralFar, flank: coralFlank, near: coralNear };
export const KELP: MotifPainter = { far: kelpFar, flank: kelpFlank, near: kelpNear };
