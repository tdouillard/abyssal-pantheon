// The moored brigantine "Abyssal Wake": a dark hull with brass trim and gunports, sparse dark growth at the waterline, a lit stern castle, a siren figurehead with arms swept back, and a rail that breaks when the hull is low.
import { noise, type Mask } from '../kit';
import type { HubPalette } from '../types';
import { BOW_LANTERN, STERN_LANTERN, STERN_WINDOWS } from './layout';
import { lantern } from './props';
import { paintDeck } from './deck';
import { boneRamp, discMask, line, polyMask, rect, solid, tone, type Ctx, type Pt } from './paint';
import { paintRig } from './rig';

const SEED = 700;
const HULL: readonly Pt[] = [
  [466, 196],
  [604, 192],
  [630, 188],
  [636, 190],
  [630, 204],
  [614, 222],
  [590, 227],
  [500, 227],
  [474, 220],
  [466, 208],
];
const KEEL: readonly Pt[] = [
  [500, 226],
  [604, 226],
  [600, 236],
  [504, 236],
];
const RUDDER: readonly Pt[] = [
  [467, 210],
  [470, 210],
  [469, 232],
  [466, 232],
];
const CASTLE: readonly Pt[] = [
  [466, 196],
  [466, 176],
  [501, 174],
  [501, 196],
];
const GANGPLANK: readonly Pt[] = [
  [472, 214],
  [477, 214],
  [503, 197],
  [499, 196],
];
const BOWSPRIT: readonly Pt[] = [
  [616, 193],
  [636, 186],
  [636, 188],
  [616, 195],
];
const TRIM_Y = 200;
const GUNPORT_Y = 202;
const GUNPORT_W = 5;
const GUNPORT_H = 4;
const GUNPORT_XS: readonly number[] = [486, 500, 514, 528, 548, 562, 576, 590, 606, 620];
const WATERLINE_GROWTH_Y = 223;
const RAIL_Y = 188;
const RAIL_X0 = 504;
const RAIL_W = 127;
const RAIL_POST = 6;
const RAIL_BREAK = { x0: 527, x1: 541 } as const;
const CASTLE_WINDOW_Y = 183;
const HEAD_R = 3;
type Seg = readonly [number, number, number, number];
const ARMS: readonly Seg[] = [
  [626, 180, 621, 184],
  [626, 184, 622, 190],
];
const HAIR: readonly Seg[] = [
  [629, 167, 622, 173],
  [630, 168, 622, 178],
  [632, 169, 624, 182],
];
const DAMAGE_LIMIT = 0.5;
const GROWTH_DENSITY = 0.93;

/** Paints the ship: keel and rudder, hull, trim, gunports, waterline growth, castle, figurehead, deck and rig. */
export function paintShip(ctx: Ctx, p: HubPalette, hull: number): void {
  const damaged = hull < DAMAGE_LIMIT;
  solid(ctx, polyMask(KEEL), p.wood, SEED, 0.05);
  solid(ctx, polyMask(RUDDER), p.wood, SEED + 1, 0.05);
  const body = polyMask(HULL);
  solid(ctx, body, p.wood, SEED + 2);
  planks(ctx, p, body);
  rect(ctx, 468, TRIM_Y, 162, 1, tone(p.brass, 1));
  for (const x of GUNPORT_XS) gunport(ctx, p, x);
  growth(ctx, p, body);
  castle(ctx, p);
  gangplank(ctx, p);
  rail(ctx, p, damaged);
  paintDeck(ctx, p);
  figurehead(ctx, p);
  paintRig(ctx, p, damaged);
  lantern(ctx, p, STERN_LANTERN.x, STERN_LANTERN.y);
  lantern(ctx, p, BOW_LANTERN.x, BOW_LANTERN.y);
}

/** Dark horizontal planks: a seam every four rows along the hull. */
function planks(ctx: Ctx, p: HubPalette, body: Mask): void {
  body.each((x, y) => {
    if ((y - 196) % 4 === 0 && y !== TRIM_Y) rect(ctx, x, y, 1, 1, tone(p.wood, 0));
  });
}

