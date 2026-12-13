// The captain's hall, the harbour's centrepiece: a stone keep with a gabled slate roof and rose window, crenellated wings, two slim towers and an arched door.
import { Mask } from '../kit';
import type { HubPalette } from '../types';
import { ROSE } from './layout';
import { coralBush } from './extras';
import { masonry, slate } from './masonry';
import { discPath, line, pixel, polyMask, rect, rectMask, shade, solid, tone, type Ctx } from './paint';

const SEED = 300;
const TOP_Y = 112;
const TOWER_LEFT = { x0: 194, x1: 212 } as const;
const TOWER_RIGHT = { x0: 340, x1: 358 } as const;
const TOWER_BODY_H = 102;
const TOWER_APEX_Y = 90;
const PENNANT_Y = 88;
const WING_LEFT = { x0: 212, x1: 240 } as const;
const WING_RIGHT = { x0: 312, x1: 340 } as const;
const WING_TOP = 150;
const MERLON_Y = 146;
const MERLON_W = 3;
const MERLON_STEP = 6;
const KEEP = { x0: 240, x1: 312, top: 119 } as const;
const KEEP_APEX = { x: 276, y: 88 } as const;
const DOOR = { x: 262, y: 172, w: 28, h: 42 } as const;
const DOOR_ARCH_Y = 186;
const DOOR_ARCH_R = 14;
const DOOR_BANDS: readonly number[] = [192, 205];
const STUD_XS: readonly number[] = [265, 272, 279, 286];
const STUD_YS: readonly number[] = [180, 198, 210];
const ROSE_LEAD = 1.5;
const ROSE_HUB = 2.2;
const ROSE_CORE = 4.5;
const SECTORS = 8;
const WING_WINDOWS: readonly (readonly [number, number])[] = [
  [231, 166],
  [231, 190],
  [320, 166],
  [320, 190],
];
const KEEP_WINDOWS: readonly number[] = [250, 300];
const CORAL_BASES: readonly { readonly x: number; readonly y: number }[] = [
  { x: 198, y: 213 },
  { x: 336, y: 213 },
];

/** Paints the whole hall: towers, wings, keep, rose window, door, lit windows and the coral at its foot. */
export function paintHall(ctx: Ctx, p: HubPalette, storm: boolean): void {
  sideTower(ctx, p, TOWER_LEFT.x0, TOWER_LEFT.x1, storm, SEED);
  sideTower(ctx, p, TOWER_RIGHT.x0, TOWER_RIGHT.x1, storm, SEED + 10);
  wing(ctx, p, WING_LEFT.x0, WING_LEFT.x1, SEED + 20);
  wing(ctx, p, WING_RIGHT.x0, WING_RIGHT.x1, SEED + 30);
  keep(ctx, p, storm);
  rose(ctx, p);
  door(ctx, p);
  for (const [x, y] of WING_WINDOWS) litWindow(ctx, p, x, y, 2, 4);
  for (const x of KEEP_WINDOWS) litWindow(ctx, p, x, 152, 2, 10);
  for (const base of CORAL_BASES) coralBush(ctx, p, base, SEED + base.x);
}

/** A slim tower with a pointed slate roof, a pennant and two narrow windows. */
function sideTower(ctx: Ctx, p: HubPalette, x0: number, x1: number, storm: boolean, seed: number): void {
  const mid = Math.round((x0 + x1) / 2);
  const body = rectMask(x0, TOP_Y, x1 - x0 + 1, TOWER_BODY_H);
  masonry(ctx, body, p.stone, seed);
  const roof = polyMask([
    [x0 - 1, TOP_Y + 1],
    [mid, TOWER_APEX_Y],
    [x1 + 1, TOP_Y + 1],
  ]);
  slate(ctx, roof, p.roof, p.moss, seed + 1, storm);
  rect(ctx, mid, PENNANT_Y, 1, 3, tone(p.wood, 1));
  shade(ctx, polyMask([[mid + 1, PENNANT_Y], [mid + 7, PENNANT_Y + 1], [mid + 1, PENNANT_Y + 3]]), p.cloth, seed + 2);
  litWindow(ctx, p, mid - 1, 140, 2, 9);
  rect(ctx, mid - 1, 172, 2, 7, tone(p.lamp, 0));
}

