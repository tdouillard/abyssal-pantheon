// Per-biome zone beds and life-sound profiles; worlds without an override in data/audio.ts use these.
import { LifeKind, type LifeProfile } from '../audio/life';
import { Voice } from '../audio/sounds';
import { pad, type AmbientLayer, type ZoneAmbience } from './audio';
import { BiomeId } from './biomes';

const FADE = 4;

/** A noise bed; extra options add a band-pass, breathing or a filter sweep. */
const noise = (cutoffHz: number, gainDb: number, extra: Partial<AmbientLayer> = {}): AmbientLayer => ({
  voice: Voice.Noise,
  hz: [],
  gainDb,
  cutoffHz,
  ...extra,
});

const bed = (biome: BiomeId, everySeconds: number, hz: number, layers: readonly AmbientLayer[]): ZoneAmbience => ({
  worldId: biome,
  crossfadeSeconds: FADE,
  whale: { everySeconds, hz },
  layers,
});

export const BIOME_AMBIENCE: Readonly<Record<BiomeId, ZoneAmbience>> = {
  [BiomeId.Shallows]: bed(BiomeId.Shallows, 34, 240, [
    noise(1200, -30, { lfoHz: 0.08, sweep: { hz: 0.05, depthHz: 500 } }),
    noise(500, -34, { filter: 'bandpass', q: 0.7, sweep: { hz: 0.03, depthHz: 150 } }),
    pad([110, 165, 220], -36, 0.07),
  ]),
  [BiomeId.Wilds]: bed(BiomeId.Wilds, 28, 210, [
    noise(350, -27, { filter: 'bandpass', q: 1.2, lfoHz: 0.09, sweep: { hz: 0.04, depthHz: 120 } }),
    pad([73.4, 110, 146.8], -32, 0.05),
    noise(900, -38, { lfoHz: 0.2 }),
  ]),
  [BiomeId.Ruins]: bed(BiomeId.Ruins, 24, 190, [
    pad([61.7, 92.5, 123.5], -33, 0.03),
    noise(200, -26, { sweep: { hz: 0.02, depthHz: 60 } }),
    { voice: Voice.Sine, hz: [246.9], gainDb: -42, lfoHz: 0.3 },
  ]),
  [BiomeId.Abyss]: bed(BiomeId.Abyss, 14, 150, [
    pad([41.2, 61.7, 82.4], -30, 0.04),
    noise(180, -24, { filter: 'bandpass', q: 2, sweep: { hz: 0.025, depthHz: 80 } }),
    pad([30.9], -34, 0.02),
  ]),
  [BiomeId.Elemental]: bed(BiomeId.Elemental, 20, 180, [
    noise(260, -25, { lfoHz: 0.2, sweep: { hz: 0.06, depthHz: 90 } }),
    pad([55, 82.4, 110], -31, 0.05),
    noise(2400, -42, { filter: 'bandpass', q: 0.8, lfoHz: 0.1 }),
  ]),
  [BiomeId.Mythic]: bed(BiomeId.Mythic, 26, 200, [
    pad([55, 82.4, 98], -32, 0.04),
    noise(500, -28, { filter: 'bandpass', q: 0.9, sweep: { hz: 0.05, depthHz: 250 } }),
    pad([27.5], -34, 0.03),
  ]),
};

/** Which life sounds each biome plays, and the random gap between them (4 to 10 s on average). */
export const BIOME_LIFE: Readonly<Record<BiomeId, LifeProfile>> = {
  [BiomeId.Shallows]: {
    minSeconds: 5,
    maxSeconds: 9,
    kinds: [LifeKind.Gull, LifeKind.Lapping, LifeKind.Bubbles, LifeKind.DolphinWhistle, LifeKind.DolphinClick],
  },
  [BiomeId.Wilds]: { minSeconds: 4, maxSeconds: 8, kinds: [LifeKind.WreckCreak, LifeKind.Bubbles, LifeKind.DolphinClick, LifeKind.DolphinWhistle] },
  [BiomeId.Ruins]: { minSeconds: 6, maxSeconds: 10, kinds: [LifeKind.StoneGrind, LifeKind.TempleBell, LifeKind.Bubbles] },
  [BiomeId.Abyss]: { minSeconds: 7, maxSeconds: 10, kinds: [LifeKind.DeepGroan, LifeKind.SonarPing, LifeKind.Bubbles] },
  [BiomeId.Elemental]: { minSeconds: 4, maxSeconds: 7, kinds: [LifeKind.LavaRumble, LifeKind.IceCrack, LifeKind.Bubbles] },
  [BiomeId.Mythic]: { minSeconds: 5, maxSeconds: 8, kinds: [LifeKind.Thunder, LifeKind.WindGust, LifeKind.Gull] },
};
