// Sound bank: every effect is a tiny layered synth recipe, so no audio files need to ship.

export const Sfx = {
  Click: 'click',
  Buy: 'buy',
  Sell: 'sell',
  Reroll: 'reroll',
  LevelUp: 'levelUp',
  Merge: 'merge',
  Error: 'error',
  Hit: 'hit',
  Crit: 'crit',
  Cast: 'cast',
  Death: 'death',
  Hazard: 'hazard',
  Phase: 'phase',
  BossSwell: 'bossSwell',
  Tide: 'tide',
  Victory: 'victory',
  Defeat: 'defeat',
  Story: 'story',
  Bell: 'bell',
} as const;
export type Sfx = (typeof Sfx)[keyof typeof Sfx];

export const Voice = { Sine: 'sine', Triangle: 'triangle', Square: 'square', Sawtooth: 'sawtooth', Noise: 'noise' } as const;
export type Voice = (typeof Voice)[keyof typeof Voice];

/** One layer of a sound: a voice gliding between two pitches through a low-pass filter. */
export interface Layer {
  voice: Voice;
  from: number;
  to: number;
  seconds: number;
  gain: number;
  cutoff: number;
  delay?: number;
  /** Seconds to reach full level; slow attacks give brass and swells. */
  attack?: number;
}

/** A fixed-pitch note, optionally delayed within its sound. */
const note = (hz: number, delay: number, seconds: number, gain: number, voice: Voice = Voice.Triangle, cutoff = 4500): Layer => ({
  voice,
  from: hz,
  to: hz,
  seconds,
  gain,
  cutoff,
  delay,
});

/** A sawtooth note with a slow attack, filtered to sound like a brass section. */
const brass = (hz: number, delay: number, seconds: number): Layer => ({
  voice: Voice.Sawtooth,
  from: hz,
  to: hz,
  seconds,
  gain: 0.07,
  cutoff: 1100,
  delay,
  attack: 0.03,
});

/** One short noise crackle of a card leaving the deck. */
const shuffle = (delay: number): Layer => ({ voice: Voice.Noise, from: 3000, to: 1200, seconds: 0.05, gain: 0.12, cutoff: 3500, delay });

