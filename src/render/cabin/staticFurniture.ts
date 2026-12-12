// Painted once: the wood stove with its pot, and the sea chest the diver sits on.
import { tone } from './cabinPalette';
import { POT, SEA_CHEST, STOVE } from './cabinLayout';
import { litBox } from './litShapes';
import type { Pixels } from './pixels';

const FIREBOX = { x: STOVE.x + 6, y: STOVE.y + 14, w: 22, h: 12 } as const;

/** Iron wood stove with a glowing firebox, feet and a top plate. */
export function paintStove(px: Pixels): void {
  litBox(px, STOVE.x, STOVE.y, STOVE.w, STOVE.h, 'iron');
  litBox(px, STOVE.x - 2, STOVE.y - 2, STOVE.w + 4, 2, 'ironLight');
  px.fill(FIREBOX.x, FIREBOX.y, FIREBOX.w, FIREBOX.h, tone('flame', 1));
  px.fill(FIREBOX.x + 2, FIREBOX.y + 2, FIREBOX.w - 4, FIREBOX.h - 4, tone('flame', 3));
  px.fill(FIREBOX.x + 4, FIREBOX.y + 6, FIREBOX.w - 8, 2, tone('gold', 5));
  px.fill(FIREBOX.x + 2, STOVE.y + STOVE.h - 4, FIREBOX.w - 4, 1, tone('iron', 0));
  px.fill(STOVE.x + 1, STOVE.y + STOVE.h, 3, 2, tone('iron', 0));
  px.fill(STOVE.x + STOVE.w - 4, STOVE.y + STOVE.h, 3, 2, tone('iron', 0));
}

/** Cast-iron pot sitting on the stove top, with side handles. */
export function paintPot(px: Pixels): void {
  litBox(px, POT.x, POT.y, POT.w, POT.h, 'iron');
  px.fill(POT.x - 1, POT.y, POT.w + 2, 2, tone('ironLight', 3));
  px.line(POT.x - 3, POT.y + 3, POT.x - 1, POT.y + 2, tone('iron', 2));
  px.line(POT.x + POT.w + 2, POT.y + 3, POT.x + POT.w, POT.y + 2, tone('iron', 2));
  px.fill(POT.x + 6, POT.y + 4, 16, 2, tone('woodDark', 3));
}

/** Sea chest: a wood box with brass straps, a lit lid and a lock plate. */
export function paintSeaChest(px: Pixels): void {
  litBox(px, SEA_CHEST.x, SEA_CHEST.y, SEA_CHEST.w, SEA_CHEST.h, 'woodLight');
  px.fill(SEA_CHEST.x, SEA_CHEST.y, SEA_CHEST.w, 3, tone('woodLight', 4));
  for (const bx of [SEA_CHEST.x + 2, SEA_CHEST.x + SEA_CHEST.w - 5]) {
    px.fill(bx, SEA_CHEST.y, 3, SEA_CHEST.h, tone('brass', 3));
  }
  px.fill(SEA_CHEST.x + SEA_CHEST.w / 2 - 2, SEA_CHEST.y + 12, 5, 6, tone('brass', 4));
  px.set(SEA_CHEST.x + SEA_CHEST.w / 2, SEA_CHEST.y + 14, tone('brassDark', 1));
}
