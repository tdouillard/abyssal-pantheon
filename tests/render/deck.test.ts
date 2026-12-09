// Deck mode geometry: the hull covers the board, the sea lies outside it, and plank cells are deterministic.
import { describe, expect, it } from 'vitest';
import { BOARD } from '../../src/config/balance';
import { DECK } from '../../src/config/deck';
import { computeLayout, hexToScreen, type BoardLayout } from '../../src/render/layout';
import { deckHull, hullHalfWidth, NO_HULL, plankCell } from '../../src/render/pixel/deckGeometry';
import { deckAssetId } from '../../src/assets/manifest';

const SQRT3 = Math.sqrt(3);
const LAYOUTS: BoardLayout[] = [computeLayout(640, 360), computeLayout(640, 360, true), computeLayout(1280, 720)];

describe('deck hull', () => {
  it('covers every board hex, corners included', () => {
    for (const layout of LAYOUTS) {
      const hull = deckHull(layout);
      const hexHalfWidth = (SQRT3 * layout.radius) / 2;
      for (let row = 0; row < BOARD.totalRows; row++) {
        for (let col = 0; col < BOARD.cols; col++) {
          const centre = hexToScreen(layout, { col, row });
          const reach = Math.abs(centre.x - hull.centre) + hexHalfWidth;
          expect(hullHalfWidth(hull, centre.y)).toBeGreaterThanOrEqual(reach);
        }
      }
    }
  });

  it('keeps the sea outside the hull at the sides and above the bow', () => {
    const hull = deckHull(LAYOUTS[0] as BoardLayout);
    const midRow = (hull.top + hull.tip) / 2;
    expect(Math.abs(hull.left - 1 - hull.centre)).toBeGreaterThan(hullHalfWidth(hull, hull.top));
    expect(hullHalfWidth(hull, hull.tip - 1)).toBe(NO_HULL);
    expect(hullHalfWidth(hull, midRow)).toBeGreaterThan(0);
  });

  it('tapers the bow: width grows from the tip to the full-width top row', () => {
    const hull = deckHull(LAYOUTS[0] as BoardLayout);
    let previous = -1;
    for (let y = hull.tip + 1; y <= hull.top; y++) {
      const half = hullHalfWidth(hull, y);
      expect(half).toBeGreaterThanOrEqual(previous);
      previous = half;
    }
    expect(hullHalfWidth(hull, hull.top)).toBe(hull.half);
  });
});

describe('plank cells', () => {
  it('places the hull edge on a plank seam', () => {
    const hull = deckHull(LAYOUTS[0] as BoardLayout);
    expect(plankCell(hull, hull.left, hull.top + 5).lx).toBe(0);
  });

  it('keeps the in-plank coordinates inside their ranges', () => {
    const hull = deckHull(LAYOUTS[0] as BoardLayout);
    for (let x = hull.left; x < hull.left + 40; x++) {
      for (let y = hull.top; y < hull.top + 80; y += 3) {
        const cell = plankCell(hull, x, y);
        expect(cell.lx).toBeGreaterThanOrEqual(0);
        expect(cell.lx).toBeLessThan(DECK.plankWidth);
        expect(cell.ly).toBeGreaterThanOrEqual(0);
        expect(cell.ly).toBeLessThan(DECK.jointSpacing);
      }
    }
  });

  it('is deterministic for the same pixel', () => {
    const hull = deckHull(LAYOUTS[1] as BoardLayout);
    expect(plankCell(hull, 200, 150)).toEqual(plankCell(hull, 200, 150));
  });
});

describe('deck config and asset id', () => {
  it('has one Bayer threshold per dither cell', () => {
    expect(DECK.bayer).toHaveLength(DECK.ditherSize * DECK.ditherSize);
  });

  it('gives the boss-band layout its own asset id', () => {
    expect(deckAssetId(640, 360, false)).toBe('deck@640x360');
    expect(deckAssetId(640, 360, true)).not.toBe(deckAssetId(640, 360, false));
  });
});
