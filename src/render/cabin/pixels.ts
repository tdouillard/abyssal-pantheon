// RGBA painting surface for the cabin: primitives clip, skip window holes and record coverage for silhouette outlines.
import type { Rgb } from '../../utils/color';

const CHANNELS = 4;
const OPAQUE = 255;
const DITHER_SIDE = 4;
const DITHER_LEVELS = 16;
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
const FILL_TOLERANCE = 0.5;

/** Ordered (Bayer 4x4) threshold in [0, 1) for a pixel: used for stepped light and dithered edges. */
export function ditherAt(x: number, y: number): number {
  const col = ((x % DITHER_SIDE) + DITHER_SIDE) % DITHER_SIDE;
  const row = ((y % DITHER_SIDE) + DITHER_SIDE) % DITHER_SIDE;
  return (DITHER[row * DITHER_SIDE + col] ?? 0) / DITHER_LEVELS;
}

/** A pixel-picking callback: returns a colour to paint, or null to leave the pixel alone. */
export type Picker = (x: number, y: number) => Rgb | null;

/** Bresenham points from (x0, y0) to (x1, y1), both ends included. */
export function linePoints(x0: number, y0: number, x1: number, y1: number): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    points.push([x, y]);
    if (x === x1 && y === y1) break;
    const twice = 2 * err;
    if (twice >= dy) {
      err += dy;
      x += sx;
    }
    if (twice <= dx) {
      err += dx;
      y += sy;
    }
  }
  return points;
}

/** Fixed-size RGBA surface. `holes` marks pixels that must stay fully transparent (the window arch). */
export class Pixels {
  readonly coverage: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
    readonly data: Uint8ClampedArray,
    private readonly holes: Uint8Array | null = null,
  ) {
    this.coverage = new Uint8Array(width * height);
  }

  /** A blank surface with its own buffer. */
  static create(width: number, height: number, holes: Uint8Array | null = null): Pixels {
    return new Pixels(width, height, new Uint8ClampedArray(width * height * CHANNELS), holes);
  }

  /** True when (x, y) is on the surface. */
  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  /** True when a colour may be written at (x, y). */
  writable(x: number, y: number): boolean {
    if (!this.inside(x, y)) return false;
    return !this.holes || this.holes[y * this.width + x] === 0;
  }

  /** True when (x, y) holds a drawn (opaque) pixel. */
  opaque(x: number, y: number): boolean {
    return this.inside(x, y) && (this.data[(y * this.width + x) * CHANNELS + 3] ?? 0) === OPAQUE;
  }

  /** Current colour at (x, y), or black when outside. */
  rgbAt(x: number, y: number): Rgb {
    if (!this.inside(x, y)) return [0, 0, 0];
    const i = (y * this.width + x) * CHANNELS;
    return [this.data[i] ?? 0, this.data[i + 1] ?? 0, this.data[i + 2] ?? 0];
  }

  /** Paints one opaque pixel and records it in the coverage mask. */
  set(x: number, y: number, c: Rgb): void {
    if (!this.writable(x, y)) return;
    const p = y * this.width + x;
    const i = p * CHANNELS;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
    this.data[i + 3] = OPAQUE;
    this.coverage[p] = 1;
  }

  /** Makes (x, y) fully transparent. */
  clear(x: number, y: number): void {
    if (!this.inside(x, y)) return;
    this.data[(y * this.width + x) * CHANNELS + 3] = 0;
  }

  /** Paints every pixel of an inclusive box where the picker returns a colour. */
  paint(x0: number, y0: number, x1: number, y1: number, pick: Picker): void {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const c = pick(x, y);
        if (c) this.set(x, y, c);
      }
    }
  }

  /** Solid rectangle of size w x h at (x, y). */
  fill(x: number, y: number, w: number, h: number, c: Rgb): void {
    this.paint(x, y, x + w - 1, y + h - 1, () => c);
  }

  /** Filled disc around (cx, cy) with radius r; the picker gets absolute coordinates. */
  disc(cx: number, cy: number, r: number, pick: Picker): void {
    const limit = r * r + r * FILL_TOLERANCE;
    this.paintShape(cx, cy, r, r, (dx, dy) => dx * dx + dy * dy <= limit, pick);
  }

  /** Filled ellipse with radii rx, ry around (cx, cy). */
  ellipse(cx: number, cy: number, rx: number, ry: number, pick: Picker): void {
    this.paintShape(cx, cy, rx, ry, (dx, dy) => (dx / rx) ** 2 + (dy / ry) ** 2 <= 1, pick);
  }

  /** Paints the pixels of a bounding box (radii rx, ry) that satisfy the inside test on offsets from the centre. */
  paintShape(cx: number, cy: number, rx: number, ry: number, inside: (dx: number, dy: number) => boolean, pick: Picker): void {
    for (let y = cy - ry - 1; y <= cy + ry + 1; y++) {
      for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
        if (!inside(x - cx, y - cy)) continue;
        const c = pick(x, y);
        if (c) this.set(x, y, c);
      }
    }
  }

  /** Thin line between two points, one colour. */
  line(x0: number, y0: number, x1: number, y1: number, c: Rgb): void {
    for (const [x, y] of linePoints(x0, y0, x1, y1)) this.set(x, y, c);
  }

  /** Three-pixel-wide stroke (arm, leg, rope): a 3x3 square at every point of the line. */
  stroke(x0: number, y0: number, x1: number, y1: number, c: Rgb): void {
    for (const [x, y] of linePoints(x0, y0, x1, y1)) this.fill(x - 1, y - 1, 3, 3, c);
  }

  /** Adds a light colour to opaque pixels with ordered dithering: amount 0..1 sets the share of pixels lit. */
  addLight(x: number, y: number, rgb: Rgb, amount: number): void {
    if (amount <= 0 || !this.writable(x, y) || !this.opaque(x, y)) return;
    if (ditherAt(x, y) >= amount) return;
    const i = (y * this.width + x) * CHANNELS;
    this.data[i] = Math.min(OPAQUE, (this.data[i] ?? 0) + rgb[0]);
    this.data[i + 1] = Math.min(OPAQUE, (this.data[i + 1] ?? 0) + rgb[1]);
    this.data[i + 2] = Math.min(OPAQUE, (this.data[i + 2] ?? 0) + rgb[2]);
  }

  /** Overwrites the whole surface with another buffer of the same size. */
  copyFrom(src: Uint8ClampedArray): void {
    this.data.set(src);
  }

  /** Forgets which pixels were painted (used before drawing one actor's silhouette). */
  resetCoverage(): void {
    this.coverage.fill(0);
  }

  /** True when a painted pixel of the current actor sits at (x, y). */
  covered(x: number, y: number): boolean {
    return this.inside(x, y) && this.coverage[y * this.width + x] === 1;
  }
}
