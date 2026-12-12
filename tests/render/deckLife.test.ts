// Deck life layer: crests stay on open sea, foam hugs the rails, shadows fall on planks only, gulls stay in their band, lanterns glow near their hooks.
import { describe, expect, it } from 'vitest';
import { DECK } from '../../src/config/deck';
import { computeLayout } from '../../src/render/layout';
import { deckScene } from '../../src/render/pixel/deckAnchors';
import { DECK_PALETTE, type PixelBuffer } from '../../src/render/pixel/deckBuffer';
import { deckHull, hullHalfWidth, isSea, type DeckHull } from '../../src/render/pixel/deckGeometry';
import { paintGulls, paintLanterns, paintRigShadow } from '../../src/render/pixel/deckLifeAir';
import { paintFoam, paintWaves } from '../../src/render/pixel/deckLifeSea';
import type { Rgb } from '../../src/utils/color';

const W = 640;
const H = 360;

interface Stamp {
  readonly x: number;
  readonly y: number;
  readonly alpha: number;
}

/** A buffer stand-in that records every stamp instead of painting pixels (the tests run without a DOM canvas). */
function recorder(): { buf: PixelBuffer; stamps: Stamp[] } {
  const stamps: Stamp[] = [];
  const stub = {
    width: W,
    height: H,
    stamp: (x: number, y: number, _rgb: Rgb, alpha: number): void => {
      stamps.push({ x: Math.round(x), y: Math.round(y), alpha });
    },
  };
  return { buf: stub as unknown as PixelBuffer, stamps };
}

function hull(): DeckHull {
  return deckHull(computeLayout(W, H));
}

describe('deck life layer', () => {
  it('rolls crest dashes on open sea only', () => {
    const h = hull();
    const { buf, stamps } = recorder();
    paintWaves(buf, h, DECK_PALETTE, 1.3);
    expect(stamps.length).toBeGreaterThan(0);
    for (const s of stamps) expect(isSea(h, s.x, s.y)).toBe(true);
  });

  it('moves the crests between animation times', () => {
    const h = hull();
    const first = recorder();
    const second = recorder();
    paintWaves(first.buf, h, DECK_PALETTE, 1);
    paintWaves(second.buf, h, DECK_PALETTE, 1.5);
    expect(first.stamps).not.toEqual(second.stamps);
  });

  it('lays foam just outside the rails, flickering by frame', () => {
    const h = hull();
    const { buf, stamps } = recorder();
    paintFoam(buf, h, DECK_PALETTE, 3);
    expect(stamps.length).toBeGreaterThan(0);
    for (const s of stamps) {
      const half = hullHalfWidth(h, s.y);
      expect(isSea(h, s.x, s.y)).toBe(true);
      expect(Math.abs(s.x - h.centre)).toBeLessThanOrEqual(half + DECK.railWidth + DECK.foamGap + 2);
    }
  });

  it('casts rigging shadows on the planks, never on the sea', () => {
    const layout = computeLayout(W, H);
    const { hull: h, anchors } = deckScene(layout, W, H);
    const { buf, stamps } = recorder();
    paintRigShadow(buf, h, anchors, DECK_PALETTE, 2);
    expect(stamps.length).toBeGreaterThan(0);
    for (const s of stamps) expect(isSea(h, s.x, s.y)).toBe(false);
  });

  it('keeps gulls inside the sky band and out of their off-time', () => {
    const { buf, stamps } = recorder();
    paintGulls(buf, 2, DECK_PALETTE);
    expect(stamps.length).toBeGreaterThan(0);
    const margin = 4;
    for (const s of stamps) {
      expect(s.y).toBeGreaterThanOrEqual(H * DECK.gulls.bandTop - margin);
      expect(s.y).toBeLessThanOrEqual(H * DECK.gulls.bandBottom + margin);
    }
    const idle = recorder();
    paintGulls(idle.buf, 10, DECK_PALETTE);
    expect(idle.stamps).toHaveLength(0);
  });

  it('flaps the gull between two wing positions', () => {
    const a = recorder();
    const b = recorder();
    paintGulls(a.buf, 2, DECK_PALETTE);
    paintGulls(b.buf, 2 + 1 / DECK.gulls.flapRate, DECK_PALETTE);
    const shapeOf = (s: Stamp[]): string => {
      const origin = s[0] ?? { x: 0, y: 0, alpha: 0 };
      return s.map((p) => `${p.x - origin.x},${p.y - origin.y}`).join(' ');
    };
    expect(shapeOf(a.stamps)).not.toBe(shapeOf(b.stamps));
  });

  it('glows each lantern within its radius', () => {
    const layout = computeLayout(W, H);
    const { anchors } = deckScene(layout, W, H);
    const { buf, stamps } = recorder();
    paintLanterns(buf, anchors, DECK_PALETTE, 0.7);
    expect(stamps).toHaveLength(anchors.lanterns.length * countDisc(DECK.lantern.glowRadius));
    for (const s of stamps) {
      const near = anchors.lanterns.some((p) => Math.hypot(s.x - p.x, s.y - p.y) <= DECK.lantern.glowRadius + 1);
      expect(near).toBe(true);
    }
  });
});

/** Pixels in a disc of the given radius (the number of integer offsets within it). */
function countDisc(radius: number): number {
  let n = 0;
  for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) if (dx * dx + dy * dy <= radius * radius) n++;
  return n;
}
