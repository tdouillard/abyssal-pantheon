// Lit primitives for the cabin: light comes from the upper left (the lantern), shadow sides get darker outline tones.
import { tone, type Material } from './cabinPalette';
import type { Pixels } from './pixels';

const LIT_THRESHOLD = 0.4;
const RIM_START = 0.7;
const HIGHLIGHT = 3;
const BODY = 2;
const SHADOW = 1;
const OUTLINE = 0;

/** Rectangle with a lit top-left edge, a shadowed bottom-right edge and an optional dark outline. */
export function litBox(px: Pixels, x: number, y: number, w: number, h: number, mat: Material, outline = true): void {
  const body = tone(mat, BODY);
  const hi = tone(mat, HIGHLIGHT);
  const shade = tone(mat, SHADOW);
  const dark = tone(mat, OUTLINE);
  const x1 = x + w - 1;
  const y1 = y + h - 1;
  px.paint(x, y, x1, y1, (cx, cy) => {
    const onLeft = cx === x;
    const onTop = cy === y;
    const onRight = cx === x1;
    const onBottom = cy === y1;
    if (outline && (onRight || onBottom)) return dark;
    if (onLeft || onTop) return hi;
    if (onRight || onBottom) return shade;
    return body;
  });
}

/** Filled ellipse with a sphere-like lit surface and a dark rim on the shadow side. */
export function litEllipse(px: Pixels, cx: number, cy: number, rx: number, ry: number, mat: Material): void {
  const body = tone(mat, BODY);
  const hi = tone(mat, HIGHLIGHT);
  const shade = tone(mat, SHADOW);
  const dark = tone(mat, OUTLINE);
  px.ellipse(cx, cy, rx, ry, (x, y) => {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    const lit = (-nx - ny) * Math.SQRT1_2;
    const rim = nx * nx + ny * ny > RIM_START;
    if (rim) return lit > 0 ? hi : dark;
    if (lit > LIT_THRESHOLD) return hi;
    if (lit < -LIT_THRESHOLD) return shade;
    return body;
  });
}

/** Filled disc with a lit surface, see litEllipse. */
export function litDisc(px: Pixels, cx: number, cy: number, r: number, mat: Material): void {
  litEllipse(px, cx, cy, r, r, mat);
}

/** Flat-colour disc with a 1 px darker rim (coins, jar lids, buttons). */
export function rimmedDisc(px: Pixels, cx: number, cy: number, r: number, face: Material, rim: Material): void {
  const faceColour = tone(face, BODY);
  const rimColour = tone(rim, OUTLINE + 1);
  px.disc(cx, cy, r, (x, y) => {
    const d2 = (x - cx) ** 2 + (y - cy) ** 2;
    return d2 >= (r - 1) * (r - 1) ? rimColour : faceColour;
  });
}
