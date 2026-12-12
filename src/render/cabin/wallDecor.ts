// Painted once: wall decor for the cabin: a fishing net with floats and a starfish, a framed portrait, a ship's wheel,
// a hanging coat and hat, and a cutlass rack.
import { tone } from './cabinPalette';
import { COAT, WHEEL } from './cabinLayout';
import { litBox, rimmedDisc, litDisc } from './litShapes';
import type { Pixels } from './pixels';

const NET = { x: 582, y: 18, w: 56, h: 78 } as const;
const MESH = 4;
const PORTRAIT = { x: 44, y: 14, w: 36, h: 30 } as const;
const RACK = { x: 48, y: 110, w: 46 } as const;
const WHEEL_SPOKES = 8;
const WHEEL_HUB_R = 2;

/** Every wall object in this file. */
export function paintWallDecor(px: Pixels): void {
  paintNet(px);
  paintPortrait(px);
  paintWheel(px);
  paintCoatAndHat(px);
  paintCutlassRack(px);
}

/** Fishing net hung from the top right corner: a mesh of parchment lines, cork floats along the top and a coral starfish. */
function paintNet(px: Pixels): void {
  px.paint(NET.x, NET.y, NET.x + NET.w - 1, NET.y + NET.h - 1, (x, y) => {
    const u = x - NET.x;
    const v = y - NET.y;
    if ((u + v) % MESH === 0) return tone('parchmentDark', 2);
    return null;
  });
  px.fill(NET.x, NET.y, NET.w, 1, tone('parchmentDark', 1));
  for (const fx of [NET.x + 5, NET.x + 17, NET.x + 29, NET.x + 41, NET.x + 53]) {
    rimmedDisc(px, fx, NET.y + 6, 3, 'cream', 'brassDark');
  }
  rimmedDisc(px, NET.x + 23, NET.y + 26, 3, 'gold', 'brassDark');
  paintStarfish(px, NET.x + 27, NET.y + 64);
}

/** A coral starfish: a lit centre with five arms. */
function paintStarfish(px: Pixels, x: number, y: number): void {
  px.disc(x, y, 3, () => tone('coral', 3));
  for (const [dx, dy] of [[0, -4], [0, 4], [-4, 0], [4, 0]] as const) px.set(x + dx, y + dy, tone('coral', 2));
  for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const) px.set(x + dx, y + dy, tone('coral', 1));
  px.set(x, y, tone('coral', 5));
}

/** Framed portrait of a sea captain under a teal horizon, in a brass frame. */
function paintPortrait(px: Pixels): void {
  litBox(px, PORTRAIT.x, PORTRAIT.y, PORTRAIT.w, PORTRAIT.h, 'brass');
  px.paint(PORTRAIT.x + 3, PORTRAIT.y + 3, PORTRAIT.x + PORTRAIT.w - 4, PORTRAIT.y + PORTRAIT.h - 4, (x, y) => {
    if (y > PORTRAIT.y + 19) return tone('sea', 1);
    if (y === PORTRAIT.y + 19) return tone('seaLight', 2);
    return tone('seaDeep', 2 + (x % 3 === 0 ? 1 : 0));
  });
  litDisc(px, PORTRAIT.x + 18, PORTRAIT.y + 12, 4, 'skinB');
  px.fill(PORTRAIT.x + 14, PORTRAIT.y + 8, 9, 2, tone('hairGrey', 3));
  litBox(px, PORTRAIT.x + 12, PORTRAIT.y + 17, 13, 8, 'coat', false);
}

/** Ship's wheel with eight spokes, a brass-banded rim and a brass hub. */
function paintWheel(px: Pixels): void {
  const { x, y, r } = WHEEL;
  px.disc(x, y, r, (sx, sy) => {
    const d = Math.hypot(sx - x, sy - y);
    return d > r - 2 ? tone('brass', d > r - 1 ? 3 : 4) : tone('woodDark', 2);
  });
  for (let k = 0; k < WHEEL_SPOKES; k++) {
    const a = (k * Math.PI * 2) / WHEEL_SPOKES;
    px.line(x, y, Math.round(x + (r - 3) * Math.cos(a)), Math.round(y + (r - 3) * Math.sin(a)), tone('woodLight', 3));
    px.set(Math.round(x + (r - 1) * Math.cos(a)), Math.round(y + (r - 1) * Math.sin(a)), tone('brass', 5));
  }
  rimmedDisc(px, x, y, WHEEL_HUB_R + 1, 'brass', 'brassDark');
}

/** Captain's coat and hat hung on a brass peg by the right wall. */
function paintCoatAndHat(px: Pixels): void {
  px.set(COAT.x + 9, COAT.y - 3, tone('brass', 5));
  litBox(px, COAT.x + 5, COAT.y - 7, 10, 4, 'coat');
  px.fill(COAT.x + 5, COAT.y - 4, 10, 1, tone('brass', 3));
  litBox(px, COAT.x, COAT.y, COAT.w, COAT.h, 'coat');
  px.fill(COAT.x + 3, COAT.y, COAT.w - 6, 4, tone('coat', 1));
  for (const by of [COAT.y + 14, COAT.y + 26]) px.set(COAT.x + Math.floor(COAT.w / 2), by, tone('brass', 4));
}

/** Two cutlasses hung by their hilts on a rack bar on the left wall. */
function paintCutlassRack(px: Pixels): void {
  litBox(px, RACK.x, RACK.y, RACK.w, 3, 'woodLight');
  for (const cx of [RACK.x + 10, RACK.x + 32]) {
    px.fill(cx, RACK.y - 6, 2, 5, tone('woodDark', 1));
    px.fill(cx - 2, RACK.y - 2, 6, 1, tone('brass', 3));
    px.line(cx, RACK.y + 3, cx + 1, RACK.y + 16, tone('ironLight', 4));
    px.line(cx + 2, RACK.y + 3, cx + 3, RACK.y + 15, tone('iron', 2));
  }
}
