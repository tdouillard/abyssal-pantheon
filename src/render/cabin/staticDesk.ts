// Painted once: the desk top with grain, the captain's log centrepiece, inkwell, compass and music box bodies, and the ship in a bottle.
import { tone } from './cabinPalette';
import { BOTTLE, COMPASS, DESK_FRONT_Y, DESK_Y, LOG, MUSIC_BOX } from './cabinLayout';
import { litBox, litEllipse, rimmedDisc } from './litShapes';
import { frameRect } from './overlays';
import type { Pixels } from './pixels';
import { CABIN_NATIVE } from './types';

const GRAIN_STEP = 6;
const BOTTLE_CY = BOTTLE.baseY - BOTTLE.bodyRy;
const BRASS_CORNER = 4;
const RUNE = { x: LOG.x + LOG.w / 2, y: LOG.y + LOG.h / 2 } as const;

/** Desk top: a lit front edge, grain streaks and a darker back edge. */
export function paintDeskTop(px: Pixels): void {
  px.paint(0, DESK_Y, CABIN_NATIVE.width - 1, DESK_FRONT_Y - 1, (x, y) => {
    if (y === DESK_Y) return tone('woodLight', 4);
    if (y === DESK_Y + 1) return tone('woodLight', 3);
    if ((y - DESK_Y) % GRAIN_STEP === 0 && (x + y) % 17 < 9) return tone('wood', 1);
    return tone('wood', y > DESK_FRONT_Y - 5 ? 1 : 2);
  });
}

/** The captain's log: red leather 90x46 with brass corners, a debossed frame, an embossed rune and a teal ribbon. */
export function paintLog(px: Pixels): void {
  litBox(px, LOG.x, LOG.y, LOG.w, LOG.h, 'leather');
  px.fill(LOG.x, LOG.y, 5, LOG.h, tone('leatherDark', 2));
  px.fill(LOG.x + 1, LOG.y + 2, 1, LOG.h - 4, tone('brass', 3));
  px.fill(LOG.x + 3, LOG.y + 2, 1, LOG.h - 4, tone('brassDark', 2));
  px.fill(LOG.x + LOG.w - 4, LOG.y + 2, 2, LOG.h - 3, tone('parchment', 3));
  px.fill(LOG.x + 6, LOG.y + LOG.h - 4, LOG.w - 10, 2, tone('parchment', 2));
  frameRect(px, LOG.x + 8, LOG.y + 6, LOG.w - 18, LOG.h - 12, tone('brassDark', 2));
  paintRune(px);
  for (const [cx, cy] of [
    [LOG.x + 6, LOG.y + 1],
    [LOG.x + LOG.w - 11, LOG.y + 1],
    [LOG.x + 6, LOG.y + LOG.h - 5],
    [LOG.x + LOG.w - 11, LOG.y + LOG.h - 5],
  ] as const) {
    px.fill(cx, cy, BRASS_CORNER, BRASS_CORNER, tone('brass', 4));
    px.set(cx + 1, cy + 1, tone('brass', 5));
  }
  px.fill(LOG.x + 40, LOG.y + LOG.h, 3, 7, tone('cloth', 2));
  px.set(LOG.x + 40, LOG.y + LOG.h + 7, tone('cloth', 0));
  px.set(LOG.x + 42, LOG.y + LOG.h + 7, tone('cloth', 0));
}

/** Embossed title rune: a brass ring with a four-point star inside. */
function paintRune(px: Pixels): void {
  rimmedDisc(px, RUNE.x, RUNE.y, 7, 'brass', 'brassDark');
  px.disc(RUNE.x, RUNE.y, 5, () => tone('leather', 1));
  for (const [dx, dy] of [[0, -4], [0, 4], [-4, 0], [4, 0]] as const) px.set(RUNE.x + dx, RUNE.y + dy, tone('brass', 5));
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) px.set(RUNE.x + dx, RUNE.y + dy, tone('brass', 4));
  px.set(RUNE.x, RUNE.y, tone('brass', 5));
}

