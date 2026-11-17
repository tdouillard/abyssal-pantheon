// Player settings with defaults, and the Visual Quality presets they select.

export const Quality = { Low: 'low', Medium: 'medium', High: 'high' } as const;
export type Quality = (typeof Quality)[keyof typeof Quality];

export interface QualityPreset {
  /** Device pixel ratio cap for the canvas. */
  readonly maxResolution: number;
  /** Painted sprite texture resolution. */
  readonly spriteResolution: number;
  readonly brushwork: boolean;
  readonly particles: number;
  readonly postfx: boolean;
  readonly glows: boolean;
  /** Width of generated backdrops (height follows the screen aspect). */
  readonly backdropWidth: number;
}

export const QUALITY_PRESETS: Record<Quality, QualityPreset> = {
  [Quality.Low]: { maxResolution: 1, spriteResolution: 1, brushwork: false, particles: 0, postfx: false, glows: false, backdropWidth: 960 },
  [Quality.Medium]: { maxResolution: 1.5, spriteResolution: 1.5, brushwork: true, particles: 50, postfx: true, glows: true, backdropWidth: 1440 },
  [Quality.High]: { maxResolution: 2, spriteResolution: 2, brushwork: true, particles: 140, postfx: true, glows: true, backdropWidth: 1920 },
};

export interface Settings {
  quality: Quality;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  /** Individual toggles that override the preset (for low-end devices). */
  postfx: boolean;
  particles: boolean;
  impactFlashes: boolean;
  planTimer: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  quality: Quality.High,
  masterVolume: 0.7,
  musicVolume: 0.45,
  sfxVolume: 0.8,
  postfx: true,
  particles: true,
  impactFlashes: true,
  planTimer: true,
};

/** Seconds per plan phase, and the speed options during combat. */
export const PACING = {
  planSeconds: 45,
  firstRoundPlanSeconds: 60,
  speeds: [1, 2, 4] as readonly number[],
  resultSeconds: 0,
} as const;
