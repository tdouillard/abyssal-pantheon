// Screen geometry of the hex board, shared by the Pixi renderer and the DOM interaction overlay.
import { BOARD } from '../config/balance';
import type { Hex } from '../utils/hex';

/** Vertical squash of the board plane (oblique projection, matching the pixel-detail mockup's tiles). */
export const TILT = 0.6;
const SQRT3 = Math.sqrt(3);

/** Fractions of the viewport reserved by the Single-dock layout. */
export const LAYOUT = {
  boardTop: 0.1,
  boardBottom: 0.81,
  sideMargin: 0.09,
  /** Extra room above the top row for tall sprites, in hex radii. */
  headroom: 1.3,
  maxRadius: 70,
  /** Boss rounds reserve a nameplate band at the top, as a fraction of the viewport height. */
  bossBand: 0.105,
  /** Breathing room between the band and the tallest boss part, same unit. */
  bossBandGap: 0.03,
} as const;

export interface BoardLayout {
  readonly radius: number;
  readonly originX: number;
  readonly originY: number;
  readonly width: number;
  readonly height: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Fits the 7 x 8 board into the viewport above the dock; `bossBand` pushes it below the boss nameplate. */
export function computeLayout(width: number, height: number, bossBand = false): BoardLayout {
  const top = bossBand ? Math.max(LAYOUT.boardTop, LAYOUT.bossBand + LAYOUT.bossBandGap) : LAYOUT.boardTop;
  const usableW = width * (1 - 2 * LAYOUT.sideMargin);
  const usableH = height * (LAYOUT.boardBottom - top);
  const byWidth = usableW / (SQRT3 * (BOARD.cols + 0.5));
  const rowsSpan = 1.5 * TILT * (BOARD.totalRows - 1) + 2 * TILT + LAYOUT.headroom;
  const radius = Math.min(LAYOUT.maxRadius, byWidth, usableH / rowsSpan);
  const gridW = SQRT3 * radius * (BOARD.cols + 0.5);
  const gridH = radius * rowsSpan;
  const originX = (width - gridW) / 2 + (SQRT3 * radius) / 2;
  const originY = height * top + (usableH - gridH) / 2 + radius * (LAYOUT.headroom + TILT);
  return { radius, originX, originY, width, height };
}

/** The same layout in another pixel space (native pixels to CSS pixels for the DOM overlay). */
export function scaleLayout(layout: BoardLayout, factor: number): BoardLayout {
  return {
    radius: layout.radius * factor,
    originX: layout.originX * factor,
    originY: layout.originY * factor,
    width: layout.width * factor,
    height: layout.height * factor,
  };
}

/** Centre of a hex on screen (the point where a unit stands). */
export function hexToScreen(layout: BoardLayout, hex: Hex): Point {
  const r = layout.radius;
  return {
    x: layout.originX + hex.col * SQRT3 * r + (hex.row & 1 ? (SQRT3 * r) / 2 : 0),
    y: layout.originY + hex.row * 1.5 * r * TILT,
  };
}

/** The six corners of a hex outline, squashed by the board tilt. */
export function hexCorners(layout: BoardLayout, hex: Hex, inset = 1): Point[] {
  const center = hexToScreen(layout, hex);
  const r = layout.radius * inset;
  return Array.from({ length: 6 }, (_, i) => {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    return { x: center.x + Math.cos(angle) * r, y: center.y + Math.sin(angle) * r * TILT };
  });
}

/** Average of a set of points (a zone's centre). */
export function centroid(points: readonly Point[]): Point {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  const n = Math.max(1, points.length);
  return { x: sum.x / n, y: sum.y / n };
}

/** Linear interpolation between two points. */
export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