/** Inkwell with a dark glass body and a brass lid, and a quill lying beside it. */
export function paintInkwell(px: Pixels): void {
  litEllipse(px, 226, 300, 4, 3, 'seaDeep');
  px.fill(225, 296, 3, 2, tone('brass', 3));
  px.line(228, 296, 210, 272, tone('candle', 4));
  px.line(229, 296, 212, 274, tone('parchmentDark', 2));
}

/** Compass body on the desk: brass bezel and a parchment dial with ticks (the needle is drawn per frame). */
export function paintCompassBody(px: Pixels): void {
  const { x, y, r } = COMPASS;
  rimmedDisc(px, x, y, r, 'brass', 'brassDark');
  px.disc(x, y, r - 2, () => tone('parchment', 2));
  px.set(x, y - r + 3, tone('alertRed', 2));
  px.set(x, y + r - 3, tone('ink', 1));
  px.set(x - r + 3, y, tone('ink', 1));
  px.set(x + r - 3, y, tone('ink', 1));
}

/** Music box body: wood case with a brass plate and a teal inlay. The lid is drawn per frame. */
export function paintMusicBoxBody(px: Pixels): void {
  const { x, y, w, h } = MUSIC_BOX;
  litBox(px, x, y, w, h, 'woodLight');
  px.fill(x + 3, y + 3, w - 6, 1, tone('cloth', 3));
  px.fill(x + w / 2 - 2, y + h - 5, 4, 3, tone('brass', 4));
  px.fill(x + 1, y + h - 2, 2, 2, tone('brassDark', 1));
  px.fill(x + w - 3, y + h - 2, 2, 2, tone('brassDark', 1));
}

/** Ship in a bottle standing on the desk: glass, cork, sea and a small ship. */
export function paintBottle(px: Pixels): void {
  litEllipse(px, BOTTLE.x, BOTTLE_CY, BOTTLE.r, BOTTLE.bodyRy, 'glass');
  const neckH = BOTTLE_CY - BOTTLE.bodyRy - BOTTLE.neckTop + 1;
  px.fill(BOTTLE.x - 2, BOTTLE.neckTop, 5, neckH, tone('glass', 2));
  px.fill(BOTTLE.x - 3, BOTTLE.neckTop - 2, 7, 3, tone('woodLight', 2));
  px.paint(BOTTLE.x - BOTTLE.r, BOTTLE_CY + 2, BOTTLE.x + BOTTLE.r, BOTTLE.baseY - 2, (x, y) => {
    const inside = ((x - BOTTLE.x) / BOTTLE.r) ** 2 + ((y - BOTTLE_CY) / BOTTLE.bodyRy) ** 2 <= 1;
    return inside && y >= BOTTLE_CY + 3 ? tone('sea', 2) : null;
  });
  px.fill(BOTTLE.x - 6, BOTTLE_CY + 6, 13, 2, tone('woodDark', 2));
  px.line(BOTTLE.x, BOTTLE_CY + 4, BOTTLE.x, BOTTLE_CY - 5, tone('woodDark', 1));
  px.line(BOTTLE.x + 1, BOTTLE_CY - 5, BOTTLE.x + 5, BOTTLE_CY + 2, tone('cream', 3));
  px.fill(BOTTLE.x - 3, BOTTLE_CY - 2, 2, 5, tone('cream', 3));
}

/** Whether (x, y) lies on the bottle glass, used by the glint effect. */
export function bottleCovers(x: number, y: number): boolean {
  const inBody = ((x - BOTTLE.x) / BOTTLE.r) ** 2 + ((y - BOTTLE_CY) / BOTTLE.bodyRy) ** 2 <= 1;
  const inNeck = Math.abs(x - BOTTLE.x) <= 2 && y >= BOTTLE.neckTop && y <= BOTTLE_CY;
  return inBody || inNeck;
}
