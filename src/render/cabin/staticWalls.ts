// Painted once: ceiling beam, plank walls with grain, skirting, floor, rug and the curtains tied at the window.
import { hash } from '../pixel/hash';
import type { Rgb } from '../../utils/color';
import { tone } from './cabinPalette';
import { BEAM_H, FEET_Y, WALL_BOTTOM_Y } from './cabinLayout';
import type { Pixels } from './pixels';
import { CABIN_NATIVE, CABIN_WINDOW } from './types';

const PLANK_W = 20;
const GRAIN_ROWS = 3;
const GRAIN_CHANCE = 0.96;
const LAMP_SIDE_X = 220;
const DARK_SIDE_X = 500;
const SKIRTING_H = 4;
const FLOOR_Y = WALL_BOTTOM_Y + SKIRTING_H;
const RUG = { x0: 150, x1: 490, y0: 251, y1: 260 } as const;
const RUG_LATTICE = 6;
const CURTAIN_W = 30;
const CURTAIN_TOP = 20;
const CURTAIN_BOTTOM = CABIN_WINDOW.y + CABIN_WINDOW.height;
const TIE_Y = 118;
const ROD_Y = 13;

/** Wood shade for a wall pixel: nearer the lantern it is lit, toward the right it falls into shadow. */
function wallTone(x: number, plankHash: number, grain: boolean): number {
  let step = 2;
  if (x < LAMP_SIDE_X) step = 3;
  if (x > DARK_SIDE_X) step = 1;
  if (plankHash < 0.2) step -= 1;
  return grain ? Math.max(0, step - 1) : step;
}

/** Ceiling beam across the top with bolt heads and joints. */
export function paintBeam(px: Pixels): void {
  px.paint(0, 0, CABIN_NATIVE.width - 1, BEAM_H - 1, (x, y) => {
    if (y === 0) return tone('beam', 3);
    if (y === BEAM_H - 1) return tone('beam', 0);
    if (x % 160 === 0) return tone('beam', 0);
    if (hash(x, y) > 0.94) return tone('beam', 1);
    return tone('beam', y < BEAM_H / 2 ? 2 : 1);
  });
  for (const bx of [40, 210, 420, 600]) px.fill(bx, 4, 2, 2, tone('brass', 4));
}

/** Vertical plank walls with seams, grain streaks and a lamp-to-shadow light falloff. */
export function paintPlanks(px: Pixels): void {
  px.paint(0, BEAM_H, CABIN_NATIVE.width - 1, WALL_BOTTOM_Y - 1, (x, y) => {
    const board = Math.floor(x / PLANK_W);
    if (x % PLANK_W === 0) return tone('woodDark', 0);
    const plankHash = hash(board, 7);
    const grain = hash(x, Math.floor(y / GRAIN_ROWS)) > GRAIN_CHANCE;
    const step = wallTone(x, plankHash, grain);
    return tone(plankHash > 0.5 ? 'wood' : 'woodLight', step);
  });
}

/** Skirting board, floor planks and the rug strip the crew stands on. */
export function paintFloor(px: Pixels): void {
  px.paint(0, WALL_BOTTOM_Y, CABIN_NATIVE.width - 1, FEET_Y + 4, (x, y) => {
    if (y < FLOOR_Y) return tone('woodDark', y === WALL_BOTTOM_Y ? 3 : 1);
    const inRug = x >= RUG.x0 && x <= RUG.x1 && y >= RUG.y0 && y <= RUG.y1;
    if (inRug) return rugTone(x, y);
    if ((x + (y % 2) * 7) % 26 === 0) return tone('woodDark', 0);
    return tone('floor', y % 4 === 0 ? 1 : 2);
  });
}

function rugTone(x: number, y: number): Rgb {
  const border = y === RUG.y0 || y === RUG.y1 || x === RUG.x0 + 2 || x === RUG.x1 - 2;
  if (border) return tone('brass', 2);
  if ((x + y) % RUG_LATTICE === 0) return tone('rug', 3);
  if ((x - y) % RUG_LATTICE === 0) return tone('rug', 1);
  return tone('rug', 2);
}

/** Curtain panel from x0 to x1: vertical folds, a brass tie-back and a tassel. */
function paintCurtain(px: Pixels, x0: number, x1: number): void {
  px.paint(x0, CURTAIN_TOP, x1, CURTAIN_BOTTOM, (x, y) => {
    const fold = (x - x0) % 6;
    if (y >= TIE_Y && y <= TIE_Y + 3) return tone('brass', fold < 3 ? 3 : 2);
    if (x === x0 || x === x1) return tone('clothDark', 0);
    if (fold === 0) return tone('clothDark', 1);
    return tone('cloth', fold < 3 ? 2 : 3);
  });
  px.fill(x0 - 2, TIE_Y - 1, CURTAIN_W + 4, 1, tone('brassDark', 1));
}

/** Curtains on both sides of the window, tied back, with a brass rod above. */
export function paintCurtains(px: Pixels): void {
  const left = CABIN_WINDOW.x - CURTAIN_W - 2;
  const right = CABIN_WINDOW.x + CABIN_WINDOW.width + 2;
  px.fill(left - 2, ROD_Y, right + CURTAIN_W - left + 4, 2, tone('brass', 3));
  px.fill(left - 2, ROD_Y + 2, right + CURTAIN_W - left + 4, 1, tone('brassDark', 1));
  paintCurtain(px, left, left + CURTAIN_W);
  paintCurtain(px, right, right + CURTAIN_W);
  for (const cx of [left - 2, right + CURTAIN_W + 1]) px.fill(cx, ROD_Y - 1, 3, 4, tone('brass', 4));
}

/** Lamp-lit warm wash over the walls near the window and a darker corner vignette. */
export function paintVignette(px: Pixels): void {
  const cx = CABIN_NATIVE.width / 2;
  const cy = CABIN_NATIVE.height / 2;
  for (let y = 0; y < CABIN_NATIVE.height; y++) {
    for (let x = 0; x < CABIN_NATIVE.width; x++) {
      if (!px.opaque(x, y)) continue;
      const d = Math.hypot((x - cx) / cx, (y - cy) / cy);
      if (d < 0.75) continue;
      const [r, g, b] = px.rgbAt(x, y);
      const k = 1 - Math.min(0.28, (d - 0.75) * 0.5);
      px.set(x, y, [Math.round(r * k), Math.round(g * k), Math.round(b * k)]);
    }
  }
}
