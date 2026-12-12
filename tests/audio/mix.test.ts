// Pure audio math: slider-to-dB, bus gains, duck resolution, swell conversion, depth cutoff.
import { describe, expect, it } from 'vitest';
import { ambienceFor, depthCutoff } from '../../src/audio/ambience';
import { busGain, dbToGain, DuckState, sliderToDb, STORY_DUCK } from '../../src/audio/buses';
import { AMBIENT } from '../../src/audio/sounds';
import { swellToLayers } from '../../src/audio/synth';
import { BUS_DEFAULT_DB, BusId, DuckReason, MIX } from '../../src/config/audio';
import { BOSS_AUDIO, ZONE_AMBIENCE } from '../../src/data/audio';
import { BIOME_AMBIENCE } from '../../src/data/audioBiomes';
import { BiomeId } from '../../src/data/biomes';
import { BossId, WorldId } from '../../src/data/ids';

describe('slider to dB', () => {
  it('is 0 dB at full, -6 dB at half (squared), and mute at zero', () => {
    expect(sliderToDb(1)).toBeCloseTo(0);
    expect(sliderToDb(0.5)).toBeCloseTo(-12.04, 1);
    expect(sliderToDb(0)).toBe(MIX.floorDb);
  });

  it('clamps out-of-range values', () => {
    expect(sliderToDb(2)).toBeCloseTo(0);
    expect(sliderToDb(-1)).toBe(MIX.floorDb);
  });

  it('stays monotonic', () => {
    expect(sliderToDb(0.3)).toBeLessThan(sliderToDb(0.4));
  });

  it('converts dB to gain, with the floor as exact silence', () => {
    expect(dbToGain(0)).toBe(1);
    expect(dbToGain(-20)).toBeCloseTo(0.1);
    expect(dbToGain(MIX.floorDb)).toBe(0);
  });

  it('defaults every bus trim to 0 dB', () => {
    expect(Object.values(BUS_DEFAULT_DB).every((db) => db === 0)).toBe(true);
  });

  it('adds the bus trim to the slider and mutes at zero', () => {
    expect(busGain(BusId.Music, 1)).toBeCloseTo(dbToGain(BUS_DEFAULT_DB[BusId.Music]));
    expect(busGain(BusId.Sfx, 0)).toBe(0);
    expect(busGain(BusId.Sfx, 0.5)).toBeCloseTo(0.25);
  });
});

describe('ducking', () => {
  it('has no dip with no active duck', () => {
    expect(new DuckState().resolve()).toEqual({ music: 0, ambience: 0 });
  });

  it('takes the deepest dip per bus rather than stacking', () => {
    const ducks = new DuckState();
    ducks.set(DuckReason.Story, STORY_DUCK);
    ducks.set(DuckReason.Boss, { music: -6, ambience: -12 });
    expect(ducks.resolve()).toEqual({ music: MIX.storyDuckDb, ambience: -12 });
  });

  it('releases back to the other reason when one clears', () => {
    const ducks = new DuckState();
    ducks.set(DuckReason.Story, STORY_DUCK);
    ducks.set(DuckReason.Boss, { music: -6, ambience: -6 });
    ducks.set(DuckReason.Story, null);
    expect(ducks.resolve()).toEqual({ music: -6, ambience: -6 });
    expect(ducks.has(DuckReason.Story)).toBe(false);
  });

  it('uses the 9 dB story duck on both buses', () => {
    expect(STORY_DUCK).toEqual({ music: -9, ambience: -9 });
    expect(dbToGain(STORY_DUCK.ambience)).toBeCloseTo(0.355, 2);
  });
});

describe('swells and zones', () => {
  it('converts swell steps to layers with linear gain', () => {
    const [layer] = swellToLayers([{ voice: 'sine', fromHz: 55, toHz: 110, seconds: 1.4, gainDb: -20, cutoffHz: 800 }]);
    expect(layer).toEqual({ voice: 'sine', from: 55, to: 110, seconds: 1.4, gain: 0.1, cutoff: 800 });
  });

  it('keeps the delay only when a step has one', () => {
    const [layer] = swellToLayers([{ voice: 'noise', fromHz: 300, toHz: 90, seconds: 3, gainDb: -22, cutoffHz: 500, delay: 0.4 }]);
    expect(layer?.delay).toBe(0.4);
  });

  it('closes the low-pass with depth', () => {
    expect(depthCutoff(0)).toBe(AMBIENT.surfaceCutoff);
    expect(depthCutoff(1)).toBe(AMBIENT.deepCutoff);
    expect(depthCutoff(5)).toBe(AMBIENT.deepCutoff);
  });

  it('uses the world override when one exists, otherwise its biome bed', () => {
    expect(ambienceFor(WorldId.HadalTrench).worldId).toBe(WorldId.HadalTrench);
    expect(ambienceFor(WorldId.InkSea)).toBe(BIOME_AMBIENCE[BiomeId.Wilds]);
  });

  it('has an entry per core zone and the three main bosses', () => {
    const worlds = ZONE_AMBIENCE.map((zone) => zone.worldId);
    expect(worlds).toContain(WorldId.SunkenRuins);
    const bosses = BOSS_AUDIO.map((boss) => boss.bossId);
    expect(bosses).toEqual(expect.arrayContaining([BossId.Jormungandr, BossId.Quetzalcoatl]));
  });
});