/** A dark gunport with a lit upper lip, where the guns would sit. */
function gunport(ctx: Ctx, p: HubPalette, x: number): void {
  rect(ctx, x, GUNPORT_Y, GUNPORT_W, GUNPORT_H, tone(p.wood, 0));
  rect(ctx, x, GUNPORT_Y, GUNPORT_W, 1, tone(p.lamp, 0));
  rect(ctx, x + 1, GUNPORT_Y + GUNPORT_H - 1, GUNPORT_W - 2, 1, tone(p.wood, 1));
}

/** Sparse dark growth only in the last rows above the waterline: a few coral and barnacle specks. */
function growth(ctx: Ctx, p: HubPalette, body: Mask): void {
  body.each((x, y) => {
    if (y < WATERLINE_GROWTH_Y) return;
    const n = noise(x, y, SEED + 4);
    if (n > GROWTH_DENSITY) rect(ctx, x, y, 1, 1, tone(p.coral, 0));
    else if (n < 1 - GROWTH_DENSITY) rect(ctx, x, y, 1, 1, tone(p.stone, 0));
  });
}

/** The raised stern castle with three lit cabin windows. */
function castle(ctx: Ctx, p: HubPalette): void {
  solid(ctx, polyMask(CASTLE), p.wood, SEED + 5);
  rect(ctx, 466, 174, 36, 2, tone(p.wood, 3));
  for (const spot of STERN_WINDOWS) {
    rect(ctx, spot.x - 1, CASTLE_WINDOW_Y - 1, 4, 6, tone(p.wood, 0));
    rect(ctx, spot.x, CASTLE_WINDOW_Y, 2, 4, tone(p.lamp, 1));
    rect(ctx, spot.x, CASTLE_WINDOW_Y, 2, 1, tone(p.lamp, 2));
  }
}

/** The gangplank from the quay up to the rail. */
function gangplank(ctx: Ctx, p: HubPalette): void {
  solid(ctx, polyMask(GANGPLANK), p.wood, SEED + 6, 0.05);
}

/** The bulwark rail with posts; a section is snapped away when the hull is low. */
function rail(ctx: Ctx, p: HubPalette, damaged: boolean): void {
  rect(ctx, RAIL_X0, RAIL_Y, RAIL_W, 1, tone(p.wood, 3));
  rect(ctx, RAIL_X0, RAIL_Y + 1, RAIL_W, 1, tone(p.wood, 1));
  for (let x = RAIL_X0; x < RAIL_X0 + RAIL_W; x += RAIL_POST) {
    if (damaged && x >= RAIL_BREAK.x0 && x <= RAIL_BREAK.x1) continue;
    rect(ctx, x, RAIL_Y + 2, 1, 6, tone(p.wood, 2));
  }
  if (damaged) line(ctx, RAIL_BREAK.x0 - 1, RAIL_Y, RAIL_BREAK.x0 + 3, RAIL_Y + 8, tone(p.wood, 0));
}

/** The carved siren at the bow: a pale bust with coral hair streaming back and arms swept back along the hull. */
function figurehead(ctx: Ctx, p: HubPalette): void {
  const bone = boneRamp(p);
  solid(ctx, polyMask(BOWSPRIT), p.wood, SEED + 7, 0.05);
  solid(ctx, polyMask([[625, 178], [636, 178], [636, 192], [624, 192]]), bone, SEED + 8, 0.02);
  solid(ctx, polyMask([[628, 174], [634, 174], [634, 178], [628, 178]]), bone, SEED + 9, 0.02);
  solid(ctx, discMask(631, 170, HEAD_R), bone, SEED + 10, 0.02);
  for (const [sx, sy, ex, ey] of ARMS) {
    line(ctx, sx, sy, ex, ey, tone(bone, 1));
    line(ctx, sx, sy + 1, ex, ey + 1, tone(bone, 2));
  }
  for (const [sx, sy, ex, ey] of HAIR) {
    line(ctx, sx, sy, ex, ey, tone(p.coral, 1));
    line(ctx, sx + 1, sy, ex + 1, ey, tone(p.coral, 2));
  }
}