export const SOUND_BANK: Record<Sfx, Layer[]> = {
  [Sfx.Bell]: [
    note(1320, 0, 1.2, 0.12, Voice.Sine, 6000),
    note(2640, 0, 0.5, 0.05, Voice.Sine, 7000),
    note(880, 0.01, 0.8, 0.06, Voice.Triangle, 3000),
  ],
  [Sfx.Click]: [
    { voice: Voice.Triangle, from: 1400, to: 1100, seconds: 0.035, gain: 0.14, cutoff: 2600 },
    { voice: Voice.Sine, from: 2800, to: 2400, seconds: 0.02, gain: 0.04, cutoff: 4000 },
  ],
  [Sfx.Buy]: [
    { voice: Voice.Triangle, from: 520, to: 780, seconds: 0.09, gain: 0.16, cutoff: 4000 },
    { voice: Voice.Sine, from: 2100, to: 2100, seconds: 0.1, gain: 0.08, cutoff: 6000, delay: 0.02 },
    { voice: Voice.Sine, from: 2600, to: 2600, seconds: 0.14, gain: 0.07, cutoff: 6000, delay: 0.07 },
  ],
  [Sfx.Sell]: [
    { voice: Voice.Triangle, from: 700, to: 350, seconds: 0.12, gain: 0.16, cutoff: 3000 },
    note(1800, 0.1, 0.08, 0.05, Voice.Sine, 5000),
  ],
  [Sfx.Reroll]: [shuffle(0), shuffle(0.05), shuffle(0.11), shuffle(0.18)],
  [Sfx.LevelUp]: [
    note(523, 0, 0.18, 0.14),
    note(659, 0.1, 0.18, 0.14),
    note(784, 0.2, 0.18, 0.14),
    note(1046, 0.3, 0.5, 0.14),
    note(1046, 0.3, 0.5, 0.05, Voice.Sine, 6000),
  ],
  [Sfx.Merge]: [
    note(523, 0, 0.2, 0.12, Voice.Sine, 5000),
    note(659, 0.06, 0.2, 0.12, Voice.Sine, 5000),
    note(784, 0.12, 0.2, 0.12, Voice.Sine, 5000),
    note(1046, 0.18, 0.35, 0.1, Voice.Sine, 5000),
    { voice: Voice.Noise, from: 4000, to: 4000, seconds: 0.3, gain: 0.05, cutoff: 6000 },
  ],
  [Sfx.Error]: [{ voice: Voice.Square, from: 180, to: 140, seconds: 0.14, gain: 0.08, cutoff: 900 }],
  [Sfx.Hit]: [
    { voice: Voice.Sine, from: 140, to: 55, seconds: 0.14, gain: 0.14, cutoff: 500 },
    { voice: Voice.Noise, from: 900, to: 250, seconds: 0.06, gain: 0.07, cutoff: 1400 },
    note(1200, 0, 0.02, 0.04, Voice.Triangle, 3000),
  ],
  [Sfx.Crit]: [
    { voice: Voice.Noise, from: 1600, to: 300, seconds: 0.12, gain: 0.2, cutoff: 2600 },
    { voice: Voice.Triangle, from: 220, to: 90, seconds: 0.12, gain: 0.08, cutoff: 900 },
    note(1800, 0, 0.35, 0.04, Voice.Sine, 6000),
    note(2700, 0.01, 0.25, 0.02, Voice.Sine, 6000),
  ],
  [Sfx.Cast]: [
    { voice: Voice.Sine, from: 300, to: 900, seconds: 0.25, gain: 0.12, cutoff: 3000 },
    { voice: Voice.Triangle, from: 450, to: 1350, seconds: 0.3, gain: 0.05, cutoff: 4500, delay: 0.03 },
    { voice: Voice.Noise, from: 2000, to: 6000, seconds: 0.2, gain: 0.02, cutoff: 7000 },
  ],
  [Sfx.Death]: [
    { voice: Voice.Triangle, from: 320, to: 70, seconds: 0.4, gain: 0.1, cutoff: 800 },
    { voice: Voice.Noise, from: 900, to: 200, seconds: 0.22, gain: 0.08, cutoff: 1200, delay: 0.05 },
  ],
  [Sfx.Hazard]: [
    { voice: Voice.Noise, from: 400, to: 80, seconds: 0.5, gain: 0.28, cutoff: 900 },
    { voice: Voice.Sine, from: 70, to: 40, seconds: 0.5, gain: 0.3, cutoff: 400 },
  ],
  [Sfx.Phase]: [
    { voice: Voice.Triangle, from: 55, to: 110, seconds: 1.4, gain: 0.16, cutoff: 500 },
    { voice: Voice.Sine, from: 110, to: 220, seconds: 1.4, gain: 0.15, cutoff: 800 },
  ],
  [Sfx.BossSwell]: [
    { voice: Voice.Triangle, from: 41, to: 55, seconds: 3, gain: 0.2, cutoff: 400 },
    { voice: Voice.Sine, from: 82, to: 110, seconds: 3, gain: 0.2, cutoff: 700 },
    { voice: Voice.Noise, from: 300, to: 300, seconds: 3, gain: 0.08, cutoff: 500 },
  ],
  [Sfx.Tide]: [
    { voice: Voice.Noise, from: 300, to: 2000, seconds: 0.9, gain: 0.25, cutoff: 2500 },
    { voice: Voice.Sine, from: 220, to: 660, seconds: 0.9, gain: 0.15, cutoff: 3000 },
  ],
  [Sfx.Victory]: [brass(262, 0, 0.25), brass(330, 0.14, 0.25), brass(392, 0.28, 0.25), brass(523, 0.42, 0.9), note(523, 0.42, 0.9, 0.1, Voice.Triangle, 2500)],
  [Sfx.Defeat]: [
    note(392, 0, 0.3, 0.14, Voice.Triangle, 1800),
    note(349, 0.2, 0.3, 0.14, Voice.Triangle, 1800),
    note(311, 0.4, 0.3, 0.14, Voice.Triangle, 1800),
    note(262, 0.6, 0.7, 0.14, Voice.Triangle, 1800),
    { voice: Voice.Sine, from: 131, to: 110, seconds: 0.9, gain: 0.07, cutoff: 400, delay: 0.6 },
  ],
  [Sfx.Story]: [
    { voice: Voice.Sine, from: 330, to: 495, seconds: 0.8, gain: 0.12, cutoff: 2000 },
    { voice: Voice.Noise, from: 800, to: 3500, seconds: 0.25, gain: 0.05, cutoff: 4000, attack: 0.12 },
    { voice: Voice.Noise, from: 3000, to: 1200, seconds: 0.18, gain: 0.035, cutoff: 3500, delay: 0.12, attack: 0.06 },
  ],
};

/** Sounds routed to the ui bus; everything else is combat or event sfx. */
export const UI_SFX: ReadonlySet<Sfx> = new Set<Sfx>([Sfx.Click, Sfx.Buy, Sfx.Sell, Sfx.Reroll, Sfx.Error, Sfx.LevelUp, Sfx.Story]);

/** Minimum milliseconds between two plays of the same sound, for sounds that fire in bursts. */
export const SFX_GAP_MS: Partial<Record<Sfx, number>> = {
  [Sfx.Hit]: 110,
  [Sfx.Crit]: 80,
  [Sfx.Cast]: 90,
  [Sfx.Death]: 60,
};

/**
 * Ambient tuning shared by every zone (the per-zone layers live in data/audio.ts and data/audioBiomes.ts).
 * The bed sits behind a low-pass that closes with depth; whale calls are slow and echoed so they read as distant.
 */
export const AMBIENT = {
  surfaceCutoff: 900,
  deepCutoff: 260,
  noiseSeconds: 8,
  /** Seconds blended across the loop seam so the noise never clicks. */
  loopFade: 0.5,
  padDetune: 4,
  whaleSeconds: 4.5,
  whaleGain: 0.03,
  whaleVibratoHz: 5,
  whaleVibratoDepth: 6,
  echoSeconds: 0.45,
  echoFeedback: 0.35,
} as const;
