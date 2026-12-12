// Shared types for life actors and the context they are spawned with.
import type { LifeColors } from './colors';
import type { LifeScale } from './geometry';
import type { SpritePool } from './pool';

export type Rand = () => number;

/** Something the life layer advances each frame. */
export interface LifeActor {
  update(dt: number, time: number): void;
}

/** Everything a spawner needs: where sprites live, the scale, a seeded random source and the palette. */
export interface SpawnContext {
  readonly pool: SpritePool;
  readonly scale: LifeScale;
  readonly rand: Rand;
  readonly colors: LifeColors;
  /** Native size of the render texture, in pixels. */
  readonly width: number;
  readonly height: number;
}
