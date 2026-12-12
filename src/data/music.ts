// Music content: instruments, modes, the 16 procedural track arrangements and the cue vocabulary.
import { BiomeId } from './biomes';

export const MusicInstrument = {
  Strings: 'strings',
  Pluck: 'pluck',
  Brass: 'brass',
  Flute: 'flute',
  Choir: 'choir',
  Celesta: 'celesta',
  Contrabass: 'contrabass',
  Reed: 'reed',
  Timpani: 'timpani',
  FrameDrum: 'frameDrum',
  Cymbal: 'cymbal',
} as const;
export type MusicInstrument = (typeof MusicInstrument)[keyof typeof MusicInstrument];

export const MusicRole = {
  Pad: 'pad',
  Bass: 'bass',
  Arp: 'arp',
  Melody: 'melody',
  Counter: 'counter',
  Perc: 'perc',
  Swell: 'swell',
} as const;
export type MusicRole = (typeof MusicRole)[keyof typeof MusicRole];

export const MusicMode = {
  Ionian: 'ionian',
  Lydian: 'lydian',
  Mixolydian: 'mixolydian',
  Dorian: 'dorian',
  Aeolian: 'aeolian',
  Phrygian: 'phrygian',
  HarmonicMinor: 'harmonicMinor',
} as const;
export type MusicMode = (typeof MusicMode)[keyof typeof MusicMode];

/** Seven-note scales as semitone steps from the tonic. */
export const MODE_STEPS: Readonly<Record<MusicMode, readonly number[]>> = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
};

export const MusicMeter = { Common: '4/4', Compound: '6/8' } as const;
export type MusicMeter = (typeof MusicMeter)[keyof typeof MusicMeter];

/** Beats per bar (quarter-note beats) and steps per bar (eighth notes) for each meter. */
export const METER_SHAPE: Readonly<Record<MusicMeter, { readonly beatsPerBar: number; readonly stepsPerBar: number }>> =
  {
    '4/4': { beatsPerBar: 4, stepsPerBar: 8 },
    '6/8': { beatsPerBar: 3, stepsPerBar: 6 },
  };

/** Pattern vocabulary: X is an accent, x a normal hit, . a rest. */
export const PATTERN_SYMBOL = { Accent: 'X', Hit: 'x', Rest: '.' } as const;

/** One layer of a section. The octave shifts the register; the pattern gates hits per eighth note. */
export interface MusicLayer {
  readonly role: MusicRole;
  readonly instrument: MusicInstrument;
  readonly octave: number;
  readonly gainDb: number;
  readonly pattern?: string;
}

/** A section: its bar count, the chord degree per bar (cycled), and its layers. */
export interface MusicSection {
  readonly bars: number;
  readonly progression: readonly number[];
  readonly layers: readonly MusicLayer[];
}

/** A motif step: a scale degree (null for a rest) and its length in quarter-note beats. */
export type MotifStep = readonly [degree: number | null, beats: number];

export const HUB_TRACK_IDS = ['hubShanty', 'hubLantern', 'hubCaptain'] as const;
export type HubTrackId = (typeof HUB_TRACK_IDS)[number];
export const BOSS_TRACK_ID = 'boss' as const;
export type MusicTrackId = `${BiomeId}${'Voyage' | 'Battle'}` | HubTrackId | typeof BOSS_TRACK_ID;

export interface MusicTrack {
  readonly id: MusicTrackId;
  readonly tempo: number;
  readonly meter: MusicMeter;
  readonly rootMidi: number;
  readonly mode: MusicMode;
  readonly seed: number;
  readonly motif: readonly MotifStep[];
  readonly sections: readonly MusicSection[];
}
/** The two tracks of each biome: exploring on the deck and fighting a wave. */
export const BIOME_TRACKS: Readonly<Record<BiomeId, { readonly voyage: MusicTrackId; readonly battle: MusicTrackId }>> =
  {
    [BiomeId.Shallows]: { voyage: 'shallowsVoyage', battle: 'shallowsBattle' },
    [BiomeId.Wilds]: { voyage: 'wildsVoyage', battle: 'wildsBattle' },
    [BiomeId.Ruins]: { voyage: 'ruinsVoyage', battle: 'ruinsBattle' },
    [BiomeId.Abyss]: { voyage: 'abyssVoyage', battle: 'abyssBattle' },
    [BiomeId.Elemental]: { voyage: 'elementalVoyage', battle: 'elementalBattle' },
    [BiomeId.Mythic]: { voyage: 'mythicVoyage', battle: 'mythicBattle' },
  };

export const MusicCueKind = {
  Hub: 'hub',
  Voyage: 'voyage',
  Battle: 'battle',
  Boss: 'boss',
  Silence: 'silence',
} as const;

/** What the game is doing right now; the director turns it into a track. */
export type MusicCue =
  | { readonly kind: typeof MusicCueKind.Hub }
  | { readonly kind: typeof MusicCueKind.Voyage; readonly worldId: string }
  | { readonly kind: typeof MusicCueKind.Battle; readonly worldId: string }
  | { readonly kind: typeof MusicCueKind.Boss; readonly bossId: string }
  | { readonly kind: typeof MusicCueKind.Silence };
