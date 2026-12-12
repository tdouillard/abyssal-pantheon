// Built motifs: sunken ruins (broken columns, arches, steps, a fallen statue head) and a stepped pyramid with glyph bands.
import { DESIGN, FOG, GROUND } from '../../../../config/backdrop';
import type { Rgb } from '../../../../utils/color';
import { arcPts, band, dot, fill, horizon, lamp, line, mass, range, rimmed, type Light, type Rand } from '../shapes';
import { BLACK_RGB, mixRgb, type ZoneColors } from '../zone';
import type { Env, MotifPainter } from '../types';

const TURN = Math.PI * 2;
const RUIN_HORIZON = 140;
const RUIN_COUNT = 14;
const DRUM = 14;
const GLYPH_STEP = 6;
const TIER_H = 20;
const TIERS = 5;
const TIER_STEP = 22;
const TIER_W = 110;
const PYRAMID_COUNT = 3;
const ROCK_NOTCH = 6;

/** A rectangle with a jagged broken top, from top y down to the bottom of the canvas. */
function brokenBlock(ctx: CanvasRenderingContext2D, x: number, top: number, w: number, color: Rgb, rand: Rand, light: Light): void {
  mass(
    ctx,
    [
      [x, DESIGN.height],
      [x, top + range(rand, 0, ROCK_NOTCH)],
      [x + w * 0.35, top - range(rand, 0, ROCK_NOTCH)],
      [x + w * 0.7, top + range(rand, 0, ROCK_NOTCH)],
      [x + w, top + range(rand, 0, ROCK_NOTCH)],
      [x + w, DESIGN.height],
    ],
    color,
    light,
  );
}

const ruinsFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, RUIN_HORIZON, 6, 80), mixRgb(z.rock, z.fog, FOG.far));
  for (let i = 0; i < RUIN_COUNT; i++) {
    const h = range(rand, 30, 80);
    brokenBlock(ctx, range(rand, 0, DESIGN.width), RUIN_HORIZON + 10 - h, range(rand, 14, 34), mixRgb(z.rock, z.fog, FOG.ridge), rand, env.light);
  }
};

/** A column built from drums: each lit at the top edge and shaded on the right. */
function column(ctx: CanvasRenderingContext2D, env: Env, x: number, base: number, height: number, w: number): void {
  const { z, rand } = env;
  for (let y = base - DRUM; y > base - height; y -= DRUM) {
    const body = mixRgb(z.tower, z.stone, range(rand, 0, 0.3));
    fill(ctx, [[x, y], [x + w, y], [x + w, y + DRUM], [x, y + DRUM]], body);
    fill(ctx, [[x + w - 3, y], [x + w, y], [x + w, y + DRUM], [x + w - 3, y + DRUM]], mixRgb(body, BLACK_RGB, 0.35));
    line(ctx, [[x, y], [x + w - 3, y]], mixRgb(body, z.light, 0.35), 1);
  }
  fill(ctx, [[x - 2, base - height], [x + w + 2, base - height], [x + w + 2, base - height + 4], [x - 2, base - height + 4]], mixRgb(z.tower, z.light, 0.2));
}

/** A stone arch: a thick stroked half ellipse resting on the floor. */
function arch(ctx: CanvasRenderingContext2D, env: Env, cx: number, base: number, rx: number, ry: number): void {
  const pts = arcPts(cx, base, rx, ry, Math.PI, TURN, 12);
  line(ctx, pts, mixRgb(env.z.tower, env.z.light, 0.2), 5);
  line(ctx, pts, mixRgb(env.z.tower, BLACK_RGB, 0.3), 1);
}

/** A fallen statue head: a rimmed oval with a cheek crack. */
function statueHead(ctx: CanvasRenderingContext2D, env: Env, x: number, y: number): void {
  const { z, light } = env;
  rimmed(ctx, arcPts(x, y, 9, 11, 0, TURN, 12), mixRgb(z.stone, z.light, 0.15), mixRgb(z.stone, z.light, 0.6), light);
  line(ctx, [[x - 4, y - 2], [x - 1, y + 3], [x + 2, y + 1]], mixRgb(z.stone, BLACK_RGB, 0.4), 1);
  dot(ctx, x + 3, y - 2, 1, 1, mixRgb(z.stone, BLACK_RGB, 0.3));
}

const ruinsFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  column(ctx, env, 34, GROUND + 6, 110, 16);
  column(ctx, env, 96, GROUND + 6, 62, 12);
  arch(ctx, env, 74, GROUND + 6, 20, 18);
  for (let k = 0; k < 3; k++) {
    fill(ctx, [[98, 300 + k * 10], [128, 300 + k * 10], [128, 310 + k * 10], [98, 310 + k * 10]], mixRgb(z.stone, z.light, 0.05 + k * 0.05));
  }
  statueHead(ctx, env, 40, 318);
  lamp(ctx, env.lamps, 40, 150, rand);
};

const ruinsNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  brokenBlock(ctx, 0, 196, 46, mixRgb(env.z.deep, BLACK_RGB, 0.3), env.rand, env.light);
};

const pyramidFar = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  band(ctx, horizon(rand, RUIN_HORIZON + 20, 8, 90), mixRgb(z.rock, z.fog, FOG.far));
  for (let i = 0; i < PYRAMID_COUNT; i++) {
    const cx = i === 1 ? 600 : range(rand, 30, 110);
    const hw = range(rand, 40, 60);
    const h = range(rand, 60, 110);
    const color = mixRgb(z.tower, z.fog, FOG.ridge);
    fill(ctx, [[cx - hw, GROUND], [cx, GROUND - h], [cx + hw, GROUND]], color);
    for (let k = 1; k < 4; k++) line(ctx, [[cx - hw * (1 - k / 4), GROUND - (h * k) / 4], [cx + hw * (1 - k / 4), GROUND - (h * k) / 4]], mixRgb(color, z.light, 0.2), 1);
  }
};

const pyramidFlank = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const { z, rand } = env;
  for (let k = 0; k < TIERS; k++) {
    const w = TIER_W - k * TIER_STEP;
    const x = 65 - w / 2;
    const y = GROUND + 8 - (k + 1) * TIER_H;
    const body = mixRgb(z.tower, z.rockLit, k * 0.07);
    fill(ctx, [[x, y], [x + w, y], [x + w, y + TIER_H], [x, y + TIER_H]], body);
    line(ctx, [[x, y], [x + w, y]], mixRgb(body, z.light, 0.35), 1);
    glyphs(ctx, z, x + 4, y + 6, w - 8, rand);
  }
  fill(ctx, [[106, GROUND + 8], [110, GROUND - 90], [114, GROUND - 92], [118, GROUND + 8]], mixRgb(z.tower, BLACK_RGB, 0.2));
  lamp(ctx, env.lamps, 65, GROUND - 4 * TIER_H, rand);
};

/** A row of small glyph marks along a tier, alternating two tones. */
function glyphs(ctx: CanvasRenderingContext2D, z: ZoneColors, x: number, y: number, span: number, rand: Rand): void {
  for (let gx = 0; gx < span; gx += GLYPH_STEP) {
    const tone = rand() < 0.5 ? mixRgb(z.tower, BLACK_RGB, 0.35) : mixRgb(z.tower, z.warm, 0.3);
    fill(ctx, [[x + gx, y], [x + gx + 3, y], [x + gx + 3, y + 6], [x + gx, y + 6]], tone);
  }
}

const pyramidNear = (ctx: CanvasRenderingContext2D, env: Env): void => {
  const dark = mixRgb(env.z.deep, BLACK_RGB, 0.25);
  mass(ctx, [[0, 280], [12, 268], [40, 268], [48, 280], [48, DESIGN.height], [0, DESIGN.height]], dark, env.light);
  mass(ctx, [[0, 320], [22, 312], [30, 320], [30, DESIGN.height], [0, DESIGN.height]], mixRgb(dark, BLACK_RGB, 0.3), env.light);
};

export const RUINS: MotifPainter = { far: ruinsFar, flank: ruinsFlank, near: ruinsNear };
export const PYRAMID: MotifPainter = { far: pyramidFar, flank: pyramidFlank, near: pyramidNear };
