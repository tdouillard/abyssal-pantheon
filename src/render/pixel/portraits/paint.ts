// Portrait painter: a few shape ops per speaker become a ramp-shaded, outlined 24x24 RGBA buffer (pure, no DOM).
import { rampOf, toneOf, TONE } from '../ramp';

export const PORTRAIT_SIZE = 24;

const LIGHT_X = -0.55;
const LIGHT_Y = -0.65;
const LIGHT_Z = 0.5;
const LIGHT_SPREAD = 2.2;
const BAYER = [0, 0.5, 0.75, 0.25];
const BAYER_WEIGHT = 0.5;
const BAYER_SIDE = 2;
const OPAQUE = 255;
const RGBA = 4;
const MAX_TONE = 4;
const CONTACT_DARKEN = 1;
const HALF = 0.5;

type Point = readonly [number, number];
type Rect = readonly [number, number, number, number];

/** One drawing step. Later ops paint over earlier ones; `slot` picks a palette colour. */
export type PortraitOp =
  | { readonly kind: 'ell'; readonly slot: string; readonly box: Rect }
  | { readonly kind: 'box'; readonly slot: string; readonly box: Rect }
  | { readonly kind: 'poly'; readonly slot: string; readonly points: readonly Point[] }
  | { readonly kind: 'dot'; readonly slot: string; readonly at: Point; readonly tone: number };

export interface PortraitArt {
  /** Slot letter -> base colour; each becomes a hue-shifted ramp. */
  readonly colors: Readonly<Record<string, string>>;
  readonly ops: readonly PortraitOp[];
}

/** Ellipse from centre and radii, shaded as a lit volume. */
export const ell = (slot: string, cx: number, cy: number, rx: number, ry: number): PortraitOp => ({ kind: 'ell', slot, box: [cx, cy, rx, ry] });
/** Rectangle from top-left and size, bevel-shaded. */
export const box = (slot: string, x: number, y: number, w: number, h: number): PortraitOp => ({ kind: 'box', slot, box: [x, y, w, h] });
/** Filled polygon, bevel-shaded. */
export const poly = (slot: string, ...points: Point[]): PortraitOp => ({ kind: 'poly', slot, points });
/** One flat pixel at a fixed ramp tone (eyes, glints). */
export const dot = (slot: string, x: number, y: number, tone: number = TONE.Specular): PortraitOp => ({ kind: 'dot', slot, at: [x, y], tone });

interface Cell {
  slot: string;
  tone: number;
  part: number;
  flat: boolean;
}

type Grid = Array<Cell | undefined>;
const index = (x: number, y: number): number => y * PORTRAIT_SIZE + x;
const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < PORTRAIT_SIZE && y < PORTRAIT_SIZE;
const NEIGHBOURS: readonly Point[] = [
  [0, -1],
  [-1, 0],
  [0, 1],
  [1, 0],
];

function inPoly(points: readonly Point[], x: number, y: number): boolean {
  let hit = false;
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length] as Point;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
  });
  return hit;
}

/** Pixels an op covers, with a volume tone for ellipses (undefined = shade by bevel later). */
function cover(op: PortraitOp): Array<{ x: number; y: number; tone?: number }> {
  const out: Array<{ x: number; y: number; tone?: number }> = [];
  for (let y = 0; y < PORTRAIT_SIZE; y++) {
    for (let x = 0; x < PORTRAIT_SIZE; x++) {
      const px = x + HALF;
      const py = y + HALF;
      if (op.kind === 'ell') {
        const [cx, cy, rx, ry] = op.box;
        const nx = (px - cx) / rx;
        const ny = (py - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        const lit = LIGHT_X * nx + LIGHT_Y * ny + LIGHT_Z * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const dither = (BAYER[(y % BAYER_SIDE) * BAYER_SIDE + (x % BAYER_SIDE)] ?? 0) * BAYER_WEIGHT - BAYER_WEIGHT / BAYER_SIDE;
        out.push({ x, y, tone: Math.floor(TONE.Base + lit * LIGHT_SPREAD + dither + HALF) });
      } else if (op.kind === 'box') {
        const [bx, by, w, h] = op.box;
        if (px >= bx && px <= bx + w && py >= by && py <= by + h) out.push({ x, y });
      } else if (op.kind === 'poly' && inPoly(op.points, px, py)) out.push({ x, y });
    }
  }
  return out;
}

const clampTone = (tone: number): number => Math.max(0, Math.min(MAX_TONE, tone));

function paintOp(grid: Grid, op: PortraitOp, part: number): void {
  if (op.kind === 'dot') {
    const [x, y] = op.at.map(Math.floor) as [number, number];
    if (inside(x, y)) grid[index(x, y)] = { slot: op.slot, tone: op.tone, part, flat: true };
    return;
  }
  const pixels = cover(op);
  const own = new Set(pixels.map(({ x, y }) => index(x, y)));
  for (const { x, y, tone } of pixels) {
    const edge = (dx: number, dy: number): number => (own.has(index(x + dx, y + dy)) ? 0 : 1);
    const bevel = edge(0, -1) + edge(-1, 0) - edge(0, 1) - edge(1, 0);
    grid[index(x, y)] = { slot: op.slot, tone: clampTone(tone ?? TONE.Base + bevel), part, flat: false };
  }
}

/** Parts that sit under a later part get one tone darker at the seam (contact shadow). */
function contactShadow(grid: Grid): Grid {
  return grid.map((cell, i) => {
    if (!cell || cell.flat) return cell;
    const x = i % PORTRAIT_SIZE;
    const y = Math.floor(i / PORTRAIT_SIZE);
    const covered = NEIGHBOURS.some(([dx, dy]) => {
      const other = inside(x + dx, y + dy) ? grid[index(x + dx, y + dy)] : undefined;
      return other !== undefined && other.part > cell.part;
    });
    return covered ? { ...cell, tone: clampTone(cell.tone - CONTACT_DARKEN) } : cell;
  });
}

/** Paints one portrait into RGBA bytes: shaded shapes, then a darker local-colour outline on the empty rim. */
export function paintPortrait(art: PortraitArt): Uint8ClampedArray<ArrayBuffer> {
  const base: Grid = new Array<Cell | undefined>(PORTRAIT_SIZE * PORTRAIT_SIZE).fill(undefined);
  art.ops.forEach((op, part) => paintOp(base, op, part));
  const grid = contactShadow(base);
  const ramps = new Map(Object.entries(art.colors).map(([slot, hex]) => [slot, rampOf(hex)]));
  const rgba = new Uint8ClampedArray(new ArrayBuffer(PORTRAIT_SIZE * PORTRAIT_SIZE * RGBA));
  const put = (i: number, slot: string, tone: number): void => {
    const [r, g, b] = toneOf(ramps.get(slot) ?? 0, tone);
    rgba.set([r, g, b, OPAQUE], i * RGBA);
  };
  grid.forEach((cell, i) => {
    if (cell) return put(i, cell.slot, cell.tone);
    const x = i % PORTRAIT_SIZE;
    const y = Math.floor(i / PORTRAIT_SIZE);
    const rim = NEIGHBOURS.map(([dx, dy]) => (inside(x + dx, y + dy) ? grid[index(x + dx, y + dy)] : undefined)).find((other) => other && !other.flat);
    if (rim) put(i, rim.slot, TONE.Darkest);
  });
  return rgba;
}