/** A crenellated wing: a stone block with merlons along its top. */
function wing(ctx: Ctx, p: HubPalette, x0: number, x1: number, seed: number): void {
  masonry(ctx, rectMask(x0, WING_TOP, x1 - x0 + 1, 64), p.stone, seed);
  const merlons = Mask.draw(x0, MERLON_Y, x1 - x0 + 1, WING_TOP - MERLON_Y, (c) => {
    for (let x = x0; x <= x1; x += MERLON_STEP) c.fillRect(x, MERLON_Y, MERLON_W, WING_TOP - MERLON_Y);
  });
  masonry(ctx, merlons, p.stone, seed + 1);
}

/** The central keep under a steep gable that tops out at the hall's top edge. */
function keep(ctx: Ctx, p: HubPalette, storm: boolean): void {
  masonry(ctx, rectMask(KEEP.x0, KEEP.top, KEEP.x1 - KEEP.x0 + 1, 214 - KEEP.top), p.stone, SEED + 40);
  const gable = polyMask([
    [KEEP.x0 - 2, KEEP.top + 1],
    [KEEP_APEX.x, KEEP_APEX.y],
    [KEEP.x1 + 2, KEEP.top + 1],
  ]);
  slate(ctx, gable, p.roof, p.moss, SEED + 41, storm);
}

/** The round stained-glass rose with lead spokes and a trident sigil. */
function rose(ctx: Ctx, p: HubPalette): void {
  const { x: cx, y: cy, r } = ROSE;
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      pixel(ctx, x, y, roseColour(p, dx, dy, d, r));
    }
  }
  line(ctx, cx, cy - 6, cx, cy + 7, tone(p.brass, 2));
  line(ctx, cx - 4, cy - 3, cx + 4, cy - 3, tone(p.brass, 2));
  line(ctx, cx - 4, cy - 9, cx - 4, cy - 3, tone(p.brass, 2));
  line(ctx, cx + 4, cy - 9, cx + 4, cy - 3, tone(p.brass, 2));
}

/** The colour of one rose pixel: frame, hub, lead line or alternating glass. */
function roseColour(p: HubPalette, dx: number, dy: number, d: number, r: number): string {
  if (d > r - ROSE_LEAD) return tone(p.stone, dy < 0 ? 3 : 1);
  if (d < ROSE_HUB) return tone(p.brass, 2);
  if (d < ROSE_CORE) return tone(p.lamp, 2);
  const step = (Math.PI * 2) / SECTORS;
  const turned = (Math.atan2(dy, dx) + Math.PI) / step;
  const frac = turned - Math.floor(turned);
  if (frac < 0.12 || frac > 0.88) return tone(p.stone, 0);
  return Math.floor(turned) % 2 === 0 ? tone(p.glow, 1) : tone(p.lamp, 1);
}

/** The arched wooden door with iron studs and brass bands. */
function door(ctx: Ctx, p: HubPalette): void {
  const mask = Mask.draw(DOOR.x, DOOR.y, DOOR.w, DOOR.h, (c) => {
    c.fillRect(DOOR.x, DOOR_ARCH_Y, DOOR.w, DOOR.y + DOOR.h - DOOR_ARCH_Y);
    discPath(c, DOOR.x + DOOR.w / 2 - 0.5, DOOR_ARCH_Y, DOOR_ARCH_R);
  });
  solid(ctx, mask, p.wood, SEED + 50);
  mask.each((x, y) => {
    if ((x - DOOR.x) % 4 === 0) pixel(ctx, x, y, tone(p.wood, 0));
    if (DOOR_BANDS.includes(y)) pixel(ctx, x, y, tone(p.brass, 1));
  });
  for (const x of STUD_XS) for (const y of STUD_YS) if (mask.has(x, y)) pixel(ctx, x, y, tone(p.stone, 4));
}

/** A small lit window: dark frame, warm glass and a bright top row. */
function litWindow(ctx: Ctx, p: HubPalette, x: number, y: number, w: number, h: number): void {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, tone(p.stone, 0));
  rect(ctx, x, y, w, h, tone(p.lamp, 1));
  rect(ctx, x, y, w, 1, tone(p.lamp, 2));
}
