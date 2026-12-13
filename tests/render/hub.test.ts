// Pure parts of the hub renderer: hit testing, pointer mapping, reactions and the stage palettes.
import { describe, expect, it } from 'vitest';
import { HUB_PALETTES, moodForStage } from '../../src/render/hub/palette';
import { ReactionClock, REACTION_SECONDS, ReactionKind, reactionFor } from '../../src/render/hub/reactions';
import { CabinHotspot, clientToNative, HubMoodId, hotspotAt, type HotspotRect } from '../../src/render/hub/types';

const spot = (id: CabinHotspot, x: number, y: number, width: number, height: number): HotspotRect => ({ id, x, y, width, height });

/** A canvas stand-in that only answers getBoundingClientRect. */
function canvasAt(left: number, top: number, width: number, height: number): HTMLCanvasElement {
  return { getBoundingClientRect: () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) } as unknown as HTMLCanvasElement;
}

describe('hotspotAt', () => {
  const spots = [spot(CabinHotspot.Window, 0, 0, 100, 100), spot(CabinHotspot.Log, 50, 50, 100, 100)];

  it('returns the topmost hotspot under the point', () => {
    expect(hotspotAt(spots, 60, 60)).toBe(CabinHotspot.Log);
    expect(hotspotAt(spots, 10, 10)).toBe(CabinHotspot.Window);
  });

  it('treats the far edge as outside', () => {
    expect(hotspotAt(spots, 100, 10)).toBeNull();
    expect(hotspotAt(spots, 10, 100)).toBeNull();
  });

  it('returns null on empty ground', () => {
    expect(hotspotAt(spots, 500, 300)).toBeNull();
  });
});

describe('clientToNative', () => {
  it('maps a 16:9 canvas one to one with a 2x scale', () => {
    const point = clientToNative(canvasAt(0, 0, 1280, 720), 100, 40);
    expect(point).toEqual({ x: 50, y: 20 });
  });

  it('honours object-fit cover when the canvas is cropped on the sides', () => {
    // 1000px wide box: scale 2, the 1280px-wide picture is cut 140px each side.
    const point = clientToNative(canvasAt(0, 0, 1000, 720), 0, 0);
    expect(point.x).toBeCloseTo(70);
    expect(point.y).toBeCloseTo(0);
  });

  it('accounts for the canvas offset on the page', () => {
    const point = clientToNative(canvasAt(200, 100, 1280, 720), 300, 140);
    expect(point).toEqual({ x: 50, y: 20 });
  });
});

describe('reactions', () => {
  it('maps a statue to a flare and the titan to a slow open', () => {
    expect(reactionFor(CabinHotspot.StatueKing)).toBe(ReactionKind.Flare);
    expect(reactionFor(CabinHotspot.Titan)).toBe(ReactionKind.Open);
  });

  it('falls back to a pulse for hotspots without a reaction of their own', () => {
    expect(reactionFor(CabinHotspot.Bestiary)).toBe(ReactionKind.Pulse);
  });

  it('reports progress while running and clears when finished', () => {
    const clock = new ReactionClock();
    expect(clock.progress(CabinHotspot.Bottle)).toBeNull();
    clock.start(CabinHotspot.Bottle);
    expect(clock.progress(CabinHotspot.Bottle)).toBe(0);
    clock.tick(REACTION_SECONDS.glint / 2);
    expect(clock.progress(CabinHotspot.Bottle)).toBeCloseTo(0.5);
    clock.tick(REACTION_SECONDS.glint);
    expect(clock.progress(CabinHotspot.Bottle)).toBeNull();
  });

  it('restarts a reaction when it is triggered again', () => {
    const clock = new ReactionClock();
    clock.start(CabinHotspot.Compass);
    clock.tick(REACTION_SECONDS.spin * 0.9);
    clock.start(CabinHotspot.Compass);
    expect(clock.progress(CabinHotspot.Compass)).toBe(0);
  });
});

describe('moods', () => {
  it('maps the run stage to the matching mood', () => {
    expect(moodForStage(0)).toBe(HubMoodId.Dusk);
    expect(moodForStage(1)).toBe(HubMoodId.Abyss);
    expect(moodForStage(2)).toBe(HubMoodId.Storm);
  });

  it('keeps the last mood for later stages and the first for negative input', () => {
    expect(moodForStage(7)).toBe(HubMoodId.Storm);
    expect(moodForStage(-1)).toBe(HubMoodId.Dusk);
  });

  it('gives every mood its own palette', () => {
    expect(HUB_PALETTES[HubMoodId.Dusk]).not.toBe(HUB_PALETTES[HubMoodId.Abyss]);
    expect(HUB_PALETTES[HubMoodId.Abyss].skyTop).not.toBe(HUB_PALETTES[HubMoodId.Storm].skyTop);
  });
});
