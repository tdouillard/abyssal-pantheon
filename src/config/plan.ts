// Team planner limits and default placement. The plan is a preview of the next board, not a live one.
import { ECONOMY } from './balance';

export const PLAN = {
  /** Planned units allowed: the end-game board cap. */
  cap: ECONOMY.maxLevel,
  /** Row used for an archetype the table does not list. */
  fallbackRow: 1,
  /** Columns filled from the centre outwards. */
  columnOrder: [3, 2, 4, 1, 5, 0, 6] as readonly number[],
} as const;

/** Pointer and layout tuning for the planner's mini board. */
export const PLANNER_UI = {
  /** Pointer travel (px) before a press counts as a drag. */
  dragSlop: 4,
  /** How far outside the board a drop still lands on the nearest hex. */
  dropMargin: 12,
  boardPad: 16,
  /** Vertical distance between hex rows as a share of the hex height. */
  rowStep: 0.75,
  /** Hex height over width for pointy-top hexes. */
  hexAspect: 2 / Math.sqrt(3),
  /** Columns across the board, in hex widths, with the half-hex offset for odd rows. */
  hexOffset: 0.5,
} as const;

/** Default row per archetype: 0 is the front line, the last row the back line. */
export const PLAN_ROW: Readonly<Record<string, number>> = {
  tank: 0,
  bruiser: 0,
  fighter: 1,
  support: 2,
  marksman: 3,
  mage: 3,
};
