// Backdrop contracts: the calm board area, one painter set per motif, and the pure geometry helpers (canvas painting runs in the browser export).
import { describe, expect, it } from 'vitest';
import { Motif } from '../../src/core/content/world';
import { CLEAR, DESIGN, FLANK_WIDTH, GROUND, LIGHT } from '../../src/config/backdrop';
import { paintRng } from '../../src/render/color';
import { bayerLevel } from '../../src/render/pixel/backdrop/dither';
import { DESIGN as PAINT_DESIGN } from '../../src/render/pixel/backdrop/paintBackdrop';
import { MOTIFS } from '../../src/render/pixel/backdrop/motifs';
import { arcPts, curve, horizon, ribbon } from '../../src/render/pixel/backdrop/shapes';

const BAYER_LEVELS = 16;
const BAYER_SIDE = 4;

describe('backdrop geometry', () => {
  it('keeps both flanks outside the calm board area', () => {
    expect(FLANK_WIDTH).toBeLessThanOrEqual(CLEAR.x0);
    expect(DESIGN.width - FLANK_WIDTH).toBeGreaterThanOrEqual(CLEAR.x1);
  });

  it('puts the light above the board and the waterline below its top', () => {
    expect(LIGHT.y).toBeLessThan(CLEAR.y0);
    expect(GROUND).toBeGreaterThan(CLEAR.y0);
    expect(GROUND).toBeLessThan(DESIGN.height);
  });

  it('exports the same design size the scene uses', () => {
    expect(PAINT_DESIGN).toEqual(DESIGN);
  });
});

describe('motif painters', () => {
  it('has a far, flank and near painter for every motif', () => {
    expect(Object.keys(MOTIFS).sort()).toEqual(Object.values(Motif).sort());
    for (const motif of Object.values(Motif)) {
      const painter = MOTIFS[motif];
      expect(typeof painter.far).toBe('function');
      expect(typeof painter.flank).toBe('function');
      expect(typeof painter.near).toBe('function');
    }
  });
});

describe('backdrop helpers', () => {
  it('spreads ordered dither thresholds over all 16 levels, strictly inside (0, 1)', () => {
    const levels = new Set<number>();
    for (let y = 0; y < BAYER_SIDE; y++) for (let x = 0; x < BAYER_SIDE; x++) levels.add(bayerLevel(x, y));
    expect(levels.size).toBe(BAYER_LEVELS);
    for (const v of levels) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('builds a skyline that spans the design width from left to right', () => {
    const pts = horizon(paintRng(7), GROUND, 10, 40);
    expect(pts[0]?.[0]).toBe(0);
    expect(pts[pts.length - 1]?.[0]).toBe(DESIGN.width);
    for (let i = 1; i < pts.length; i++) expect(pts[i]?.[0] ?? 0).toBeGreaterThan(pts[i - 1]?.[0] ?? 0);
  });

  it('samples a cubic curve from its first control point to its last', () => {
    const pts = curve([0, 0], [10, 20], [30, 20], [40, 0], 8);
    expect(pts).toHaveLength(9);
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[8]?.[0]).toBeCloseTo(40);
    expect(pts[8]?.[1]).toBeCloseTo(0);
  });

  it('draws a ribbon as two edges, one per side of the path', () => {
    const path = [
      [0, 0],
      [0, 10],
      [0, 20],
    ] as const;
    const outline = ribbon(path.map((p) => [...p] as [number, number]), 4, 2);
    expect(outline).toHaveLength(path.length * 2);
  });

  it('places arc points on the ellipse', () => {
    const pts = arcPts(100, 50, 20, 10, 0, Math.PI, 4);
    for (const [x, y] of pts) {
      const k = ((x - 100) / 20) ** 2 + ((y - 50) / 10) ** 2;
      expect(k).toBeCloseTo(1);
    }
  });
});
