// Shared coordinates of the far layers (moon, statue eyes, beacon lanterns) so painters and per-frame glints agree.
import { HUB_PIECES } from '../types';

/** A native pixel position. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A rectangle in native pixels, as stored in HUB_PIECES. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Point at (u, v) inside a box, with (0, 0) at its top-left. */
export function pointIn(box: Box, u: number, v: number): Point {
  return { x: box.x + u, y: box.y + v };
}

/** The moon disc centre and radius, and how far its halo reaches. */
export const MOON = {
  x: HUB_PIECES.moon.x + HUB_PIECES.moon.width / 2,
  y: HUB_PIECES.moon.y + HUB_PIECES.moon.height / 2,
  radius: 20,
  halo: 60,
} as const;

/** Glowing eye pixels of the colossi; the shapes in each statue file leave these spots open. */
export const EYES = {
  kingLeft: pointIn(HUB_PIECES.statueKing, 61, 38),
  kingRight: pointIn(HUB_PIECES.statueKing, 71, 38),
  sirenLeft: pointIn(HUB_PIECES.statueSiren, 67, 46),
  sirenRight: pointIn(HUB_PIECES.statueSiren, 77, 46),
  serpent: pointIn(HUB_PIECES.serpent, 141, 31),
} as const;

/** Centre of the lantern room of a beacon tower (the tower is 8 px wide). */
export function lanternOf(beacon: Box): Point {
  return pointIn(beacon, 4, 3);
}
