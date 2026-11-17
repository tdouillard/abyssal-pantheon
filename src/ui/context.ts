// Shared services every screen receives, and the screen ids the router knows.
import type { AudioManager } from '../audio/audio';
import type { Settings } from '../config/settings';
import type { Content } from '../core/content';
import type { WorldDef } from '../core/content/world';
import type { MetaProgress } from '../core/meta';
import type { RunState } from '../core/run/state';
import type { PlatformAdapter } from '../platform/platform';
import type { SaveStore } from '../platform/save';
import type { BattleView } from '../render/battleView';
import type { Scene } from '../render/scene';
import type { Tooltip } from './components/overlay';
import type { Input } from './input';

export const ScreenId = {
  Title: 'title',
  Game: 'game',
  Codex: 'codex',
  Settings: 'settings',
  Unlocks: 'unlocks',
  End: 'end',
} as const;
export type ScreenId = (typeof ScreenId)[keyof typeof ScreenId];

/** Arguments a screen can be opened with. */
export interface NavArgs {
  /** Resume this run instead of starting a new one. */
  resume?: RunState;
  /** Finished run shown on the end screen, with pearls earned. */
  ended?: { state: RunState; pearls: number };
  /** Screen to go back to. */
  back?: ScreenId;
}

export interface AppContext {
  readonly content: Content;
  readonly scene: Scene;
  readonly battle: BattleView;
  readonly audio: AudioManager;
  readonly saves: SaveStore;
  readonly platform: PlatformAdapter;
  readonly tooltip: Tooltip;
  readonly input: Input;
  readonly root: HTMLElement;
  meta: MetaProgress;
  settings: Settings;
  navigate(screen: ScreenId, args?: NavArgs): void;
  saveMeta(): void;
  updateSettings(patch: Partial<Settings>): void;
}

/** A mounted screen. `dispose` removes its DOM and listeners. */
export interface Screen {
  dispose(): void;
}

const ZONE_VARS = {
  top: '--zone-top',
  mid: '--zone-mid',
  base: '--zone-base',
  accentA: '--zone-accent-a',
  accentB: '--zone-accent-b',
} as const;

/** Swaps the zone token set so painted UI frames pick up the world's palette. */
export function applyZoneTokens(world: WorldDef): void {
  const style = document.documentElement.style;
  for (const [key, cssVar] of Object.entries(ZONE_VARS) as Array<[keyof typeof ZONE_VARS, string]>) style.setProperty(cssVar, world.palette[key]);
}
