// Pure range math for the attack-range highlight: which board cells a unit can reach.
import { COMBAT } from '../config/combat';
import { RuleKind, type BoardRule } from '../core/content/world';
import { hexDistance, type Hex } from '../utils/hex';

export interface GridSize {
  readonly cols: number;
  readonly rows: number;
}

/** Attack range after the world rule, matching the sim: melee floor, and the Hadal Trench range cap. */
export function planRange(baseRange: number, rule: BoardRule | undefined): number {
  const range = Math.max(COMBAT.meleeRange, Math.round(baseRange));
  return rule?.kind === RuleKind.RangeCap ? Math.min(range, rule.range) : range;
}

/** Every cell of the grid within `range` steps of `origin`, excluding the origin itself. */
export function hexesInRange(origin: Hex, range: number, grid: GridSize): Hex[] {
  const out: Hex[] = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const hex = { col, row };
      const steps = hexDistance(origin, hex);
      if (steps > 0 && steps <= range) out.push(hex);
    }
  }
  return out;
}
