// Attack-range highlight on the plan board: teal for cells in reach, red for enemies inside them.
import { BOARD } from '../config/balance';
import { hexKey, type Hex } from '../utils/hex';
import type { BoardView } from './boardView';
import { toNumber } from './color';
import { hexesInRange, type GridSize } from './rangeHexes';
import { TEAM_COLOR } from './unitArt';

export interface RangeSource {
  readonly uid: number;
  readonly origin: Hex;
  /** Attack range after the world rule. */
  readonly range: number;
}

const GRID: GridSize = { cols: BOARD.cols, rows: BOARD.totalRows };

/** Owns the range highlight: the plan's sources and enemy cells, and which source (if any) is shown. */
export class RangeOverlay {
  private sources = new Map<number, RangeSource>();
  private enemies = new Set<string>();
  private shown: number | null = null;

  constructor(private readonly board: BoardView) {}

  /** Replaces the plan snapshot after a sync; the shown range is redrawn from it. */
  setPlan(sources: readonly RangeSource[], enemyCells: readonly Hex[]): void {
    this.sources = new Map(sources.map((source) => [source.uid, source]));
    this.enemies = new Set(enemyCells.map(hexKey));
    this.render();
  }

  /** Shows the range of one player unit, or clears it with null. */
  show(uid: number | null): void {
    if (uid === this.shown) return;
    this.shown = uid;
    this.render();
  }

  private render(): void {
    const source = this.shown === null ? undefined : this.sources.get(this.shown);
    if (!source) return this.board.setHighlights([]);
    const teal = toNumber(TEAM_COLOR.player);
    const red = toNumber(TEAM_COLOR.enemy);
    const cells = hexesInRange(source.origin, source.range, GRID);
    this.board.setHighlights(cells.map((hex) => ({ hex, color: this.enemies.has(hexKey(hex)) ? red : teal })));
  }
}
