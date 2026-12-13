// The coral shrine: a branching coral arch around a stone recess with six empty niches for the run's relics, candles and shells at its foot.
import { Mask } from '../kit';
import type { HubPalette } from '../types';
import { coralBush } from './extras';
import { RELIC_NICHES } from './layout';
import { masonry } from './masonry';
import { boneRamp, discPath, rect, rectMask, solid, tone, type Ctx } from './paint';

const SEED = 500;
const OUTER = { x: 370, y: 150, w: 44, h: 64 } as const;
const INNER = { x: 376, y: 150, w: 32, h: 64 } as const;
const ARCH = { cx: 392, cy: 172, r: 20 } as const;
const INNER_R = 16;
const ARCH_FOOT_Y = 172;
const NICHE = { w: 7, h: 8 } as const;
const PLINTH = { x: 366, y: 208, w: 52, h: 6 } as const;
const CANDLE_XS: readonly number[] = [385, 398];
const CANDLE_TOP = 201;
const CANDLE_H = 7;
const SHELLS: readonly { readonly x: number; readonly y: number }[] = [
  { x: 369, y: 211 },
  { x: 413, y: 211 },
];

/** Paints the shrine: coral arch and recess, niches, branching coral, candles, shells and the plinth. */
export function paintShrine(ctx: Ctx, p: HubPalette): void {
  const outer = Mask.draw(OUTER.x, OUTER.y, OUTER.w, OUTER.h, (c) => {
    discPath(c, ARCH.cx, ARCH.cy, ARCH.r);
    c.fillRect(ARCH.cx - ARCH.r, ARCH_FOOT_Y, ARCH.r * 2, PLINTH.y - ARCH_FOOT_Y);
  });
  solid(ctx, outer, p.coral, SEED);
  const inner = Mask.draw(INNER.x, INNER.y, INNER.w, INNER.h, (c) => {
    discPath(c, ARCH.cx, ARCH.cy, INNER_R);
    c.fillRect(ARCH.cx - INNER_R, ARCH_FOOT_Y, INNER_R * 2, PLINTH.y - ARCH_FOOT_Y);
  });
  masonry(ctx, inner, p.stone, SEED + 1);
  for (const niche of RELIC_NICHES) nicheFrame(ctx, p, niche.x, niche.y);
  coralBush(ctx, p, { x: ARCH.cx, y: 158 }, SEED + 2);
  coralBush(ctx, p, { x: ARCH.cx - ARCH.r + 1, y: 184 }, SEED + 3);
  coralBush(ctx, p, { x: ARCH.cx + ARCH.r - 1, y: 184 }, SEED + 4);
  masonry(ctx, rectMask(PLINTH.x, PLINTH.y, PLINTH.w, PLINTH.h), p.stone, SEED + 5);
  for (const x of CANDLE_XS) candle(ctx, p, x);
  for (const shell of SHELLS) scallop(ctx, p, shell.x, shell.y);
}

/** A dark niche with a lit top edge; the relic gem glows over it each frame. */
function nicheFrame(ctx: Ctx, p: HubPalette, cx: number, cy: number): void {
  const x = cx - Math.floor(NICHE.w / 2);
  const y = cy - Math.floor(NICHE.h / 2);
  rect(ctx, x, y, NICHE.w, NICHE.h, tone(p.stone, 0));
  rect(ctx, x + 1, y, NICHE.w - 2, 1, tone(p.stone, 2));
  rect(ctx, x, y + NICHE.h - 1, NICHE.w, 1, tone(p.stone, 2));
}

/** A tallow candle with a wick and a warm flame. */
function candle(ctx: Ctx, p: HubPalette, x: number): void {
  const bone = boneRamp(p);
  rect(ctx, x, CANDLE_TOP, 2, CANDLE_H, tone(bone, 2));
  rect(ctx, x + 1, CANDLE_TOP, 1, CANDLE_H, tone(bone, 1));
  rect(ctx, x, CANDLE_TOP - 2, 1, 2, tone(p.wood, 0));
  rect(ctx, x, CANDLE_TOP - 3, 1, 1, tone(p.lamp, 2));
}

/** A scallop shell: a fan of coral-pink ribs. */
function scallop(ctx: Ctx, p: HubPalette, x: number, y: number): void {
  const fan = Mask.draw(x - 4, y - 4, 9, 6, (c) => {
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, 4, Math.PI, Math.PI * 2);
    c.closePath();
    c.fill();
  });
  solid(ctx, fan, p.coral, x, 0.04);
}
