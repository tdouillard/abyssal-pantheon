// Sound bank: every effect is a tiny synth recipe, so no audio files need to ship.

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
}

export const SOUND_BANK: Record<Sfx, Layer[]> = {
  [Sfx.Click]: [{ voice: Voice.Triangle, from: 660, to: 520, seconds: 0.05, gain: 0.15, cutoff: 3000 }],
  [Sfx.Buy]: [
    { voice: Voice.Triangle, from: 520, to: 780, seconds: 0.09, gain: 0.2, cutoff: 4000 },
    { voice: Voice.Sine, from: 1040, to: 1040, seconds: 0.12, gain: 0.08, cutoff: 5000, delay: 0.05 },
  ],
  [Sfx.Sell]: [{ voice: Voice.Triangle, from: 700, to: 350, seconds: 0.12, gain: 0.18, cutoff: 3000 }],
  [Sfx.Reroll]: [{ voice: Voice.Noise, from: 2000, to: 600, seconds: 0.22, gain: 0.18, cutoff: 2400 }],
  [Sfx.LevelUp]: [
    { voice: Voice.Triangle, from: 392, to: 392, seconds: 0.12, gain: 0.18, cutoff: 4000 },
    { voice: Voice.Triangle, from: 523, to: 523, seconds: 0.12, gain: 0.18, cutoff: 4000, delay: 0.1 },
    { voice: Voice.Triangle, from: 784, to: 784, seconds: 0.25, gain: 0.18, cutoff: 4000, delay: 0.2 },
  ],
  [Sfx.Merge]: [
    { voice: Voice.Sine, from: 440, to: 880, seconds: 0.3, gain: 0.2, cutoff: 5000 },
    { voice: Voice.Noise, from: 4000, to: 4000, seconds: 0.3, gain: 0.05, cutoff: 6000 },
  ],
  [Sfx.Error]: [{ voice: Voice.Square, from: 180, to: 140, seconds: 0.14, gain: 0.08, cutoff: 900 }],
  [Sfx.Hit]: [{ voice: Voice.Noise, from: 700, to: 250, seconds: 0.06, gain: 0.06, cutoff: 1100 }],
  [Sfx.Crit]: [
    { voice: Voice.Noise, from: 1600, to: 300, seconds: 0.12, gain: 0.2, cutoff: 2600 },
    { voice: Voice.Triangle, from: 220, to: 90, seconds: 0.12, gain: 0.08, cutoff: 900 },
  ],
  [Sfx.Cast]: [{ voice: Voice.Sine, from: 300, to: 900, seconds: 0.25, gain: 0.12, cutoff: 3000 }],
  [Sfx.Death]: [{ voice: Voice.Triangle, from: 200, to: 60, seconds: 0.35, gain: 0.09, cutoff: 600 }],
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
  [Sfx.Victory]: [
    { voice: Voice.Triangle, from: 523, to: 523, seconds: 0.2, gain: 0.2, cutoff: 4000 },
    { voice: Voice.Triangle, from: 659, to: 659, seconds: 0.2, gain: 0.2, cutoff: 4000, delay: 0.15 },
    { voice: Voice.Triangle, from: 784, to: 784, seconds: 0.5, gain: 0.2, cutoff: 4000, delay: 0.3 },
  ],
  [Sfx.Defeat]: [
    { voice: Voice.Triangle, from: 392, to: 370, seconds: 0.3, gain: 0.2, cutoff: 2000 },
    { voice: Voice.Triangle, from: 311, to: 293, seconds: 0.6, gain: 0.2, cutoff: 2000, delay: 0.25 },
  ],
  [Sfx.Story]: [{ voice: Voice.Sine, from: 330, to: 495, seconds: 0.8, gain: 0.12, cutoff: 2000 }],
};

/** Minimum milliseconds between two plays of the same sound, for sounds that fire in bursts. */
export const SFX_GAP_MS: Partial<Record<Sfx, number>> = {
  [Sfx.Hit]: 110,
  [Sfx.Crit]: 80,
  [Sfx.Cast]: 90,
  [Sfx.Death]: 60,
};

/**
 * Ambient bed tuning. The bed is a quiet low pad plus a soft water rumble, both behind a low-pass
 * that closes with depth; whale calls are rare, slow and echoed so they read as distant.
 */
export const AMBIENT = {
  surfaceCutoff: 900,
  deepCutoff: 260,
  rumbleCutoff: 220,
  rumbleGain: 0.05,
  noiseSeconds: 8,
  /** Seconds blended across the loop seam so the noise never clicks. */
  loopFade: 0.5,
  /** Low pad: an open fifth an octave apart, gently detuned. */
  padHz: [55, 82.41, 110] as readonly number[],
  padDetune: 4,
  padGain: 0.018,
  padSwellHz: 0.05,
  whaleEverySeconds: [30, 16] as readonly [surface: number, deep: number],
  whaleSeconds: 4.5,
  whaleGain: 0.03,
  whaleHz: [240, 150] as readonly [surface: number, deep: number],
  whaleVibratoHz: 5,
  whaleVibratoDepth: 6,
  echoSeconds: 0.45,
  echoFeedback: 0.35,
} as const;
