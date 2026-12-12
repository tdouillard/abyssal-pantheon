// Hover outlines, the arch outline and the "!" alert bubble, drawn on top of the cabin each frame.
import type { Rgb } from '../../utils/color';
import { tone } from './cabinPalette';
import { RIM_SHADOW_W, RIM_W, archInside } from './cabinLayout';
import type { Pixels } from './pixels';

/** A native-pixel rectangle. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const BUBBLE_W = 9;
const BUBBLE_H = 7;
const BUBBLE_BOB = 1;
const BOB_RATE = 6;
const BUBBLE_TAIL = 2;
const ARCH_SCAN = { x0: 118, y0: 8, x1: 524, y1: 248 } as const;

/** The hover colour: a warm lamp-gold 1 px line. */
export function hoverColour(): Rgb {
  return tone('lamp', 4);
}

/** 1 px line of pixels just outside a silhouette: only pixels next to the actor's painted pixels. */
export function outlineSilhouette(px: Pixels, box: Rect, c: Rgb): void {
  const edge: Array<[number, number]> = [];
  for (let y = box.y - 1; y <= box.y + box.height; y++) {
    for (let x = box.x - 1; x <= box.x + box.width; x++) {
      if (px.covered(x, y)) continue;
      const touches = px.covered(x - 1, y) || px.covered(x + 1, y) || px.covered(x, y - 1) || px.covered(x, y + 1);
      if (touches) edge.push([x, y]);
    }
  }
  for (const [x, y] of edge) px.set(x, y, c);
}

/** 1 px rectangle just outside a box. */
export function outlineRect(px: Pixels, box: Rect, c: Rgb): void {
  const x0 = box.x - 1;
  const y0 = box.y - 1;
  const x1 = box.x + box.width;
  const y1 = box.y + box.height;
  px.fill(x0, y0, x1 - x0 + 1, 1, c);
  px.fill(x0, y1, x1 - x0 + 1, 1, c);
  px.fill(x0, y0, 1, y1 - y0 + 1, c);
  px.fill(x1, y0, 1, y1 - y0 + 1, c);
}

/** 1 px line just outside the brass rim of the window arch. */
export function outlineArch(px: Pixels, c: Rgb): void {
  const outer = RIM_W + RIM_SHADOW_W;
  px.paint(ARCH_SCAN.x0, ARCH_SCAN.y0, ARCH_SCAN.x1, ARCH_SCAN.y1, (x, y) => {
    if (archInside(x, y, outer)) return null;
    return archInside(x, y, outer + 1) ? c : null;
  });
}

/** White speech bubble with a red "!" that bobs above a crew member's head at (x, y). */
export function alertBubble(px: Pixels, x: number, y: number, t: number): void {
  const bob = Math.round(Math.sin(t * BOB_RATE) * BUBBLE_BOB);
  const bx = x - Math.floor(BUBBLE_W / 2);
  const by = y - BUBBLE_H - BUBBLE_TAIL - 2 + bob;
  px.fill(bx, by, BUBBLE_W, BUBBLE_H, tone('alert', 2));
  frameRect(px, bx, by, BUBBLE_W, BUBBLE_H, tone('ink', 1));
  px.fill(x - BUBBLE_TAIL / 2, by + BUBBLE_H, BUBBLE_TAIL, 1, tone('alert', 2));
  px.set(x, by + BUBBLE_H + 1, tone('ink', 1));
  px.fill(x, by + 1, 1, 3, tone('alertRed', 2));
  px.set(x, by + 5, tone('alertRed', 2));
}

/** One-pixel border of a rectangle, drawn inside its bounds. */
export function frameRect(px: Pixels, x: number, y: number, w: number, h: number, c: Rgb): void {
  px.fill(x, y, w, 1, c);
  px.fill(x, y + h - 1, w, 1, c);
  px.fill(x, y, 1, h, c);
  px.fill(x + w - 1, y, 1, h, c);
}
