// The bestiary hut on stilts: plank walls, a shark-jaw arch over the door, a shelf of glowing specimen jars, a fish-skeleton sign and a chimney.
import { Mask } from '../kit';
import type { HubPalette } from '../types';
import { coralBush, kelpStrand } from './extras';
import { masonry, slate } from './masonry';
import { boneRamp, discPath, line, pixel, polyMask, rect, rectMask, solid, tone, type Ctx } from './paint';

const SEED = 150;
const KELP: readonly { readonly x: number; readonly len: number }[] = [
  { x: 106, len: 6 },
  { x: 124, len: 5 },
  { x: 146, len: 6 },
];
const WALL = { x: 100, y: 170, w: 57, h: 26 } as const;
const DECK = { x: 98, y: 196, w: 60 } as const;
const STILT_XS: readonly number[] = [101, 117, 137, 151];
const STILT_TOP = 199;
const STILT_H = 15;
const SEAM_STEP = 4;
const DOOR = { x: 118, y: 182, w: 9, r: 4.5 } as const;
const JAW = { cx: 122.5, cy: 182, r: 7 } as const;
const SHELF = { x: 129, y: 174, w: 21, h: 11 } as const;
const JAR_Y = 177;
const JAR_SQUID_X = 131;
const JAR_JELLY_X = 137;
const JAR_EEL_X = 143;
const CHIMNEY = { x: 146, y: 151, w: 5, h: 19 } as const;
const SIGN_Y = 181;
const FISH_RIBS: readonly number[] = [101, 104, 107];

/** Paints the bestiary hut: stilts, deck, plank walls, roof, chimney, door, jaw arch, jar shelf and sign. */
export function paintBestiary(ctx: Ctx, p: HubPalette, storm: boolean): void {
  for (const x of STILT_XS) stilt(ctx, p, x);
  deck(ctx, p);
  planks(ctx, p);
  const roof = polyMask([
    [98, 171],
    [128, 148],
    [158, 171],
  ]);
  slate(ctx, roof, p.roof, p.moss, SEED + 1, storm);
  masonry(ctx, rectMask(CHIMNEY.x, CHIMNEY.y, CHIMNEY.w, CHIMNEY.h), p.stone, SEED + 2);
  rect(ctx, CHIMNEY.x - 1, CHIMNEY.y, CHIMNEY.w + 2, 1, tone(p.stone, 4));
  doorway(ctx, p);
  jawArch(ctx, p);
  shelf(ctx, p);
  fishSign(ctx, p);
  coralBush(ctx, p, { x: 110, y: 213 }, SEED + 3);
  coralBush(ctx, p, { x: 150, y: 213 }, SEED + 4);
  for (const k of KELP) kelpStrand(ctx, p, k.x, DECK.y + 3, k.len);
}

/** A wooden stilt with a barnacled foot. */
function stilt(ctx: Ctx, p: HubPalette, x: number): void {
  rect(ctx, x, STILT_TOP, 1, STILT_H, tone(p.wood, 2));
  rect(ctx, x + 1, STILT_TOP, 1, STILT_H, tone(p.wood, 1));
  rect(ctx, x, STILT_TOP + STILT_H - 3, 2, 3, tone(p.stone, 4));
}

/** The timber deck the hut stands on. */
function deck(ctx: Ctx, p: HubPalette): void {
  rect(ctx, DECK.x, DECK.y, DECK.w, 1, tone(p.wood, 3));
  rect(ctx, DECK.x, DECK.y + 1, DECK.w, 1, tone(p.wood, 2));
  rect(ctx, DECK.x, DECK.y + 2, DECK.w, 1, tone(p.wood, 0));
}

/** Vertical planks: a lit wall with dark seams and nail heads at each plank's top and bottom. */
function planks(ctx: Ctx, p: HubPalette): void {
  const walls = rectMask(WALL.x, WALL.y, WALL.w, WALL.h);
  solid(ctx, walls, p.wood, SEED);
  walls.each((x, y) => {
    const col = (x - WALL.x) % SEAM_STEP;
    if (col === 0) pixel(ctx, x, y, tone(p.wood, 0));
    const nailRow = y === WALL.y + 2 || y === WALL.y + WALL.h - 3;
    if (nailRow && col === 2) pixel(ctx, x, y, tone(p.wood, 4));
  });
}

