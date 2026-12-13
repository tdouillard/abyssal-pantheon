// The quay: a paved edge, a block-cut face down to the waterline with moss and barnacles, a stone stair, a wet band and pier posts.
import { bayer } from '../kit';
import { HUB_LINES, HUB_NATIVE, type HubPalette } from '../types';
import { barnacles, masonry, mossCreep } from './masonry';
import { rect, rectMask, tone, type Ctx } from './paint';
import { quayRings } from './props';

const PAVE_ROWS = 2;
const PAVE_JOINT = 14;
const QUAY_SEED = 401;
const WET_ROWS = 2;
const STAIR_X0 = 186;
const STAIR_X1 = 199;
const STAIR_STEPS = 3;
const STAIR_STEP_H = 3;
const POST_DEPTH = 11;
const POST_XS: readonly number[] = [42, 178, 344, 452];
const RING_XS: readonly number[] = [44, 118, 300, 372];
const RING_OFFSET = 3;
const BARNACLE_ROWS = 3;

/** Paints the quay face from the paved edge down to the waterline, with the stair and pier posts. */
export function paintQuay(ctx: Ctx, p: HubPalette): void {
  const top = HUB_LINES.quayTop;
  const faceY = top + PAVE_ROWS;
  const face = rectMask(0, faceY, HUB_NATIVE.width, HUB_LINES.waterline - faceY);
  masonry(ctx, face, p.stone, QUAY_SEED);
  wetBand(ctx, p);
  mossCreep(ctx, face, p.moss, QUAY_SEED + 1);
  barnacles(ctx, face, p.stone, QUAY_SEED + 2, BARNACLE_ROWS);
  paveEdge(ctx, p, top);
  stair(ctx, p, faceY);
  quayRings(ctx, p, RING_XS, faceY + RING_OFFSET);
  for (const x of POST_XS) pierPost(ctx, p, x);
}

/** The two-pixel paved lip along the walking surface. */
function paveEdge(ctx: Ctx, p: HubPalette, top: number): void {
  rect(ctx, 0, top, HUB_NATIVE.width, 1, tone(p.stone, 4));
  rect(ctx, 0, top + 1, HUB_NATIVE.width, 1, tone(p.stone, 3));
  for (let x = 0; x < HUB_NATIVE.width; x += PAVE_JOINT) rect(ctx, x, top + 1, 1, 1, tone(p.stone, 0));
}

/** The dark dithered band in the last rows of the face where the tide licks the stone. */
function wetBand(ctx: Ctx, p: HubPalette): void {
  const first = HUB_LINES.waterline - WET_ROWS;
  for (let y = first; y < HUB_LINES.waterline; y++) {
    for (let x = 0; x < HUB_NATIVE.width; x++) rect(ctx, x, y, 1, 1, bayer(x, y) < 0.5 ? tone(p.stone, 0) : tone(p.stone, 1));
  }
}

/** A stone stair cut into the face, going down toward the water at x 186 to 199. */
function stair(ctx: Ctx, p: HubPalette, faceY: number): void {
  const width = STAIR_X1 - STAIR_X0 + 1;
  for (let s = 0; s < STAIR_STEPS; s++) {
    const y = faceY + s * STAIR_STEP_H;
    rect(ctx, STAIR_X0, y, width, 1, tone(p.stone, 4));
    rect(ctx, STAIR_X0, y + 1, width, STAIR_STEP_H - 1, tone(p.stone, 2));
  }
  rect(ctx, STAIR_X0 - 1, faceY, 1, HUB_LINES.waterline - faceY, tone(p.stone, 0));
  rect(ctx, STAIR_X1 + 1, faceY, 1, HUB_LINES.waterline - faceY, tone(p.stone, 0));
}

/** A timber pier post standing in the water, capped with moss where it leaves the quay. */
function pierPost(ctx: Ctx, p: HubPalette, x: number): void {
  const y = HUB_LINES.waterline;
  rect(ctx, x - 1, y, 1, POST_DEPTH, tone(p.wood, 0));
  rect(ctx, x, y, 2, POST_DEPTH, tone(p.wood, 2));
  rect(ctx, x + 1, y, 1, POST_DEPTH, tone(p.wood, 3));
  rect(ctx, x + 2, y, 1, POST_DEPTH, tone(p.wood, 0));
  rect(ctx, x - 1, y, 4, 1, tone(p.moss, 1));
}
