// Item definition: components carry stats, completed items add a recipe and passives.
import type { ModifierBundle } from './effects';

export interface ItemDef extends ModifierBundle {
  readonly id: string;
  readonly icon: string;
  /** The two component ids for a completed item. Absent on components. */
  readonly recipe?: readonly [string, string];
  /** Counts the holder as one more unit of this trait. */
  readonly emblemTrait?: string;
  /** Never dropped or crafted: granted only by stories. */
  readonly special?: boolean;
}
