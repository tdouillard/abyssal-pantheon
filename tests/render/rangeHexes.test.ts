// Attack-range math: hex reach on the board grid, the melee floor and the Hadal Trench range cap.
import { describe, expect, it } from 'vitest';
import { BOARD } from '../../src/config/balance';
import { COMBAT } from '../../src/config/combat';
import { RuleKind } from '../../src/core/content/world';
import { hexesInRange, planRange } from '../../src/render/rangeHexes';
import { hexDistance, hexKey } from '../../src/utils/hex';

const GRID = { cols: BOARD.cols, rows: BOARD.totalRows };

describe('hexesInRange', () => {
  it('excludes the origin and keeps every cell within the range', () => {
    const origin = { col: 3, row: 4 };
    const cells = hexesInRange(origin, 2, GRID);
    expect(cells.some((hex) => hexKey(hex) === hexKey(origin))).toBe(false);
    expect(cells.every((hex) => hexDistance(origin, hex) <= 2)).toBe(true);
  });

  it('returns only in-bounds cells', () => {
    const cells = hexesInRange({ col: 0, row: 0 }, 3, GRID);
    expect(cells.every((hex) => hex.col >= 0 && hex.col < GRID.cols && hex.row >= 0 && hex.row < GRID.rows)).toBe(true);
  });

  it('a range of 1 is exactly the six neighbours in the interior', () => {
    expect(hexesInRange({ col: 3, row: 3 }, 1, GRID)).toHaveLength(6);
  });

  it('range 0 reaches nothing', () => {
    expect(hexesInRange({ col: 3, row: 3 }, 0, GRID)).toEqual([]);
  });
});

describe('planRange', () => {
  it('rounds the stat and never goes below melee', () => {
    expect(planRange(0, undefined)).toBe(COMBAT.meleeRange);
    expect(planRange(3.6, undefined)).toBe(4);
  });

  it('caps range under the Hadal Trench rule and leaves it alone otherwise', () => {
    expect(planRange(6, { kind: RuleKind.RangeCap, range: 3 })).toBe(3);
    expect(planRange(2, { kind: RuleKind.RangeCap, range: 3 })).toBe(2);
  });
});
