// Life layer: per-world plans, quality counts, the sprite cap, and the pure motion helpers.
import { describe, expect, it } from 'vitest';
import { KELP, LIFE_BOARD, LIFE_BOARD_ALPHA, LIFE_DESIGN, LIFE_SPRITE_CAP } from '../../src/config/life';
import { Quality } from '../../src/config/settings';
import { WorldId as W } from '../../src/data/ids';
import { WORLDS } from '../../src/data/worlds';
import { boardFade, nativeX, nativeY, pulseAlpha, range, scaleFor, swayOffset, wrap } from '../../src/render/life/geometry';
import { lifeSpriteCount, planLife, Silhouette, type LifePlan } from '../../src/render/life/plan';

const QUALITIES = [Quality.Low, Quality.Medium, Quality.High] as const;
const WORLDS_BY_ID = new Map(WORLDS.map((world) => [world.id, world]));

function plan(id: string, quality: Quality = Quality.High, creatures = true): LifePlan {
  const world = WORLDS_BY_ID.get(id);
  if (!world) throw new Error(`unknown world ${id}`);
  return planLife(world, quality, creatures);
}

describe('life plan per world', () => {
  it('gives the sunlit shallows two fish schools, kelp, four rays and caustics', () => {
    const p = plan(W.SunlitShallows);
    expect(p.schools).toHaveLength(2);
    expect(p.kelp).toBeGreaterThan(0);
    expect(p.rays).toBe(4);
    expect(p.caustics).toBeGreaterThan(0);
    expect(p.bubbleColumns).toBe(2);
    expect(p.heatShimmer).toBe(false);
  });

  it('puts heat shimmer and three vent columns in hydrothermal forges, with embers', () => {
    const p = plan(W.HydrothermalForge);
    expect(p.heatShimmer).toBe(true);
    expect(p.bubbleColumns).toBe(3);
    expect(p.embers).toBeGreaterThan(0);
    expect(p.kelp).toBe(0);
  });

  it('gives storm domains rain and lightning and no fish', () => {
    const p = plan(W.StormDomain);
    expect(p.rain).toBeGreaterThan(0);
    expect(p.lightning).toBe(true);
    expect(p.schools).toEqual([]);
  });

  it('adds snow and glints to the frozen abyss, spores to the caverns and ink to the ink sea', () => {
    expect(plan(W.FrozenAbyss).snow).toBeGreaterThan(0);
    expect(plan(W.FrozenAbyss).glints).toBeGreaterThan(0);
    expect(plan(W.BioluminescentCaverns).spores).toBeGreaterThan(0);
    expect(plan(W.InkSea).ink).toBeGreaterThan(0);
  });

  it('puts jellyfish in the jelly and abyss worlds', () => {
    expect(plan(W.TwilightZone).jellies).toBeGreaterThan(0);
    expect(plan(W.MirrorLagoon).jellies).toBeGreaterThan(0);
    expect(plan(W.SunkenRuins).jellies).toBe(0);
  });

  it('gives the other worlds slow motes and none of the named weather', () => {
    const p = plan(W.SunkenRuins);
    expect(p.motes).toBeGreaterThan(0);
    expect(p.embers + p.snow + p.rain + p.spores + p.ink).toBe(0);
    expect(p.lightning).toBe(false);
  });

  it('shows caustics only in shallow (surface) worlds', () => {
    expect(plan(W.TwilightZone).caustics).toBe(0);
    expect(plan(W.SunlitShallows).caustics).toBeGreaterThan(0);
  });

  it('is deterministic for the same world and quality', () => {
    expect(plan(W.KelpMaze)).toEqual(plan(W.KelpMaze));
  });
});

