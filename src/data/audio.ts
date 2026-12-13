// Typed audio content: zone bed overrides, boss swells and the layer shape. Every value is a synth recipe, no files.
import { Voice } from '../audio/sounds';
import { BossId, WorldId } from './ids';

export interface AmbientLayer {
  readonly voice: Voice;
  /** One oscillator per pitch (ignored for Noise). */
  readonly hz: readonly number[];
  /** Level inside the ambience bus, in dB. */
  readonly gainDb: number;
  /** Filter frequency in Hz; the filter is a low-pass unless `filter` says otherwise. */
  readonly cutoffHz?: number;
  readonly filter?: BiquadFilterType;
  readonly q?: number;
  /** Slow breathing of the gain. */
  readonly lfoHz?: number;
  /** Slow sweep of the filter frequency: LFO rate in Hz and depth in Hz. */
  readonly sweep?: { readonly hz: number; readonly depthHz: number };
}

export interface ZoneAmbience {
  readonly worldId: string;
  readonly layers: readonly AmbientLayer[];
  /** Distant whale call; null for a zone with none. */
  readonly whale: { readonly everySeconds: number; readonly hz: number } | null;
  readonly crossfadeSeconds: number;
}

export interface SwellStep {
  readonly voice: Voice;
  readonly fromHz: number;
  readonly toHz: number;
  readonly seconds: number;
  readonly gainDb: number;
  readonly cutoffHz: number;
  readonly delay?: number;
}

export interface BossAudio {
  readonly bossId: string;
  readonly entrance: readonly SwellStep[];
  /** Played on each phase change. */
  readonly phase: readonly SwellStep[];
  readonly duck: { readonly musicDb: number; readonly ambienceDb: number; readonly holdSeconds: number };
}

const FADE = 4;

/** A soft drone: one detuned sine per pitch, breathing slowly. */
export const pad = (hz: readonly number[], gainDb = -34, lfoHz = 0.05): AmbientLayer => ({ voice: Voice.Sine, hz, gainDb, lfoHz });
/** A low-passed noise bed. */
export const rumble = (cutoffHz: number, gainDb = -26): AmbientLayer => ({ voice: Voice.Noise, hz: [], gainDb, cutoffHz });

/** Hand-tuned beds for single worlds; every other world uses its biome's bed (data/audioBiomes.ts). */
export const ZONE_AMBIENCE: readonly ZoneAmbience[] = [
  { worldId: WorldId.SunlitShallows, crossfadeSeconds: FADE, whale: { everySeconds: 34, hz: 240 }, layers: [pad([110, 165, 220], -36, 0.07), rumble(300, -30)] },
  { worldId: WorldId.KelpMaze, crossfadeSeconds: FADE, whale: { everySeconds: 28, hz: 210 }, layers: [pad([73.4, 110, 146.8]), rumble(240)] },
  { worldId: WorldId.SunkenRuins, crossfadeSeconds: FADE, whale: { everySeconds: 24, hz: 190 }, layers: [pad([61.7, 92.5, 123.5], -33), rumble(200)] },
  { worldId: WorldId.TwilightZone, crossfadeSeconds: FADE, whale: { everySeconds: 20, hz: 170 }, layers: [pad([55, 82.4, 98], -32, 0.04), rumble(180, -25)] },
  {
    worldId: WorldId.HadalTrench,
    crossfadeSeconds: FADE,
    whale: { everySeconds: 14, hz: 150 },
    layers: [pad([41.2, 61.7, 82.4], -30, 0.04), rumble(180, -24)],
  },
];

const entranceSwell = (low: number): SwellStep[] => [
  { voice: Voice.Triangle, fromHz: low, toHz: low * 1.35, seconds: 3, gainDb: -14, cutoffHz: 400 },
  { voice: Voice.Noise, fromHz: 300, toHz: 90, seconds: 3, gainDb: -22, cutoffHz: 500, delay: 0.4 },
];
const phaseSwell = (low: number): SwellStep[] => [{ voice: Voice.Sine, fromHz: low, toHz: low * 2, seconds: 1.4, gainDb: -16, cutoffHz: 800 }];
const DUCK = { musicDb: -6, ambienceDb: -6, holdSeconds: 2.5 };

export const BOSS_AUDIO: readonly BossAudio[] = [
  { bossId: BossId.Jormungandr, entrance: entranceSwell(41), phase: phaseSwell(55), duck: DUCK },
  { bossId: BossId.Quetzalcoatl, entrance: entranceSwell(55), phase: phaseSwell(73), duck: DUCK },
  { bossId: BossId.Kraken, entrance: entranceSwell(36), phase: phaseSwell(49), duck: { ...DUCK, holdSeconds: 3 } },
  { bossId: BossId.Sleeper, entrance: entranceSwell(32), phase: phaseSwell(43), duck: { ...DUCK, holdSeconds: 3.5 } },
  { bossId: BossId.Scylla, entrance: entranceSwell(38), phase: phaseSwell(52), duck: { ...DUCK, holdSeconds: 3 } },
  { bossId: BossId.Leviathan, entrance: entranceSwell(39), phase: phaseSwell(52), duck: DUCK },
  { bossId: BossId.Tiamat, entrance: entranceSwell(58), phase: phaseSwell(77), duck: DUCK },
];
