// Mini hex board of the planned team: drag to move or swap, drop off the board or click to remove.
import { BOARD } from '../../config/balance';
import { PLAN, PLANNER_UI } from '../../config/plan';
import type { PlanSlot } from '../../core/plan';
import type { Run } from '../../core/run/run';
import { t, text } from '../../i18n';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Cls, costClass } from '../classes';
import { button } from '../components/basic';
import { onInspect } from '../components/inspect';
import type { AppContext } from '../context';
import { h, img, replace, toggle, type Child } from '../dom';
import { unitTooltip } from '../tooltips';

export interface PlannerBoardHandlers {
  /** The plan changed through this board. */
  changed(): void;
  /** A planned unit was right-clicked or long-pressed. */
  inspect(defId: string): void;
}

interface Spot {
  col: number;
  row: number;
}

interface Drag {
  el: HTMLElement;
  defId: string;
  x: number;
  y: number;
  moved: boolean;
}

interface Geometry {
  w: number;
  h: number;
  rowStep: number;
}

export class PlannerBoard {
  readonly el: HTMLElement;
  private readonly count = h('span', { cls: Cls.PlannerCount });
  private readonly msg = h('span', { cls: Cls.PlannerMsg });
  private readonly hex = h('div', { cls: Cls.PlannerHex });
  private cells: HTMLElement[] = [];
  private drag: Drag | null = null;
  /** Set by a long-press so the release that ends it does not also remove the unit. */
  private inspected = false;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly handlers: PlannerBoardHandlers,
  ) {
    const head = h(
      'div',
      { cls: Cls.PlannerSideHead },
      h('b', { text: t('planner.board') }),
      this.count,
      this.msg,
      button(t('planner.loadTeam'), () => this.loadTeam(), { small: true, title: t('planner.loadTeamHint') }),
      button(t('planner.clear'), () => this.clear(), { small: true }),
    );
    this.el = h('div', {}, head, h('div', { cls: Cls.PlannerFront, text: t('planner.front') }), this.hex);
    this.hex.addEventListener('pointermove', (event) => this.move(event));
    this.hex.addEventListener('pointerup', (event) => this.release(event));
    this.hex.addEventListener('pointercancel', () => this.cancel());
  }

  /** Flashes the "plan full" message after an add was refused. */
  flashFull(): void {
    this.msg.classList.remove(Cls.PlannerMsgHit);
    void this.msg.offsetWidth;
    this.msg.classList.add(Cls.PlannerMsgHit);
  }

  /** Rebuilds the grid of hexes and the portraits on them. */
  render(): void {
    const { plan } = this.run.state;
    const g = this.geometry();
    this.hex.style.width = `${(BOARD.cols + PLANNER_UI.hexOffset) * g.w}px`;
    this.hex.style.height = `${(BOARD.playerRows - 1) * g.rowStep + g.h}px`;
    this.cells = [];
    for (let row = 0; row < BOARD.playerRows; row++) {
      for (let col = 0; col < BOARD.cols; col++) {
        const slot = plan.find((entry) => entry.col === col && entry.row === row);
        this.cells.push(h('div', { cls: Cls.PlannerCell, vars: this.cellVars(col, row, g) }, slot ? this.unit(slot) : null));
      }
    }
    replace(this.hex, ...this.cells);
    const full = plan.length >= PLAN.cap;
    this.count.textContent = t('planner.count', { n: plan.length, cap: PLAN.cap });
    this.msg.textContent = full ? t('planner.full', { n: plan.length, cap: PLAN.cap }) : '';
    toggle(this.msg, Cls.PlannerMsgFull, full);
  }

  private geometry(): Geometry {
    const w = (this.el.clientWidth - PLANNER_UI.boardPad) / (BOARD.cols + PLANNER_UI.hexOffset);
    const h = w * PLANNER_UI.hexAspect;
    return { w, h, rowStep: h * PLANNER_UI.rowStep };
  }

  private cellVars(col: number, row: number, g: Geometry): Record<string, string> {
    return {
      '--x': `${col * g.w + (row % 2) * g.w * PLANNER_UI.hexOffset}px`,
      '--y': `${row * g.rowStep}px`,
      '--w': `${g.w}px`,
      '--h': `${g.h}px`,
    };
  }

  private unit(slot: PlanSlot): HTMLElement {
    const { content } = this.ctx;
    const def = content.units.get(slot.defId);
    const el = h(
      'div',
      { cls: [Cls.PlannerUnit, costClass(def.cost)] },
      h('span', { cls: Cls.PlannerUnitRing }, img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, text.unit(def.id))),
      h('span', { cls: Cls.PlannerDots }, ...def.traits.map((id): Child => h('i', { vars: { background: content.traits.get(id).color } }))),
    );
    el.addEventListener('pointerdown', (event) => this.press(event, el, def.id));
    onInspect(el, () => {
      this.inspected = true;
      this.handlers.inspect(def.id);
    });
    this.ctx.tooltip.attach(el, () => unitTooltip(content, def, 0));
    return el;
  }

  private press(event: PointerEvent, el: HTMLElement, defId: string): void {
    if (event.button !== 0) return;
    this.inspected = false;
    el.setPointerCapture(event.pointerId);
    this.drag = { el, defId, x: event.clientX, y: event.clientY, moved: false };
  }

  private move(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < PLANNER_UI.dragSlop) return;
    drag.moved = true;
    drag.el.classList.add(Cls.PlannerUnitDrag);
    drag.el.style.transform = `translate(${dx}px, ${dy}px)`;
    this.target(this.spotAt(event));
  }

  private release(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    this.drag = null;
    this.target(null);
    if (!drag.moved) {
      if (!this.inspected) this.run.planRemove(drag.defId);
      this.inspected = false;
    } else {
      const spot = this.spotAt(event);
      if (spot) this.run.planMove(drag.defId, spot.col, spot.row);
      else this.run.planRemove(drag.defId);
    }
    this.handlers.changed();
  }

  private cancel(): void {
    this.drag = null;
    this.target(null);
    this.render();
  }

  private loadTeam(): void {
    this.run.planLoadBoard();
    this.handlers.changed();
  }

  private clear(): void {
    this.run.planClear();
    this.handlers.changed();
  }

  /** Highlights the hex under a drag (null clears the highlight). */
  private target(spot: Spot | null): void {
    this.cells.forEach((cell) => cell.classList.remove(Cls.PlannerCellTarget));
    if (spot) this.cells[spot.row * BOARD.cols + spot.col]?.classList.add(Cls.PlannerCellTarget);
  }

  /** The nearest hex to a pointer, or null when the pointer is well off the board. */
  private spotAt(event: PointerEvent): Spot | null {
    const g = this.geometry();
    const box = this.hex.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const margin = PLANNER_UI.dropMargin;
    if (x < -margin || y < -margin || x > box.width + margin || y > box.height + margin) return null;
    let best: Spot = { col: 0, row: 0 };
    let bestDistance = Infinity;
    for (let row = 0; row < BOARD.playerRows; row++) {
      for (let col = 0; col < BOARD.cols; col++) {
        const cx = col * g.w + (row % 2) * g.w * PLANNER_UI.hexOffset + g.w / 2;
        const cy = row * g.rowStep + g.h / 2;
        const distance = (cx - x) ** 2 + (cy - y) ** 2;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { col, row };
        }
      }
    }
    return best;
  }
}
