// Music engine tuning: mix level, look-ahead, reverb, voice budget and pitch reference.
export const MUSIC = {
  /** Per-track master level into the music bus. */
  trackDb: -14,
  crossfadeSeconds: 2.5,
  /** Notes are scheduled this far ahead of the audio clock. */
  lookaheadSeconds: 0.25,
  startDelaySeconds: 0.05,
  maxVoices: 28,
  reverbSeconds: 3,
  reverbDecay: 3,
  reverbWet: 0.35,
  noiseSeconds: 1,
  semitonesPerOctave: 12,
  a4Midi: 69,
  a4Hz: 440,
  dbPerAmpDecade: 20,
  /** Level of a non-accented pattern hit, relative to an accent. */
  softHitGain: 0.7,
  /** Chance that a repeat of the motif is varied by one scale step. */
  variantChance: 0.5,
  variantShifts: [-1, 1] as readonly number[],
  /** Counter lines play the motif backwards, shifted down this many scale steps. */
  counterShift: -2,
} as const;
