// Soundscape coverage: every biome and world has a bed and life sounds, and sound recipes stay quiet.
import { describe, expect, it } from 'vitest';
import { ambienceFor, lifeFor } from '../../src/audio/ambience';
import { CABIN } from '../../src/audio/cabinAmbience';
import { LIFE_RECIPES, LifeKind } from '../../src/audio/life';
import { SOUND_BANK, Sfx } from '../../src/audio/sounds';
import { BIOME_AMBIENCE, BIOME_LIFE } from '../../src/data/audioBiomes';
import { BiomeId, biomeOf } from '../../src/data/biomes';
import { WorldId } from '../../src/data/ids';

const MAX_LAYER_GAIN = 0.2;
/** The hazard rumble is the loudest effect by design (0.3); nothing in the bank should exceed it. */
const MAX_SFX_GAIN = 0.3;
const MIN_GAP_SECONDS = 4;
const MAX_GAP_SECONDS = 10;

describe('biome recipes', () => {
  it('resolves every biome to a bed and a life profile', () => {
    for (const biome of Object.values(BiomeId)) {
      expect(BIOME_AMBIENCE[biome]?.layers.length).toBeGreaterThan(0);
      expect(BIOME_LIFE[biome]).toBeDefined();
    }
  });

  it('gives every biome three to five life events with gaps averaging 4 to 10 seconds', () => {
    for (const biome of Object.values(BiomeId)) {
      const profile = BIOME_LIFE[biome];
      expect(profile.kinds.length).toBeGreaterThanOrEqual(3);
      expect(profile.kinds.length).toBeLessThanOrEqual(5);
      expect(profile.minSeconds).toBeGreaterThanOrEqual(MIN_GAP_SECONDS);
      expect(profile.maxSeconds).toBeLessThanOrEqual(MAX_GAP_SECONDS);
      expect(profile.minSeconds).toBeLessThan(profile.maxSeconds);
    }
  });

  it('only names life kinds that have a recipe', () => {
    for (const biome of Object.values(BiomeId)) {
      for (const kind of BIOME_LIFE[biome].kinds) expect(LIFE_RECIPES[kind]).toBeDefined();
    }
  });

  it('gives every world a bed and life, through an override or its biome', () => {
    for (const world of Object.values(WorldId)) {
      expect(ambienceFor(world).layers.length).toBeGreaterThan(0);
      expect(lifeFor(world)).toBe(BIOME_LIFE[biomeOf(world)]);
    }
  });
});

describe('life recipes', () => {
  it('produces audible but never loud one-shots', () => {
    for (const kind of Object.values(LifeKind)) {
      const layers = LIFE_RECIPES[kind]();
      expect(layers.length).toBeGreaterThan(0);
      for (const layer of layers) {
        expect(layer.gain).toBeGreaterThan(0);
        expect(layer.gain).toBeLessThanOrEqual(MAX_LAYER_GAIN);
        expect(layer.seconds).toBeGreaterThan(0);
      }
    }
  });
});

describe('cabin mode', () => {
  it('ducks the bed by 12 dB over a 1.5 s fade', () => {
    expect(CABIN.duckDb).toBe(-12);
    expect(CABIN.fadeSeconds).toBe(1.5);
  });
});

describe('sound bank', () => {
  it('has a non-empty, quiet recipe for every effect', () => {
    for (const sfx of Object.values(Sfx)) {
      const layers = SOUND_BANK[sfx];
      expect(layers.length).toBeGreaterThan(0);
      for (const layer of layers) expect(layer.gain).toBeLessThanOrEqual(MAX_SFX_GAIN);
    }
  });
});
