// Mixer tuning: bus defaults in dB, duck depths and timings. Sliders add 0 dB at full and mute at zero.

export const BusId = { Master: 'master', Music: 'music', Ambience: 'ambience', Sfx: 'sfx', Ui: 'ui' } as const;
export type BusId = (typeof BusId)[keyof typeof BusId];

/**
 * Bus trims in dB. All sit at 0 so the squared slider alone sets level (the compressor on master is
 * the limiter). The old -6 dB music and -2 dB ui trims now live in the slider defaults in settings.ts.
 */
export const BUS_DEFAULT_DB: Record<BusId, number> = {
  [BusId.Master]: 0,
  [BusId.Music]: 0,
  [BusId.Ambience]: 0,
  [BusId.Sfx]: 0,
  [BusId.Ui]: 0,
};

/** Why the music and ambience buses are dipped; the deepest active duck wins. */
export const DuckReason = { Story: 'story', Boss: 'boss' } as const;
export type DuckReason = (typeof DuckReason)[keyof typeof DuckReason];

export const MIX = {
  /** Gain below this counts as silence (-80 dB). */
  floorDb: -80,
  storyDuckDb: -9,
  /** Duck attack and release as setTargetAtTime time constants, in seconds. */
  duckAttackSeconds: 0.15,
  duckReleaseSeconds: 0.8,
  volumeSettleSeconds: 0.05,
  dbPerDecade: 20,
  /** Slider values are squared before the dB conversion. */
  sliderPower: 2,
} as const;