describe('life counts per quality', () => {
  it('keeps only the light rays on low quality', () => {
    const p = plan(W.SunlitShallows, Quality.Low);
    expect(p.rays).toBeGreaterThan(0);
    expect(p.schools).toEqual([]);
    expect(p.kelp).toBe(0);
    expect(p.bubbleColumns).toBe(0);
    expect(p.caustics).toBe(0);
    expect(lifeSpriteCount({ ...p, rays: 0 })).toBe(0);
  });

  it('halves the ambient counts on medium and never exceeds high', () => {
    for (const world of WORLDS) {
      const medium = planLife(world, Quality.Medium, true);
      const high = planLife(world, Quality.High, true);
      expect(lifeSpriteCount(medium)).toBeLessThanOrEqual(lifeSpriteCount(high));
      expect(medium.motes).toBeLessThanOrEqual(high.motes);
    }
  });

  it('disables creatures without the creatures flag but keeps the plants and rays', () => {
    const p = plan(W.TwilightZone, Quality.High, false);
    expect(p.schools).toEqual([]);
    expect(p.jellies).toBe(0);
    expect(p.silhouette).toBeNull();
    expect(plan(W.KelpMaze, Quality.High, false).kelp).toBe(plan(W.KelpMaze).kelp);
    expect(plan(W.SunlitShallows, Quality.High, false).rays).toBe(4);
  });

  it('picks a silhouette that suits the motif when creatures are on', () => {
    expect(plan(W.KelpMaze).silhouette).toBe(Silhouette.Manta);
    expect(plan(W.InkSea).silhouette).toBe(Silhouette.Serpent);
    expect(plan(W.SunkenRuins).silhouette).toBe(Silhouette.Whale);
    const width = plan(W.SunkenRuins).silhouetteWidth;
    expect(width).toBeGreaterThanOrEqual(60);
    expect(width).toBeLessThanOrEqual(120);
  });

  it('keeps every world under the sprite cap at every quality', () => {
    for (const world of WORLDS) {
      for (const quality of QUALITIES) {
        expect(lifeSpriteCount(planLife(world, quality, true))).toBeLessThanOrEqual(LIFE_SPRITE_CAP);
      }
    }
  });

  it('gives fish schools 3 to 12 fish at full density', () => {
    for (const world of WORLDS) {
      for (const size of planLife(world, Quality.High, true).schools) {
        expect(size).toBeGreaterThanOrEqual(3);
        expect(size).toBeLessThanOrEqual(12);
      }
    }
  });
});

describe('sway', () => {
  it('keeps the root of a strand still at every time', () => {
    for (const t of [0, 0.7, 3.2, 99]) expect(swayOffset(t, 1.1, 0)).toBe(0);
  });

  it('stays within the sway amplitude and returns whole pixels', () => {
    for (let segment = 0; segment < KELP.segments; segment++) {
      for (let t = 0; t < 10; t += 0.37) {
        const offset = swayOffset(t, 2.3, segment);
        expect(Math.abs(offset)).toBeLessThanOrEqual(KELP.sway);
        expect(Number.isInteger(offset)).toBe(true);
      }
    }
  });

  it('moves the tip more than the middle of the strand', () => {
    const tipPeak = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(swayOffset(i * 0.05, 0, KELP.segments - 1))));
    const midPeak = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(swayOffset(i * 0.05, 0, KELP.segments / 2))));
    expect(tipPeak).toBeGreaterThan(midPeak);
  });

  it('gives different phases different motion', () => {
    const a = Array.from({ length: 40 }, (_, i) => swayOffset(i * 0.1, 0, KELP.segments - 1));
    const b = Array.from({ length: 40 }, (_, i) => swayOffset(i * 0.1, Math.PI, KELP.segments - 1));
    expect(a).not.toEqual(b);
  });
});

describe('motion and placement helpers', () => {
  it('wraps values into [min, max)', () => {
    expect(wrap(-1, 0, 10)).toBe(9);
    expect(wrap(10, 0, 10)).toBe(0);
    expect(wrap(3, 0, 10)).toBe(3);
  });

  it('fades life inside the board area only', () => {
    const inside = { x: (LIFE_BOARD.left + LIFE_BOARD.right) / 2, y: (LIFE_BOARD.top + LIFE_BOARD.bottom) / 2 };
    expect(boardFade(inside.x, inside.y)).toBe(LIFE_BOARD_ALPHA);
    expect(boardFade(LIFE_BOARD.left - 1, inside.y)).toBe(1);
  });

  it('pulses between a floor and the base alpha, and holds steady without a period', () => {
    expect(pulseAlpha(0.8, 5, 0, 1)).toBe(0.8);
    for (let t = 0; t < 6; t += 0.1) {
      const alpha = pulseAlpha(0.8, t, 3, 0.4);
      expect(alpha).toBeGreaterThan(0);
      expect(alpha).toBeLessThanOrEqual(0.8);
    }
  });

  it('maps the design space onto a native size and snaps to whole pixels', () => {
    const scale = scaleFor(LIFE_DESIGN.width * 2, LIFE_DESIGN.height * 2);
    expect(nativeX(100.4, scale)).toBe(201);
    expect(nativeY(50.2, scale)).toBe(100);
  });

  it('draws values from a random source inside their span', () => {
    let i = 0;
    const rand = () => [0, 0.5, 0.999][i++ % 3] ?? 0;
    expect(range(rand, 10, 20)).toBe(10);
    expect(range(rand, 10, 20)).toBe(15);
  });

  it('keeps the sprite count helper consistent with a hand-made plan', () => {
    const base: LifePlan = { ...plan(W.SunlitShallows), silhouette: null, heatShimmer: false, lightning: false };
    const expected =
      base.schools.reduce((sum, n) => sum + n, 0) +
      base.jellies +
      base.kelp * KELP.segments +
      base.bubbleColumns * base.bubblesPerColumn +
      base.rays +
      base.caustics +
      base.embers +
      base.snow +
      base.glints +
      base.rain +
      base.spores +
      base.ink +
      base.motes;
    expect(lifeSpriteCount(base)).toBe(expected);
  });
});
