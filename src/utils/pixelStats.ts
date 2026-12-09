// Pure pixel-art measurements on RGBA buffers: colour count, stray pixels, pixel-doubled areas.
//
// A pixel is "raw stray" when none of its 8 neighbours has its colour. It is then a TRUE stray speck unless it is one of:
//  1. an ordered-dither dot: every existing opaque orthogonal side is the same other colour AND the dot colour repeats
//     DITHER_PERIOD pixels away (a regular Bayer-like lattice, not a lone speck);
//  2. a glint/outline accent: at least GLINT_MIN_SIDES opaque orthogonal sides differ from it AND its colour is within
//     RAMP_DISTANCE (RGB euclidean) of one of them, i.e. it is a neighbouring tone of the same material ramp.
// Anything else (a far-off colour dropped into a field, or a lone unrepeated dot) is flagged.
import { DITHER_MIN_SIDES, DITHER_PERIOD, GLINT_MIN_SIDES, RAMP_DISTANCE } from '../config/art';
import type { RgbaImage } from './png';

const CHANNELS = 4;
const ALPHA = 3;
const OPAQUE_MIN = 1;
const TILE = 8;
const BLOCK = 2;
const SHIFT = 8;
const ALPHA_WEIGHT = 2 ** (SHIFT * ALPHA);

export interface PixelStats {
  readonly colors: number;
  readonly opaquePixels: number;
  /** Share of opaque pixels that are true stray specks (see the header comment). */
  readonly strayShare: number;
  /** Share of opaque pixels with no 8-neighbour of the same colour, dither and accents included (for before/after reports). */
  readonly rawStrayShare: number;
  /** Share of non-flat tiles made only of uniform 2x2 blocks. */
  readonly doubledShare: number;
}

function keyAt(img: RgbaImage, x: number, y: number): number {
  const i = (y * img.width + x) * CHANNELS;
  const p = img.rgba;
  return (
    (((p[i] ?? 0) << (SHIFT * 2)) | ((p[i + 1] ?? 0) << SHIFT) | (p[i + 2] ?? 0)) + (p[i + ALPHA] ?? 0) * ALPHA_WEIGHT
  );
}

const isOpaque = (img: RgbaImage, x: number, y: number): boolean =>
  (img.rgba[(y * img.width + x) * CHANNELS + ALPHA] ?? 0) >= OPAQUE_MIN;

const inside = (img: RgbaImage, x: number, y: number): boolean => x >= 0 && y >= 0 && x < img.width && y < img.height;

const ORTHOGONAL = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
const DITHER_REPEATS = [
  [-DITHER_PERIOD, 0],
  [DITHER_PERIOD, 0],
  [0, -DITHER_PERIOD],
  [0, DITHER_PERIOD],
  [-DITHER_PERIOD, -DITHER_PERIOD],
  [DITHER_PERIOD, -DITHER_PERIOD],
  [-DITHER_PERIOD, DITHER_PERIOD],
  [DITHER_PERIOD, DITHER_PERIOD],
] as const;

/** Orthogonal neighbours that exist and are opaque, as colour keys. */
function opaqueSides(img: RgbaImage, x: number, y: number): number[] {
  const keys: number[] = [];
  for (const [dx, dy] of ORTHOGONAL)
    if (inside(img, x + dx, y + dy) && isOpaque(img, x + dx, y + dy)) keys.push(keyAt(img, x + dx, y + dy));
  return keys;
}

/** Ordered-dither dot: all orthogonal sides are one other colour and the dot repeats two pixels away. */
function isDitherDot(img: RgbaImage, x: number, y: number, key: number): boolean {
  const sides = opaqueSides(img, x, y);
  const [first] = sides;
  if (sides.length < DITHER_MIN_SIDES || first === undefined || first === key || sides.some((k) => k !== first))
    return false;
  return DITHER_REPEATS.some(([dx, dy]) => inside(img, x + dx, y + dy) && keyAt(img, x + dx, y + dy) === key);
}

const channel = (key: number, shift: number): number => Math.floor(key / 2 ** shift) % 2 ** SHIFT;

function colorDistance(a: number, b: number): number {
  return Math.hypot(
    channel(a, SHIFT * 2) - channel(b, SHIFT * 2),
    channel(a, SHIFT) - channel(b, SHIFT),
    channel(a, 0) - channel(b, 0),
  );
}

/** Glint or outline pixel: differs from at least GLINT_MIN_SIDES opaque sides and sits within one ramp step of one. */
function isRampAccent(img: RgbaImage, x: number, y: number, key: number): boolean {
  const different = opaqueSides(img, x, y).filter((k) => k !== key);
  return different.length >= GLINT_MIN_SIDES && different.some((k) => colorDistance(k, key) <= RAMP_DISTANCE);
}

function hasSameNeighbour(img: RgbaImage, x: number, y: number, key: number): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (
        (dx !== 0 || dy !== 0) &&
        nx >= 0 &&
        ny >= 0 &&
        nx < img.width &&
        ny < img.height &&
        keyAt(img, nx, ny) === key
      )
        return true;
    }
  }
  return false;
}

const isRawStray = (img: RgbaImage, x: number, y: number): boolean => !hasSameNeighbour(img, x, y, keyAt(img, x, y));

function isStray(img: RgbaImage, x: number, y: number): boolean {
  const key = keyAt(img, x, y);
  return !(isDitherDot(img, x, y, key) || isRampAccent(img, x, y, key));
}

function tileIsDoubled(img: RgbaImage, tx: number, ty: number): boolean | null {
  const first = keyAt(img, tx, ty);
  let flat = true;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const k = keyAt(img, tx + x, ty + y);
      if (k !== first) flat = false;
      if (k !== keyAt(img, tx + x - (x % BLOCK), ty + y - (y % BLOCK))) return false;
    }
  }
  return flat ? null : true;
}

function doubledShare(img: RgbaImage): number {
  let busy = 0;
  let doubled = 0;
  for (let ty = 0; ty + TILE <= img.height; ty += TILE) {
    for (let tx = 0; tx + TILE <= img.width; tx += TILE) {
      const verdict = tileIsDoubled(img, tx, ty);
      if (verdict === null) continue;
      busy++;
      if (verdict) doubled++;
    }
  }
  return busy === 0 ? 0 : doubled / busy;
}

/** Measures one image. Fully transparent pixels are ignored. */
export function measurePixels(img: RgbaImage): PixelStats {
  const colors = new Set<number>();
  let opaque = 0;
  let stray = 0;
  let raw = 0;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (!isOpaque(img, x, y)) continue;
      opaque++;
      colors.add(keyAt(img, x, y));
      if (isRawStray(img, x, y)) {
        raw++;
        if (isStray(img, x, y)) stray++;
      }
    }
  }
  return {
    colors: colors.size,
    opaquePixels: opaque,
    strayShare: opaque ? stray / opaque : 0,
    rawStrayShare: opaque ? raw / opaque : 0,
    doubledShare: doubledShare(img),
  };
}
