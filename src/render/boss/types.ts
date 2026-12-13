// Shared types for the boss arena painters: three canvases (back, body, glow) and the palette every painter draws from.
import type { BossDef } from '../../core/content/wave';

export type Ctx2D = CanvasRenderingContext2D;
/** Three emissive tones: deep edge, mid glow, hot core. */
export type Tones3 = readonly [string, string, string];

export interface BossPalette {
  /** Six hide tones, darkest to lightest. */
  readonly body: readonly string[];
  /** Accent used for backlit rim edges. */
  readonly rim: string;
  /** Darkest local colour drawn around each part (never pure black). */
  readonly outline: string;
  /** Emissive ramp for eyes, runes and markings. */
  readonly glow: Tones3;
  /** Backlight halo ramp, dim to bright. */
  readonly halo: Tones3;
  /** Lair gradient stops: top, middle, bottom. */
  readonly lair: readonly [string, string, string];
  /** Fog colour used to push distant shapes back. */
  readonly haze: string;
}

export interface ArenaEnv {
  readonly width: number;
  readonly height: number;
  readonly boss: BossDef;
  readonly palette: BossPalette;
  readonly rng: () => number;
  readonly back: Ctx2D;
  readonly body: Ctx2D;
  readonly glow: Ctx2D;
}

/** One boss's three layers. Each function paints into its own canvas of the env. */
export interface BossPainter {
  readonly back: (env: ArenaEnv) => void;
  readonly body: (env: ArenaEnv) => void;
  readonly glow: (env: ArenaEnv) => void;
  /** Optional per-boss change to the shared palette (for example a cool lair that sets off a warm boss). */
  readonly tune?: (palette: BossPalette) => BossPalette;
}
