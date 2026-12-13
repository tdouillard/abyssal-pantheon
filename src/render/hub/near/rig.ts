// The brigantine's rig: two masts with three square yards each, furled sails, a loose foresail, a furled gaff sail on the boom, shrouds with ratlines, stays and a jib.
import type { HubPalette } from '../types';
import { anchorSigil } from './sigils';
import { line, pixel, polyMask, rect, sailRamp, solid, tone, type Ctx, type Pt } from './paint';

const SEED = 800;
const RAIL_Y = 188;
const MAST_W = 2;
const BUNDLE_H = 3;
const TIE_STEP = 4;
const RATLINE_FRACTIONS: readonly number[] = [0.3, 0.5, 0.7, 0.86];
const FOLD_W = 5;
const ROPE_SHIFT = 1;

interface Yard {
  readonly x0: number;
  readonly x1: number;
  readonly y: number;
}

interface Mast {
  readonly x: number;
  readonly top: number;
  readonly bottom: number;
  readonly yards: readonly Yard[];
  readonly shrouds: readonly number[];
}

const MAIN: Mast = {
  x: 540,
  top: 56,
  bottom: 196,
  yards: [
    { x0: 530, x1: 550, y: 72 },
    { x0: 526, x1: 554, y: 104 },
    { x0: 520, x1: 560, y: 134 },
  ],
  shrouds: [508, 520, 558, 570],
};

const FORE: Mast = {
  x: 604,
  top: 60,
  bottom: 196,
  yards: [
    { x0: 597, x1: 611, y: 78 },
    { x0: 592, x1: 616, y: 108 },
    { x0: 586, x1: 622, y: 138 },
  ],
  shrouds: [580, 592, 616, 626],
};

const FORESAIL: readonly Pt[] = [
  [587, 140],
  [621, 140],
  [616, 172],
  [592, 172],
];
const FORE_ANCHOR = { x: 604, y: 152 } as const;
const GAFF_TOP: Pt = [MAIN.x, 150];
const GAFF_END: Pt = [522, 163];
const BOOM_FROM: Pt = [502, 171];
const BOOM_TO: Pt = [540, 168];
const GAFF_BUNDLE = { x: 506, y: 165, w: 31 } as const;
const JIB: readonly Pt[] = [
  [607, 66],
  [619, 188],
  [610, 190],
];
const MAIN_STAY_END: Pt = [620, RAIL_Y + 1];
const FORE_STAY_END: Pt = [620, RAIL_Y + 2];

/** Paints the rig: stays and shrouds first, then masts, yards, the gaff, the jib and the foresail on top. */
export function paintRig(ctx: Ctx, p: HubPalette, damaged: boolean): void {
  for (const mast of [MAIN, FORE]) shrouds(ctx, p, mast);
  stays(ctx, p);
  for (const mast of [MAIN, FORE]) {
    rect(ctx, mast.x, mast.top, MAST_W, mast.bottom - mast.top, tone(p.wood, 3));
    rect(ctx, mast.x + 1, mast.top, 1, mast.bottom - mast.top, tone(p.wood, 1));
    for (const yard of mast.yards) square(ctx, p, yard);
  }
  gaff(ctx, p);
  solid(ctx, polyMask(JIB), sailRamp(p), SEED + 2, 0.03);
  foresail(ctx, p);
  if (damaged) patches(ctx, p);
}

/** A square yard with its furled sail: a rolled bundle with a lit top, a dark underside and tie bands. */
function square(ctx: Ctx, p: HubPalette, yard: Yard): void {
  const ramp = sailRamp(p);
  const w = yard.x1 - yard.x0 + 1;
  rect(ctx, yard.x0, yard.y, w, 1, tone(p.wood, 3));
  rect(ctx, yard.x0, yard.y + 1, w, 1, tone(p.wood, 1));
  bundle(ctx, ramp, yard.x0 + 1, yard.y - BUNDLE_H, w - 2);
}

/** A rolled sail of BUNDLE_H rows starting at (x, top): lit top row, dark bottom row, tie bands. */
function bundle(ctx: Ctx, ramp: readonly string[], x: number, top: number, w: number): void {
  rect(ctx, x, top, w, BUNDLE_H, tone(ramp, 1));
  rect(ctx, x, top, w, 1, tone(ramp, 3));
  rect(ctx, x, top + BUNDLE_H - 1, w, 1, tone(ramp, 0));
  for (let tx = x; tx < x + w; tx += TIE_STEP) rect(ctx, tx, top, 1, BUNDLE_H, tone(ramp, 0));
}

/** The loose foresail: a trapezoid with alternating vertical folds and a brass anchor. */
function foresail(ctx: Ctx, p: HubPalette): void {
  const ramp = sailRamp(p);
  const sail = polyMask(FORESAIL);
  solid(ctx, sail, ramp, SEED + 1, 0.03);
  sail.each((x, y) => {
    const fold = Math.floor((x - sail.x) / FOLD_W) % 2;
    pixel(ctx, x, y, tone(ramp, fold === 1 ? 1 : 2));
  });
  anchorSigil(ctx, tone(p.brass, 2), FORE_ANCHOR.x, FORE_ANCHOR.y);
}

/** A gaff sail furled along its boom, with the gaff spar above it. */
function gaff(ctx: Ctx, p: HubPalette): void {
  const [fx, fy] = BOOM_FROM;
  const [tx, ty] = BOOM_TO;
  line(ctx, fx, fy, tx, ty, tone(p.wood, 2));
  line(ctx, fx, fy + 1, tx, ty + 1, tone(p.wood, 3));
  line(ctx, GAFF_TOP[0], GAFF_TOP[1], GAFF_END[0], GAFF_END[1], tone(p.wood, 2));
  bundle(ctx, sailRamp(p), GAFF_BUNDLE.x, GAFF_BUNDLE.y, GAFF_BUNDLE.w);
}

/** Shrouds from each masthead fanning to the rail, with 1 px ratlines between neighbours. */
function shrouds(ctx: Ctx, p: HubPalette, mast: Mast): void {
  const rope = tone(p.wood, 0);
  const sx = mast.x;
  const sy = mast.top + ROPE_SHIFT;
  for (const tx of mast.shrouds) line(ctx, sx, sy, tx, RAIL_Y, rope);
  for (let i = 0; i + 1 < mast.shrouds.length; i++) {
    const a = mast.shrouds[i] ?? sx;
    const b = mast.shrouds[i + 1] ?? sx;
    for (const f of RATLINE_FRACTIONS) {
      const y = sy + (RAIL_Y - sy) * f;
      line(ctx, sx + (a - sx) * f, y, sx + (b - sx) * f, y, rope);
    }
  }
}

/** Stays from each masthead to the bowsprit tip. */
function stays(ctx: Ctx, p: HubPalette): void {
  const rope = tone(p.wood, 0);
  line(ctx, MAIN.x, MAIN.top + ROPE_SHIFT, MAIN_STAY_END[0], MAIN_STAY_END[1], rope);
  line(ctx, FORE.x, FORE.top + ROPE_SHIFT, FORE_STAY_END[0], FORE_STAY_END[1], rope);
}

/** Tattered sails when the hull is low: square patches stitched on in lighter cloth. */
function patches(ctx: Ctx, p: HubPalette): void {
  const ramp = sailRamp(p);
  rect(ctx, 536, 96, 3, 3, tone(ramp, 0));
  pixel(ctx, 537, 97, tone(ramp, 3));
  rect(ctx, 597, 137, 3, 2, tone(ramp, 1));
}