/** The arched plank door with a brass latch. */
function doorway(ctx: Ctx, p: HubPalette): void {
  const mask = Mask.draw(DOOR.x - 1, JAW.cy - DOOR.r - 2, DOOR.w + 2, DOOR.r + 16, (c) => {
    c.fillRect(DOOR.x, DOOR.y, DOOR.w, 14);
    discPath(c, JAW.cx, DOOR.y, DOOR.r);
  });
  solid(ctx, mask, p.wood, SEED + 5);
  mask.each((x, y) => {
    if ((x - DOOR.x) % 3 === 0) pixel(ctx, x, y, tone(p.wood, 0));
  });
  pixel(ctx, DOOR.x + DOOR.w - 2, DOOR.y + 5, tone(p.brass, 2));
}

/** A shark-jaw arch over the door: bone with dark gaps for teeth. */
function jawArch(ctx: Ctx, p: HubPalette): void {
  const mask = Mask.draw(JAW.cx - JAW.r - 2, JAW.cy - JAW.r - 2, JAW.r * 2 + 4, JAW.r + 4, (c) => {
    c.lineWidth = 2;
    c.beginPath();
    c.arc(JAW.cx, JAW.cy, JAW.r, Math.PI, Math.PI * 2);
    c.stroke();
  });
  solid(ctx, mask, boneRamp(p), SEED + 6, 0.05);
  for (let k = 1; k <= 3; k++) {
    const a = Math.PI + (k * Math.PI) / 4;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    line(ctx, JAW.cx + cos * 4.5, JAW.cy + sin * 4.5, JAW.cx + cos * 7.5, JAW.cy + sin * 7.5, tone(p.wood, 0));
  }
}

/** A lit window shelf with three specimen jars: a squid, a jelly and an eel. */
function shelf(ctx: Ctx, p: HubPalette): void {
  rect(ctx, SHELF.x, SHELF.y, SHELF.w, SHELF.h, tone(p.wood, 1));
  rect(ctx, SHELF.x + 1, SHELF.y + 1, SHELF.w - 2, SHELF.h - 2, tone(p.wood, 0));
  rect(ctx, SHELF.x, SHELF.y + SHELF.h + 1, SHELF.w, 1, tone(p.wood, 3));
  for (const x of [JAR_SQUID_X, JAR_JELLY_X, JAR_EEL_X]) {
    rect(ctx, x, JAR_Y, 4, 5, tone(p.glow, 0));
    rect(ctx, x + 1, JAR_Y + 1, 2, 3, tone(p.glow, 1));
    pixel(ctx, x + 1, JAR_Y + 1, tone(p.glow, 2));
  }
  squid(ctx, p);
  jelly(ctx, p);
  eel(ctx, p);
}

/** A small squid silhouette inside its jar. */
function squid(ctx: Ctx, p: HubPalette): void {
  const x = JAR_SQUID_X;
  rect(ctx, x + 1, JAR_Y + 1, 2, 2, tone(p.wood, 0));
  pixel(ctx, x + 1, JAR_Y + 3, tone(p.wood, 0));
  pixel(ctx, x + 2, JAR_Y + 3, tone(p.wood, 0));
}

/** A jellyfish dome with trailing bright specks. */
function jelly(ctx: Ctx, p: HubPalette): void {
  const x = JAR_JELLY_X;
  rect(ctx, x + 1, JAR_Y + 1, 2, 1, tone(p.glow, 2));
  pixel(ctx, x + 1, JAR_Y + 3, tone(p.glow, 2));
  pixel(ctx, x + 2, JAR_Y + 3, tone(p.glow, 2));
}

/** A wavy eel silhouette. */
function eel(ctx: Ctx, p: HubPalette): void {
  const x = JAR_EEL_X;
  pixel(ctx, x + 1, JAR_Y + 2, tone(p.wood, 0));
  pixel(ctx, x + 2, JAR_Y + 1, tone(p.wood, 0));
  pixel(ctx, x + 2, JAR_Y + 3, tone(p.wood, 0));
}

/** A fish skeleton on a hook under the eave, bone-white. */
function fishSign(ctx: Ctx, p: HubPalette): void {
  const bone = boneRamp(p);
  line(ctx, 100, 171, 104, 172, tone(p.wood, 1));
  line(ctx, 104, 173, 104, 177, tone(p.wood, 0));
  line(ctx, 98, SIGN_Y, 110, SIGN_Y, tone(bone, 1));
  solid(ctx, polyMask([[97, SIGN_Y - 1], [97, SIGN_Y + 1], [100, SIGN_Y]]), bone, SEED + 7, 0.02);
  for (const x of FISH_RIBS) {
    line(ctx, x, SIGN_Y, x + 1, SIGN_Y - 3, tone(bone, 2));
    line(ctx, x, SIGN_Y, x + 1, SIGN_Y + 3, tone(bone, 2));
  }
}
