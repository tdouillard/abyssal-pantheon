// Quay props: iron lamp posts and lanterns, mooring rings, the crate stack and barrel, and the campfire ring with its logs.
import { Mask } from '../kit';
import { HUB_LINES, type HubPalette } from '../types';
import { CAMPFIRE, LAMP_POSTS } from './layout';
import { discMask, ironRamp, line, plotDisc, rect, rectMask, solid, tone, type Ctx } from './paint';

const GROUND = HUB_LINES.quayTop;
const CRATE_SEED = 77;
const BOARD_STEP = 3;
const CAMP_STONES = 7;
const CAMP_RX = 9;
const CAMP_RY = 2.5;

/** An iron lamp post with a brass cage and a warm glass head centred on (x, headY). */
export function lampPost(ctx: Ctx, p: HubPalette, x: number, headY: number): void {
  const iron = ironRamp(p);
  rect(ctx, x, headY + 3, 1, GROUND - headY - 3, tone(iron, 2));
  rect(ctx, x + 1, headY + 3, 1, GROUND - headY - 3, tone(iron, 0));
  rect(ctx, x - 2, GROUND - 4, 6, 4, tone(iron, 1));
  rect(ctx, x - 2, GROUND - 4, 6, 1, tone(iron, 3));
  rect(ctx, x - 3, headY - 7, 7, 1, tone(p.brass, 2));
  rect(ctx, x - 3, headY - 6, 7, 1, tone(p.brass, 1));
  rect(ctx, x - 2, headY - 5, 5, 7, tone(p.lamp, 1));
  rect(ctx, x - 1, headY - 4, 3, 4, tone(p.lamp, 2));
  rect(ctx, x - 2, headY - 5, 1, 7, tone(iron, 0));
  rect(ctx, x + 2, headY - 5, 1, 7, tone(iron, 0));
  rect(ctx, x - 3, headY + 2, 7, 1, tone(p.brass, 0));
}

/** A hanging brass lantern with a lit core, centred on (cx, cy). */
export function lantern(ctx: Ctx, p: HubPalette, cx: number, cy: number): void {
  rect(ctx, cx - 2, cy - 3, 5, 1, tone(p.brass, 2));
  rect(ctx, cx - 2, cy + 2, 5, 1, tone(p.brass, 0));
  rect(ctx, cx - 2, cy - 2, 1, 4, tone(p.brass, 0));
  rect(ctx, cx + 2, cy - 2, 1, 4, tone(p.brass, 0));
  rect(ctx, cx - 1, cy - 2, 3, 4, tone(p.lamp, 1));
  rect(ctx, cx, cy - 1, 1, 2, tone(p.lamp, 2));
}

/** A mooring ring bolted to the quay face: a 12-pixel iron loop lit from above. */
export function mooringRing(ctx: Ctx, p: HubPalette, x: number, y: number): void {
  const iron = ironRamp(p);
  const loop: readonly (readonly [number, number])[] = [
    [-2, 0], [-2, -1], [-1, -2], [0, -2], [1, -2], [2, -1], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1],
  ];
  for (const [dx, dy] of loop) {
    rect(ctx, x + dx, y + dy, 1, 1, dy < 0 ? tone(iron, 3) : tone(iron, 0));
  }
}

/** A wooden crate: boards in shade and light, dark seams. */
export function crate(ctx: Ctx, p: HubPalette, x: number, y: number, w: number, h: number): void {
  const mask = rectMask(x, y, w, h);
  solid(ctx, mask, p.wood, CRATE_SEED + x);
  mask.each((ax, ay) => {
    if ((ay - y) % BOARD_STEP === 0) rect(ctx, ax, ay, 1, 1, tone(p.wood, 0));
  });
  rect(ctx, x + 1, y + 1, 1, 1, tone(p.brass, 2));
  rect(ctx, x + w - 2, y + h - 2, 1, 1, tone(p.brass, 2));
}

/** A barrel with brass hoops, a light top and a shaded flank. */
export function barrel(ctx: Ctx, p: HubPalette, cx: number, cy: number, rx: number, ry: number): void {
  const x0 = Math.floor(cx - rx) - 1;
  const y0 = Math.floor(cy - ry) - 1;
  const body = Mask.draw(x0, y0, Math.ceil(rx * 2) + 3, Math.ceil(ry * 2) + 3, (c) => {
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  });
  solid(ctx, body, p.wood, CRATE_SEED + 9);
  body.each((x, y) => {
    if (y === Math.round(cy - ry * 0.55) || y === Math.round(cy + ry * 0.55)) rect(ctx, x, y, 1, 1, tone(p.brass, 1));
  });
}

/** Three-to-four stones and crossed logs of the campfire ring, sitting on the quay around the flame base. */
export function campRing(ctx: Ctx, p: HubPalette): void {
  for (let k = 0; k < CAMP_STONES; k++) {
    const angle = (k * Math.PI * 2) / CAMP_STONES;
    const sx = CAMPFIRE.x + Math.cos(angle) * CAMP_RX;
    const sy = CAMPFIRE.y + 2 + Math.sin(angle) * CAMP_RY;
    solid(ctx, discMask(sx, sy, 2), p.stone, CRATE_SEED + k);
  }
  line(ctx, CAMPFIRE.x - 6, CAMPFIRE.y + 1, CAMPFIRE.x + 6, CAMPFIRE.y - 1, tone(p.wood, 1));
  line(ctx, CAMPFIRE.x - 6, CAMPFIRE.y - 1, CAMPFIRE.x + 6, CAMPFIRE.y + 1, tone(p.wood, 2));
  plotDisc(ctx, CAMPFIRE.x, CAMPFIRE.y + 1, 1, tone(p.wood, 0));
}

/** The crate stack and barrel beside the bestiary: the cat sits on the top crate at x 172. */
export function crateStack(ctx: Ctx, p: HubPalette): void {
  crate(ctx, p, 160, 203, 12, 11);
  crate(ctx, p, 164, 196, 13, 7);
  barrel(ctx, p, 180, 206, 4.5, 7.5);
}

/** The quay's iron lamp posts, each with its lit glass head. */
export function lampPosts(ctx: Ctx, p: HubPalette): void {
  for (const spot of LAMP_POSTS) lampPost(ctx, p, spot.x, spot.y);
}

/** Ring positions on the quay face. */
export function quayRings(ctx: Ctx, p: HubPalette, xs: readonly number[], y: number): void {
  for (const x of xs) mooringRing(ctx, p, x, y);
}
