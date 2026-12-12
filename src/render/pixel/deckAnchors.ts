// Named positions and boxes of every deck prop, read by both the static painter and the animated overlay so they agree.
import { DECK } from '../../config/deck';
import { type BoardLayout, type Point } from '../layout';
import { deckHull, type DeckHull } from './deckGeometry';

export interface PropBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Segment {
  readonly a: Point;
  readonly b: Point;
}

export interface DeckAnchors {
  readonly mast: Point;
  readonly hatch: PropBox;
  readonly crates: readonly PropBox[];
  readonly lanterns: readonly Point[];
  readonly barrels: readonly PropBox[];
  readonly net: PropBox;
  readonly cannon: PropBox;
  readonly wheel: PropBox;
  readonly mop: PropBox;
  readonly bucket: PropBox;
  readonly ropes: Point;
  readonly rigging: readonly Segment[];
}

export interface DeckScene {
  readonly hull: DeckHull;
  readonly anchors: DeckAnchors;
}

/** The hull and every prop position for a board layout at a native size. */
export function deckScene(layout: BoardLayout, width: number, height: number): DeckScene {
  const hull = deckHull(layout);
  return { hull, anchors: deckAnchors(hull, width, height) };
}

/** Prop positions: side props sit in the margin strips beside the board, the mast and hatch above its top row. */
export function deckAnchors(hull: DeckHull, width: number, height: number): DeckAnchors {
  const at = (fraction: number): number => Math.round(height * fraction);
  const p = DECK.placement;
  const barrel = DECK.barrel;
  const wheelSize = DECK.wheel.radius * 2 + 1;
  const mast = { x: hull.centre, y: hull.tip + DECK.mast.drop };
  const netY = at(p.net);
  const netX = hull.left - DECK.railWidth - DECK.net.gap - DECK.net.width;
  return {
    mast,
    hatch: box(hull.centre - DECK.hatch.offsetX, hull.top - DECK.hatch.offsetY, DECK.hatch.width, DECK.hatch.height),
    crates: DECK.crates.map((crate) =>
      box(hull.right - crate.right - DECK.crateReach, hull.top + crate.down - DECK.crateReach, DECK.crateWidth, DECK.crateHeight),
    ),
    lanterns: [
      { x: hull.left + DECK.lantern.inset, y: at(p.lantern) },
      { x: hull.right - DECK.lantern.inset, y: at(p.lantern) },
    ],
    barrels: [
      box(hull.left + DECK.barrelInset, at(p.barrels), barrel.width, barrel.height),
      box(hull.left + DECK.barrelInset, at(p.barrels) + barrel.height - barrel.stackOverlap, barrel.width, barrel.height),
    ],
    net: box(netX, netY, DECK.net.width, DECK.net.height),
    cannon: box(hull.right - DECK.cannon.width / 2, at(p.cannon) - DECK.cannon.height / 2, DECK.cannon.width, DECK.cannon.height),
    wheel: box(hull.right - DECK.barrelInset - wheelSize, at(p.wheel) - DECK.wheel.radius, wheelSize, wheelSize),
    mop: box(hull.right - DECK.barrelInset - DECK.mop.width, at(p.mop), DECK.mop.width, DECK.mop.height),
    bucket: box(hull.right - DECK.barrelInset - DECK.bucket.width - DECK.bucket.inset, at(p.bucket), DECK.bucket.width, DECK.bucket.height),
    ropes: { x: hull.left + DECK.ringInset, y: height - DECK.ringDrop },
    rigging: riggingSegments(mast, width),
  };
}

/** Stays from the mast out to the frame's top corners and mid-edges; they run out of frame at the top. */
function riggingSegments(mast: Point, width: number): Segment[] {
  const rise = DECK.rigging.spread;
  const ends = [0, width - 1];
  return ends.flatMap((x) => [
    { a: mast, b: { x, y: mast.y - rise } },
    { a: mast, b: { x, y: mast.y - rise / 2 } },
  ]);
}

/** A pixel box from its top-left corner and size. */
function box(x: number, y: number, w: number, h: number): PropBox {
  return { x, y, w, h };
}
