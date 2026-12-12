// Fixed positions of every cabin object in native pixels, plus the arched window geometry.
import { CABIN_NATIVE, CABIN_WINDOW } from './types';

/** Feet line of the crew (they stand on the floor behind the desk). */
export const FEET_Y = 258;
/** Top edge of the desk; the desk surface runs from here to DESK_FRONT_Y, the carved front below. */
export const DESK_Y = 262;
export const DESK_FRONT_Y = 312;
/** Beam at the top of the cabin and the base of the wall boards. */
export const BEAM_H = 12;
export const WALL_BOTTOM_Y = 246;
/** Ellipse ry of the arch's rounded top (rx is half the window width). */
export const ARCH_TOP_RY = 110;
/** Brass rim thickness and the dark shadow ring outside it. */
export const RIM_W = 4;
export const RIM_SHADOW_W = 2;

/** The lantern hangs from the beam above the window's left shoulder, where the arch leaves room. */
export const LANTERN_PIVOT = { x: 190, y: BEAM_H } as const;
export const LANTERN_CHAIN = 12;
export const CANDLE = { x: 240, baseY: 300 } as const;
export const PORTHOLE = { x: 18, y: 212, r: 14, glassR: 10 } as const;
export const BAROMETER = { x: 566, y: 58, r: 13 } as const;
export const CLOCK = { x: 606, y: 150, r: 10 } as const;
export const WHEEL = { x: 566, y: 124, r: 12 } as const;
export const COAT = { x: 572, y: 150, w: 19, h: 48 } as const;
export const BOTTLE = { x: 606, baseY: 310, r: 9, bodyRy: 11, neckTop: 276 } as const;
export const COMPASS = { x: 402, y: 292, r: 8 } as const;
export const MUSIC_BOX = { x: 478, y: 298, w: 24, h: 12 } as const;
export const LOG = { x: 258, y: 266, w: 90, h: 46 } as const;
export const CHART = { x: 8, y: 146, w: 38, h: 50 } as const;
export const RELIC_SHELF = { x: 6, y: 52, w: 90 } as const;
export const STOVE = { x: 556, y: 224, w: 34, h: 38 } as const;
export const POT = { x: 559, y: 212, w: 28, h: 12 } as const;
export const SEA_CHEST = { x: 600, y: 232, w: 38, h: 30 } as const;
export const CAT_BASE_Y = 282;
export const CAT_RANGE = { min: 124, max: 512 } as const;
export const FIRST_MATE_X = 108;
export const NAVIGATOR_X = 62;
export const COOK_X = 540;
export const DIVER_X = 616;

/** True when (x, y) lies inside the window arch, grown outward (grow > 0) or shrunk inward (grow < 0). */
export function archInside(x: number, y: number, grow: number): boolean {
  const px = x + 0.5;
  const py = y + 0.5;
  const left = CABIN_WINDOW.x - grow;
  const right = CABIN_WINDOW.x + CABIN_WINDOW.width + grow;
  const top = CABIN_WINDOW.y - grow;
  const bottom = CABIN_WINDOW.y + CABIN_WINDOW.height + grow;
  if (px < left || px > right || py < top || py > bottom) return false;
  const rx = CABIN_WINDOW.width / 2 + grow;
  const ry = ARCH_TOP_RY + grow;
  const cx = CABIN_WINDOW.x + CABIN_WINDOW.width / 2;
  const cy = CABIN_WINDOW.y + ARCH_TOP_RY;
  if (py >= cy) return true;
  return ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1;
}

/** Mask of the window opening: 1 for pixels that must stay transparent. */
export function buildWindowHoles(): Uint8Array {
  const holes = new Uint8Array(CABIN_NATIVE.width * CABIN_NATIVE.height);
  for (let y = 0; y < CABIN_NATIVE.height; y++) {
    for (let x = 0; x < CABIN_NATIVE.width; x++) {
      if (archInside(x, y, 0)) holes[y * CABIN_NATIVE.width + x] = 1;
    }
  }
  return holes;
}
