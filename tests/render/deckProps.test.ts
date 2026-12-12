// Deck props: every prop sits outside the board's bounding box, the bow props stay above it, and planks use the palette.
import { describe, expect, it } from 'vitest';
import { BOARD } from '../../src/config/balance';
import { DECK } from '../../src/config/deck';
import { computeLayout, TILT, type BoardLayout } from '../../src/render/layout';
import { deckScene, type DeckAnchors, type PropBox } from '../../src/render/pixel/deckAnchors';
import { DECK_PALETTE } from '../../src/render/pixel/deckBuffer';
import { deckHull, hullHalfWidth, inHull, isSea } from '../../src/render/pixel/deckGeometry';
import { plankColour } from '../../src/render/pixel/deckPlanks';
import { TONE } from '../../src/render/pixel/ramp';

const SQRT3 = Math.sqrt(3);
const SIZES: Array<[number, number, boolean]> = [
  [640, 360, false],
  [640, 360, true],
  [1280, 720, false],
];

interface Rect {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** The board's bounding rectangle: odd rows reach half a hex further right, so the right edge is originX plus cols hexes. */
function boardRect(layout: BoardLayout): Rect {
  const hexW = SQRT3 * layout.radius;
  const rowStep = 1.5 * layout.radius * TILT;
  return {
    left: layout.originX - hexW / 2,
    right: layout.originX + BOARD.cols * hexW,
    top: layout.originY - layout.radius * TILT,
    bottom: layout.originY + (BOARD.totalRows - 1) * rowStep + layout.radius * TILT,
  };
}

function overlaps(box: PropBox, rect: Rect): boolean {
  return box.x < rect.right && box.x + box.w > rect.left && box.y < rect.bottom && box.y + box.h > rect.top;
}

/** Every box a side prop occupies, lanterns included (their cage spans the hook to the base). */
function propBoxes(anchors: DeckAnchors): PropBox[] {
  const lanterns = anchors.lanterns.map((p) => ({ x: p.x - 2, y: p.y - 5, w: 5, h: 10 }));
  return [anchors.hatch, ...anchors.crates, ...anchors.barrels, anchors.net, anchors.cannon, anchors.wheel, anchors.mop, anchors.bucket, ...lanterns];
}

describe('deck props', () => {
  it('keeps every side prop off the board', () => {
    for (const [w, h, boss] of SIZES) {
      const layout = computeLayout(w, h, boss);
      const { anchors } = deckScene(layout, w, h);
      const rect = boardRect(layout);
      for (const box of propBoxes(anchors)) expect(overlaps(box, rect)).toBe(false);
    }
  });

  it('keeps the mast and the bow above the top row', () => {
    for (const [w, h, boss] of SIZES) {
      const layout = computeLayout(w, h, boss);
      const { anchors } = deckScene(layout, w, h);
      expect(anchors.mast.y).toBeLessThan(boardRect(layout).top);
      expect(anchors.hatch.y + anchors.hatch.h).toBeLessThan(boardRect(layout).top);
    }
  });

  it('runs the stays from the mast up and out of frame', () => {
    const layout = computeLayout(640, 360);
    const { anchors } = deckScene(layout, 640, 360);
    for (const seg of anchors.rigging) {
      expect(seg.b.y).toBeLessThan(seg.a.y);
      expect([0, 639]).toContain(seg.b.x);
    }
  });

  it('places the mast on the hull centre line', () => {
    const layout = computeLayout(640, 360);
    const hull = deckHull(layout);
    expect(deckScene(layout, 640, 360).anchors.mast.x).toBe(hull.centre);
  });
});

describe('deck planks and masks', () => {
  it('paints planks only in palette colours', () => {
    const layout = computeLayout(640, 360);
    const hull = deckHull(layout);
    const allowed = [...DECK_PALETTE.plank, DECK_PALETTE.seam, DECK_PALETTE.nail, DECK_PALETTE.highlight];
    for (let y = hull.top; y < hull.top + 120; y += 2) {
      for (let x = Math.ceil(hull.centre - 40); x < hull.centre + 40; x += 3) {
        const colour = plankColour(hull, x, y, DECK_PALETTE);
        expect(allowed.some((c) => c.every((v, i) => v === colour[i]))).toBe(true);
      }
    }
  });

  it('builds a six-step plank ramp', () => {
    expect(DECK_PALETTE.plank).toHaveLength(TONE.Specular + 1);
  });

  it('keeps the deck, the rails and the sea mutually exclusive', () => {
    const hull = deckHull(computeLayout(640, 360));
    const y = hull.top + 20;
    const half = hullHalfWidth(hull, y);
    const outerRail = Math.round(hull.centre + half + DECK.railWidth - 1);
    expect(inHull(hull, hull.centre, y)).toBe(true);
    expect(isSea(hull, hull.centre, y)).toBe(false);
    expect(inHull(hull, outerRail, y)).toBe(false);
    expect(isSea(hull, outerRail, y)).toBe(false);
    expect(isSea(hull, outerRail + 2, y)).toBe(true);
  });

  it('treats everything above the bow as sea', () => {
    const hull = deckHull(computeLayout(640, 360));
    expect(isSea(hull, hull.centre, hull.tip - 1)).toBe(true);
    expect(inHull(hull, hull.centre, hull.tip - 1)).toBe(false);
  });
});
