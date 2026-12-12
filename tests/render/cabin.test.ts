// Cabin renderer geometry: hotspots cover every id inside the canvas, the window opening is transparent, reactions time out.
import { describe, expect, it } from 'vitest';
import { archInside, buildWindowHoles, CAT_RANGE } from '../../src/render/cabin/cabinLayout';
import { catRect, createCat } from '../../src/render/cabin/cat';
import { crewTick, IDLE_FRAMES } from '../../src/render/cabin/crewTick';
import { buildHotspots } from '../../src/render/cabin/hotspots';
import { lanternAngle, lanternRect } from '../../src/render/cabin/lantern';
import { linePoints } from '../../src/render/cabin/pixels';
import { lidOpen } from '../../src/render/cabin/propEffects';
import { ReactionClock, reactionFor, REACTION_SECONDS, ReactionKind } from '../../src/render/cabin/reactions';
import { buildStaticLayer } from '../../src/render/cabin/staticBuild';
import { CABIN_NATIVE, CABIN_WINDOW, CabinHotspot, hotspotAt, type HotspotRect } from '../../src/render/cabin/types';

const W = CABIN_NATIVE.width;
const H = CABIN_NATIVE.height;
const WINDOW_CENTRE = { x: CABIN_WINDOW.x + CABIN_WINDOW.width / 2, y: 130 };

function allHotspots(): HotspotRect[] {
  return buildHotspots({ cat: catRect({ ...createCat(), x: CAT_RANGE.min }), lantern: lanternRect(lanternAngle(0, 1)) });
}

describe('cabin hotspots', () => {
  it('has exactly one hotspot per CabinHotspot id', () => {
    const ids = allHotspots().map((spot) => spot.id);
    expect(new Set(ids)).toEqual(new Set(Object.values(CabinHotspot)));
    expect(ids).toHaveLength(Object.values(CabinHotspot).length);
  });

  it('keeps every hotspot inside the native canvas', () => {
    for (const spot of allHotspots()) {
      expect(spot.width, spot.id).toBeGreaterThan(0);
      expect(spot.height, spot.id).toBeGreaterThan(0);
      expect(spot.x, spot.id).toBeGreaterThanOrEqual(0);
      expect(spot.y, spot.id).toBeGreaterThanOrEqual(0);
      expect(spot.x + spot.width, spot.id).toBeLessThanOrEqual(W);
      expect(spot.y + spot.height, spot.id).toBeLessThanOrEqual(H);
    }
  });

  it('keeps the swaying lantern and the cat inside the canvas at their extremes', () => {
    for (let swing = -0.4; swing <= 0.4; swing += 0.05) {
      const box = lanternRect(swing);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(W);
    }
    for (const x of [CAT_RANGE.min, CAT_RANGE.max]) {
      const box = catRect({ ...createCat(), x });
      expect(box.x + box.width).toBeLessThanOrEqual(W);
    }
  });

  it('resolves clicks to the crew and the window in the right order', () => {
    const spots = allHotspots();
    expect(hotspotAt(spots, WINDOW_CENTRE.x, WINDOW_CENTRE.y)).toBe(CabinHotspot.Window);
    expect(hotspotAt(spots, 108, 230)).toBe(CabinHotspot.FirstMate);
    expect(hotspotAt(spots, 540, 230)).toBe(CabinHotspot.Cook);
    expect(hotspotAt(spots, 616, 230)).toBe(CabinHotspot.Diver);
  });
});

describe('cabin window', () => {
  it('leaves the window centre pixel transparent in the static picture', () => {
    const holes = buildWindowHoles();
    const layer = buildStaticLayer(holes);
    const index = (WINDOW_CENTRE.y * W + WINDOW_CENTRE.x) * 4 + 3;
    expect(holes[WINDOW_CENTRE.y * W + WINDOW_CENTRE.x]).toBe(1);
    expect(layer.data[index]).toBe(0);
  });

  it('keeps the walls around the window opaque', () => {
    const layer = buildStaticLayer(buildWindowHoles());
    expect(layer.data[(60 * W + 20) * 4 + 3]).toBe(255);
    expect(layer.data[(60 * W + 540) * 4 + 3]).toBe(255);
  });

  it('draws the arch with a rounded top rather than square corners', () => {
    expect(archInside(CABIN_WINDOW.x + 1, CABIN_WINDOW.y + 1, 0)).toBe(false);
    expect(archInside(Math.round(WINDOW_CENTRE.x), CABIN_WINDOW.y, 0)).toBe(true);
    expect(archInside(CABIN_WINDOW.x + 4, CABIN_WINDOW.y + 110, 0)).toBe(true);
    expect(archInside(CABIN_WINDOW.x + 4, CABIN_WINDOW.y + 60, 0)).toBe(false);
  });
});

describe('cabin reactions', () => {
  it('maps every hotspot to a reaction kind', () => {
    const kinds = new Set<string>(Object.values(ReactionKind));
    for (const id of Object.values(CabinHotspot)) expect(kinds.has(reactionFor(id))).toBe(true);
  });

  it('plays a reaction over its length and then ends it', () => {
    const clock = new ReactionClock();
    const seconds = REACTION_SECONDS.open;
    clock.start(CabinHotspot.MusicBox);
    expect(clock.progress(CabinHotspot.MusicBox)).toBe(0);
    clock.tick(seconds / 2);
    expect(clock.progress(CabinHotspot.MusicBox)).toBeCloseTo(0.5, 5);
    clock.tick(seconds);
    expect(clock.progress(CabinHotspot.MusicBox)).toBeNull();
  });

  it('opens the music box lid early and closes it again at the end', () => {
    expect(lidOpen(null)).toBe(0);
    expect(lidOpen(0.5)).toBe(1);
    expect(lidOpen(0.99)).toBeLessThan(0.2);
  });
});

describe('cabin helpers', () => {
  it('lists Bresenham points from start to end inclusive', () => {
    const points = linePoints(2, 1, 6, 4);
    expect(points[0]).toEqual([2, 1]);
    expect(points[points.length - 1]).toEqual([6, 4]);
  });

  it('cycles crew idle frames within the idle length and blinks on one frame', () => {
    const frames = new Set<number>();
    let blinks = 0;
    for (let i = 0; i < 40; i++) {
      const tick = crewTick(i / 4, 0);
      frames.add(tick.frame);
      if (tick.blink) blinks++;
      expect(tick.frame).toBeLessThan(IDLE_FRAMES);
    }
    expect(frames.size).toBe(IDLE_FRAMES);
    expect(blinks).toBeGreaterThan(0);
  });
});
