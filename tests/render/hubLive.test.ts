// Pure parts of the hub's live state: the ambient event timeline, the gull flight and the click splashes.
import { describe, expect, it } from 'vitest';
import { AMBIENT_POOL, AMBIENT_SPEC, AmbientScheduler } from '../../src/render/hub/ambient';
import { FLOCK, GullFlock } from '../../src/render/hub/flock';
import { HubLiveState } from '../../src/render/hub/live';
import { GULLS } from '../../src/render/hub/near/layout';
import { makeSplash, SPLASH, splashAlive } from '../../src/render/hub/water/ripples';
import { AmbientKind, CabinHotspot, HubMoodId, GULL_HOTSPOTS, type AmbientEvent } from '../../src/render/hub/types';

const STEP = 1 / 30;
const RUN_SECONDS = 400;

/** Runs a scheduler for `seconds` and returns every frame's active events. */
function simulate(scheduler: AmbientScheduler, seconds: number): AmbientEvent[][] {
  const frames: AmbientEvent[][] = [];
  for (let t = 0; t <= seconds; t += STEP) frames.push([...scheduler.update(t)]);
  return frames;
}

function starts(scheduler: AmbientScheduler, seconds: number): number {
  let count = 0;
  let last: readonly string[] = [];
  for (let t = 0; t <= seconds; t += STEP) {
    const kinds = scheduler.update(t).map((event) => event.kind);
    count += kinds.filter((kind) => !last.includes(kind)).length;
    last = kinds;
  }
  return count;
}

describe('AmbientScheduler', () => {
  it('only shows events from the mood pool, with progress inside 0..1', () => {
    const pool = AMBIENT_POOL[HubMoodId.Abyss];
    const frames = simulate(new AmbientScheduler(7, pool, false, 0), RUN_SECONDS);
    for (const events of frames) {
      for (const event of events) {
        expect(pool).toContain(event.kind);
        expect(event.progress).toBeGreaterThanOrEqual(0);
        expect(event.progress).toBeLessThanOrEqual(1);
      }
    }
  });

  it('never runs two big events at once', () => {
    const frames = simulate(new AmbientScheduler(11, AMBIENT_POOL[HubMoodId.Dusk], false, 0), RUN_SECONDS);
    for (const events of frames) {
      const big = events.filter((event) => AMBIENT_SPEC[event.kind].big);
      expect(big.length).toBeLessThanOrEqual(1);
    }
  });

  it('is deterministic for one seed', () => {
    const a = simulate(new AmbientScheduler(3, AMBIENT_POOL[HubMoodId.Storm], false, 0), 120);
    const b = simulate(new AmbientScheduler(3, AMBIENT_POOL[HubMoodId.Storm], false, 0), 120);
    expect(a).toEqual(b);
  });

  it('starts fewer events when calm (reduced motion)', () => {
    const normal = starts(new AmbientScheduler(5, AMBIENT_POOL[HubMoodId.Dusk], false, 0), RUN_SECONDS);
    const calm = starts(new AmbientScheduler(5, AMBIENT_POOL[HubMoodId.Dusk], true, 0), RUN_SECONDS);
    expect(normal).toBeGreaterThan(calm);
    expect(calm).toBeGreaterThan(0);
  });

  it('spawns only the kinds it is given', () => {
    const scheduler = new AmbientScheduler(9, [AmbientKind.ShootingStar], false, 0);
    const events = simulate(scheduler, 60).flat();
    expect(events.length).toBeGreaterThan(0);
    expect(events.every((event) => event.kind === AmbientKind.ShootingStar)).toBe(true);
  });
});

describe('GullFlock', () => {
  it('takes a perched gull off, then brings it back to the perch', () => {
    const flock = new GullFlock(GULLS, 1);
    flock.take(0, 0);
    expect(flock.perched(0)).toBe(false);
    const away = flock.poses(FLOCK.flySeconds + 1).find((pose) => pose.index === 0);
    expect(away).toBeUndefined();
    const back = flock.poses(FLOCK.awayMax + FLOCK.flySeconds * 2 + 1);
    const gull = back.find((pose) => pose.index === 0);
    expect(gull?.airborne).toBe(false);
    expect(flock.perched(0)).toBe(true);
  });

  it('ignores a second click while the gull is away', () => {
    const flock = new GullFlock(GULLS, 1);
    flock.take(1, 0);
    flock.take(1, 0.5);
    expect(flock.perched(1)).toBe(false);
  });

  it('keeps the other gulls on their perches', () => {
    const flock = new GullFlock(GULLS, 1);
    flock.take(2, 0);
    const others = flock.poses(1).filter((pose) => pose.index !== 2);
    expect(others.every((pose) => !pose.airborne)).toBe(true);
    expect(others.length).toBe(GULLS.length - 1);
  });
});

describe('click splashes', () => {
  it('clamps a click to the water', () => {
    const splash = makeSplash(-40, 9999, 0, 0);
    expect(splash.x).toBeGreaterThanOrEqual(0);
    expect(splash.y).toBeLessThanOrEqual(359);
  });

  it('decides a fish leap from the click serial, not from chance on each frame', () => {
    const first = makeSplash(300, 260, 0, 4);
    const again = makeSplash(300, 260, 0, 4);
    expect(first.jump).toBe(again.jump);
  });

  it('expires after its life', () => {
    const splash = makeSplash(300, 260, 2, 0);
    expect(splashAlive(splash, 2 + SPLASH.life - 0.01)).toBe(true);
    expect(splashAlive(splash, 2 + SPLASH.life)).toBe(false);
  });
});

describe('HubLiveState', () => {
  it('toggles a lamp on each click and leaves the others alone', () => {
    const live = new HubLiveState(false);
    live.react(CabinHotspot.Lamp1);
    const lit = live.snapshot().lampLit;
    expect(lit(1)).toBe(false);
    expect(lit(0)).toBe(true);
    live.react(CabinHotspot.Lamp1);
    expect(live.snapshot().lampLit(1)).toBe(true);
  });

  it('sends the clicked gull away and lists it as a moving hotspot only while perched', () => {
    const live = new HubLiveState(false);
    const id = GULL_HOTSPOTS[0];
    expect(live.dynamicSpots().some((spot) => spot.id === id)).toBe(true);
    live.react(CabinHotspot.Gull0);
    live.advance(FLOCK.flySeconds + 0.5);
    expect(live.dynamicSpots().some((spot) => spot.id === id)).toBe(false);
  });

  it('lists the visitor box only while a visitor waits', () => {
    const live = new HubLiveState(false);
    expect(live.dynamicSpots().some((spot) => spot.id === CabinHotspot.Visitor)).toBe(false);
    live.setVisitor({ tint: 'brass' });
    expect(live.dynamicSpots().some((spot) => spot.id === CabinHotspot.Visitor)).toBe(true);
  });
});
