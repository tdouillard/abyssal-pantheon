// Pure geometry of the ship's deck: the hull outline with its tapering bow, and which plank a pixel lies on.
import { BOARD } from '../../config/balance';
import { DECK } from '../../config/deck';
import { TILT, type BoardLayout } from '../layout';
import { hash } from './hash';

const SQRT3 = Math.sqrt(3);
/** Returned by hullHalfWidth above the bow, where there is no deck. */
export const NO_HULL = -1;

export interface DeckHull {
  readonly left: number;
  readonly right: number;
  /** Row where the full-width deck begins; rows above it taper into the bow. */
  readonly top: number;
  /** Row of the bow tip. */
  readonly tip: number;
  readonly centre: number;
  readonly half: number;
}

export interface PlankCell {
  readonly plank: number;
  /** Pixel column inside the plank, 0 on its seam. */
  readonly lx: number;
  /** Pixel row inside the joint, 0 on the joint seam. */
  readonly ly: number;
  readonly joint: number;
}

/** Hull bounds for a board layout: the board plus a side margin, and a bow above the top row. */
export function deckHull(layout: BoardLayout): DeckHull {
  const hexWidth = SQRT3 * layout.radius;
  const left = Math.floor(layout.originX - hexWidth / 2 - DECK.bow.margin);
  const right = Math.ceil(layout.originX + BOARD.cols * hexWidth + DECK.bow.margin);
  const top = Math.floor(layout.originY - layout.radius * TILT - DECK.bow.gap);
  return { left, right, top, tip: top - DECK.bow.length, centre: (left + right) / 2, half: (right - left) / 2 };
}

/** Half-width of the deck at row y: full width below the top row, tapering to the tip, NO_HULL above it. */
export function hullHalfWidth(hull: DeckHull, y: number): number {
  if (y >= hull.top) return hull.half;
  if (y <= hull.tip) return NO_HULL;
  return hull.half * Math.sqrt((y - hull.tip) / (hull.top - hull.tip));
}

/** Whether a pixel is on the deck proper (inside the hull, not on the rails). */
export function inHull(hull: DeckHull, x: number, y: number): boolean {
  const half = hullHalfWidth(hull, y);
  return half >= 0 && Math.abs(x - hull.centre) <= half;
}

/** Whether a pixel is open sea: above the bow, or outside the rails. */
export function isSea(hull: DeckHull, x: number, y: number): boolean {
  const half = hullHalfWidth(hull, y);
  return half < 0 || Math.abs(x - hull.centre) > half + DECK.railWidth;
}

/** Which plank and which pixel inside it (and inside its joint) a deck pixel falls on. */
export function plankCell(hull: DeckHull, x: number, y: number): PlankCell {
  const local = x - hull.left;
  const plank = Math.floor(local / DECK.plankWidth);
  const lx = local - plank * DECK.plankWidth;
  const along = y + hash(plank, DECK.jointSeed) * DECK.jointSpacing;
  const joint = Math.floor(along / DECK.jointSpacing);
  return { plank, lx, ly: along - joint * DECK.jointSpacing, joint };
}
