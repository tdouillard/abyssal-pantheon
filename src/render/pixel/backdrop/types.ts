// Contracts between the backdrop painter and the per-motif painters.
import type { Light, LampPoint, Rand } from './shapes';
import type { ZoneColors } from './zone';

/** What a painter gets: zone colours, the seeded random source, the lamp list and the light in this pass's local space. */
export interface Env {
  readonly z: ZoneColors;
  readonly rand: Rand;
  readonly lamps: LampPoint[];
  readonly light: Light;
}

export type Paint = (ctx: CanvasRenderingContext2D, env: Env) => void;

/** One motif: a distant band, landmark detail for one flank (mirrored to the other) and dark edge silhouettes. */
export interface MotifPainter {
  /** Distant silhouettes across the full width, washed toward the fog colour. */
  readonly far: Paint;
  /** Landmark and mid detail in the left flank (x 0..FLANK_WIDTH), painted mirrored on the right. */
  readonly flank: Paint;
  /** Dark foreground silhouettes in the left edge corners, painted mirrored on the right. */
  readonly near: Paint;
}
