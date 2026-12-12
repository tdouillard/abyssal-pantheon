// Painted once: the carved front of the desk below the top: dentil rail, two rows of drawers with brass pulls, pilasters and a plinth.
import type { Rgb } from '../../utils/color';
import { tone } from './cabinPalette';
import { DESK_FRONT_Y } from './cabinLayout';
import { litBox } from './litShapes';
import { frameRect } from './overlays';
import type { Pixels } from './pixels';
import { CABIN_NATIVE } from './types';

const RAIL_H = 4;
const DENTIL_W = 6;
const DRAWER_W = 148;
const DRAWER_GAP = 8;
const DRAWER_X0 = 12;
const DRAWER_COLS = 4;
const ROW_Y = [DESK_FRONT_Y + 6, DESK_FRONT_Y + 26] as const;
const ROW_H = 20;
const PILASTER_W = 10;
const PLINTH_Y = CABIN_NATIVE.height - 2;
const PULL_W = 12;

/** Whole desk front: rail, pilasters, drawers, plinth. */
export function paintDeskFront(px: Pixels): void {
  px.paint(0, DESK_FRONT_Y, CABIN_NATIVE.width - 1, CABIN_NATIVE.height - 1, (x, y) => {
    if (y < DESK_FRONT_Y + RAIL_H) return dentil(x, y);
    if (y >= PLINTH_Y) return tone('woodDark', y === PLINTH_Y ? 0 : 1);
    return tone('woodDark', (x + y * 3) % 23 === 0 ? 1 : 2);
  });
  paintPilasters(px);
  for (const y of ROW_Y) for (let col = 0; col < DRAWER_COLS; col++) paintDrawer(px, DRAWER_X0 + col * (DRAWER_W + DRAWER_GAP), y);
}

/** Alternating carved blocks along the top rail. */
function dentil(x: number, y: number): Rgb {
  if (y === DESK_FRONT_Y) return tone('woodLight', 3);
  const block = Math.floor(x / DENTIL_W) % 2 === 0;
  if (y === DESK_FRONT_Y + RAIL_H - 1) return tone('woodDark', 0);
  return tone('wood', block ? 2 : 1);
}

function paintPilasters(px: Pixels): void {
  for (const x0 of [0, CABIN_NATIVE.width - PILASTER_W]) {
    litBox(px, x0, DESK_FRONT_Y + RAIL_H, PILASTER_W, PLINTH_Y - DESK_FRONT_Y - RAIL_H, 'woodDark');
    px.fill(x0 + 4, DESK_FRONT_Y + 8, 2, PLINTH_Y - DESK_FRONT_Y - 14, tone('woodDark', 0));
    px.fill(x0 + 5, DESK_FRONT_Y + 8, 1, PLINTH_Y - DESK_FRONT_Y - 14, tone('woodLight', 1));
  }
}

/** A carved drawer: lit panel, inset frame, grain ramps, a brass pull and an optional keyhole. */
function paintDrawer(px: Pixels, x: number, y: number): void {
  litBox(px, x, y, DRAWER_W, ROW_H, 'wood');
  frameRect(px, x + 3, y + 3, DRAWER_W - 6, ROW_H - 6, tone('woodDark', 1));
  px.paint(x + 4, y + 4, x + DRAWER_W - 5, y + ROW_H - 5, (sx, sy) => ((sx + sy) % 9 === 0 ? tone('wood', 1) : null));
  const pullX = x + DRAWER_W / 2 - PULL_W / 2;
  px.fill(pullX, y + 8, PULL_W, 2, tone('brass', 3));
  px.fill(pullX + 1, y + 8, PULL_W - 2, 1, tone('brass', 5));
  px.set(pullX, y + 9, tone('brassDark', 1));
  px.set(pullX + PULL_W - 1, y + 9, tone('brassDark', 1));
  px.fill(x + 4, y + ROW_H - 4, DRAWER_W - 8, 1, tone('woodLight', 2));
}
