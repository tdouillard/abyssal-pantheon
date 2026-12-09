// Player settings with defaults, and the Visual Quality presets they select.

export const Quality = { Low: 'low', Medium: 'medium', High: 'high' } as const;
export type Quality = (typeof Quality)[keyof typeof Quality];

/** Where the unit profile opens: a side panel next to the board, or a centred modal. */
export const ProfileLayout = { Panel: 'panel', Modal: 'modal' } as const;
export type ProfileLayout = (typeof ProfileLayout)[keyof typeof ProfileLayout];

export interface QualityPreset {
  /** Device pixel ratio cap for the canvas. */
  readonly maxResolution: number;
  readonly particles: number;
  readonly postfx: boolean;
  /** Stepped pixel bloom around emissive parts. */
  readonly glows: boolean;
}

export const QUALITY_PRESETS: Record<Quality, QualityPreset> = {
  [Quality.Low]: { maxResolution: 1, particles: 0, postfx: false, glows: false },
  [Quality.Medium]: { maxResolution: 1.5, particles: 40, postfx: true, glows: true },
  [Quality.High]: { maxResolution: 2, particles: 90, postfx: true, glows: true },
};

export interface Settings {
  quality: Quality;
  masterVolume: number;
  musicVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  /** Individual toggles that override the preset (for low-end devices). */
  postfx: boolean;
  particles: boolean;
  impactFlashes: boolean;
  planTimer: boolean;
  profileLayout: ProfileLayout;
  /** Shows story text at once instead of typing it. Reduced motion forces this on. */
  skipTextAnimation: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  quality: Quality.High,
  masterVolume: 0.7,
  musicVolume: 0.5,
  ambienceVolume: 0.7,
  sfxVolume: 0.8,
  postfx: true,
  particles: true,
  impactFlashes: true,
  planTimer: false,
  profileLayout: ProfileLayout.Panel,
  skipTextAnimation: false,
};

/** Story scene pacing: typewriter speed and how many lines the backlog keeps. */
export const STORY_SCENE = { msPerChar: 35, backlogSize: 10 } as const;

/** Seconds per plan phase, the landfall fade, and the speed options during combat. */
export const PACING = {
  planSeconds: 45,
  firstRoundPlanSeconds: 60,
  speeds: [1, 2, 4] as readonly number[],
  resultSeconds: 0,
  landfallSeconds: 2.2,
} as const;
