// Invisible DOM cells over the player's half of the canvas board: drop targets, drag sources and tooltips.
import { BOARD } from '../../config/balance';
import { Zone } from '../../core/roster';
import type { Run } from '../../core/run/run';
import { Phase } from '../../core/run/state';
import { hexToScreen, TILT } from '../../render/layout';
import { Attr, Cls } from '../classes';
import type { DragManager } from '../components/drag';
import { onInspect } from '../components/inspect';
import type { AppContext } from '../context';
import { unitTooltip } from '../tooltips';
import { t, text } from '../../i18n';
import { h, replace, toggle } from '../dom';
import { unitBadge } from './dock';
import { DropZone, PayloadKind, type GameCommands, type Payload, type Target } from './types';

const CELL_SCALE = 1.5;
/** Cells reach up over the sprite's body, in hex radii. */
const CELL_LIFT = 0.35;
const CELL_EXTRA_HEIGHT = 0.7;

export class BoardCells {
  readonly el = h('div', { cls: Cls.Overlay });
  private readonly cells: HTMLButtonElement[] = [];

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly drag: DragManager<Payload, Target>,
    commands: Pick<GameCommands, 'inspect' | 'hoverUnit'>,
  ) {
    for (let row = 0; row < BOARD.playerRows; row++) {
      for (let col = 0; col < BOARD.cols; col++) {
        const cell = h('button', { cls: Cls.Cell, attrs: { type: 'button', [Attr.Drop]: DropZone.Board, [Attr.Col]: col, [Attr.Row]: row, [Attr.Focus]: '' } });
        drag.target(cell);
        this.setupSource(cell, col, row);
        ctx.tooltip.attach(cell, () => {
          const slot = this.slotAt(col, row);
          return slot ? unitTooltip(ctx.content, ctx.content.units.get(slot.unit.defId), slot.unit.star, slot.unit.items) : null;
        });
        onInspect(cell, () => {
          const slot = this.slotAt(col, row);
          if (slot) commands.inspect(slot.unit.uid);
        });
        cell.addEventListener('pointerenter', () => commands.hoverUnit(this.slotAt(col, row)?.unit.uid ?? null));
        cell.addEventListener('pointerleave', () => commands.hoverUnit(null));
        this.cells.push(cell);
        this.el.append(cell);
      }
    }
  }

  private slotAt(col: number, row: number): Run['state']['board'][number] | undefined {
    return this.run.state.board.find((slot) => slot.col === col && slot.row === row);
  }

  /** Each cell drags whatever unit stands on it when the drag starts. */
  private setupSource(cell: HTMLButtonElement, col: number, row: number): void {
    const payload = (): Payload | null => {
      const slot = this.slotAt(col, row);
      if (!slot) return null;
      return { kind: PayloadKind.Unit, ref: { zone: Zone.Board, col, row }, uid: slot.unit.uid };
    };
    this.drag.source(cell, payload, () => {
      const slot = this.slotAt(col, row);
      return slot ? unitBadge(this.ctx, slot.unit) : h('div');
    });
  }

  /** Positions cells over the hexes and marks which ones hold units. */
  render(): void {
    const layout = this.ctx.scene.screenLayout;
    const size = layout.radius * CELL_SCALE;
    // During a fight the sprites on the board are the live fight; each cell shows a small chip of the
    // unit planned for it, so the next round's formation can still be rearranged.
    const fighting = this.run.state.phase === Phase.Combat;
    this.cells.forEach((cell) => {
      const col = Number(cell.getAttribute(Attr.Col));
      const row = Number(cell.getAttribute(Attr.Row));
      const point = hexToScreen(layout, { col, row: BOARD.playerRows + row });
      cell.style.left = `${point.x}px`;
      cell.style.top = `${point.y - layout.radius * CELL_LIFT}px`;
      cell.style.width = `${size}px`;
      cell.style.height = `${size * TILT + layout.radius * CELL_EXTRA_HEIGHT}px`;
      const slot = this.slotAt(col, row);
      toggle(cell, Cls.CellOccupied, slot !== undefined);
      replace(cell, fighting && slot ? h('div', { cls: Cls.CellChip, title: t('hud.nextRound') }, unitBadge(this.ctx, slot.unit)) : null);
      cell.setAttribute('aria-label', slot ? t('aria.unit', { name: text.unit(slot.unit.defId), star: slot.unit.star }) : t('aria.boardCell', { col: col + 1, row: row + 1 }));
    });
  }

  /** Highlights where a dragged unit can go. */
  setTargets(active: boolean): void {
    this.cells.forEach((cell) => toggle(cell, Cls.CellTarget, active));
  }
}
