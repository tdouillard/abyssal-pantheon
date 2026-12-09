// Drag-and-drop for mouse and touch, plus click-to-select for taps, keyboard and gamepad.
import { Attr, Cls } from '../classes';
import { h } from '../dom';

const DRAG_THRESHOLD = 6;

export interface DragHandlers<TPayload, TTarget> {
  /** Reads the drop target from an element carrying `data-drop`. */
  decodeTarget(el: HTMLElement): TTarget | null;
  onDrop(payload: TPayload, target: TTarget): void;
  onStart?(payload: TPayload): void;
  onEnd?(): void;
  /** Hover feedback while dragging: the target under the pointer and its element. */
  onOver?(target: TTarget | null, el: HTMLElement | null): void;
}

/** Tracks one drag (or one selection) at a time across all registered sources. */
export class DragManager<TPayload, TTarget> {
  private selected: { payload: TPayload; el: HTMLElement } | null = null;
  private dragging = false;

  constructor(private readonly handlers: DragHandlers<TPayload, TTarget>) {}

  get selection(): TPayload | null {
    return this.selected?.payload ?? null;
  }

  clearSelection(): void {
    this.selected?.el.classList.remove(Cls.Selected);
    this.selected = null;
  }

  /**
   * Makes an element draggable. `payload` may be a getter for elements whose content changes
   * (board cells); a null payload means there is nothing to drag right now.
   */
  source(el: HTMLElement, payload: TPayload | (() => TPayload | null), ghost: () => HTMLElement): void {
    const resolve = (): TPayload | null => (typeof payload === 'function' ? (payload as () => TPayload | null)() : payload);
    el.addEventListener('pointerdown', (event) => {
      const current = resolve();
      if (event.button !== 0 || current === null) return;
      event.preventDefault();
      this.track(event, el, current, ghost);
    });
    el.addEventListener('keydown', (event) => {
      const current = resolve();
      if ((event.key === 'Enter' || event.key === ' ') && current !== null) {
        event.preventDefault();
        event.stopPropagation();
        this.click(el, current);
      }
    });
  }

  /** Makes an element a drop target for click-to-select (drag drops find it by `data-drop`). */
  target(el: HTMLElement): void {
    el.addEventListener('click', () => {
      // Sources handle their own clicks in pointerup; skip the click that follows on the same element.
      if (!this.selected || this.dragging || this.selected.el === el) return;
      const target = this.handlers.decodeTarget(el);
      const payload = this.selected.payload;
      this.clearSelection();
      if (target) this.handlers.onDrop(payload, target);
    });
  }

  private click(el: HTMLElement, payload: TPayload): void {
    if (this.selected?.el === el) return this.clearSelection();
    if (this.selected) {
      const target = this.handlers.decodeTarget(el);
      const held = this.selected.payload;
      this.clearSelection();
      if (target) return this.handlers.onDrop(held, target);
    }
    this.selected = { payload, el };
    el.classList.add(Cls.Selected);
  }

  private findTarget(x: number, y: number): { el: HTMLElement; target: TTarget } | null {
    const hit = document.elementFromPoint(x, y);
    const el = hit instanceof HTMLElement ? hit.closest<HTMLElement>(`[${Attr.Drop}]`) : null;
    const target = el ? this.handlers.decodeTarget(el) : null;
    return el && target !== null ? { el, target } : null;
  }

  private track(down: PointerEvent, el: HTMLElement, payload: TPayload, makeGhost: () => HTMLElement): void {
    let ghost: HTMLElement | null = null;
    const move = (event: PointerEvent): void => {
      if (!ghost && Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) < DRAG_THRESHOLD) return;
      if (!ghost) {
        this.clearSelection();
        this.dragging = true;
        ghost = h('div', { cls: Cls.DragGhost }, makeGhost());
        document.body.append(ghost);
        document.body.classList.add(Cls.Dragging);
        this.handlers.onStart?.(payload);
      }
      ghost.style.left = `${event.clientX}px`;
      ghost.style.top = `${event.clientY}px`;
      const over = this.findTarget(event.clientX, event.clientY);
      this.handlers.onOver?.(over?.target ?? null, over?.el ?? null);
    };
    const up = (event: PointerEvent): void => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!ghost) return this.click(el, payload);
      ghost.remove();
      document.body.classList.remove(Cls.Dragging);
      const found = this.findTarget(event.clientX, event.clientY);
      this.handlers.onOver?.(null, null);
      this.handlers.onEnd?.();
      if (found) this.handlers.onDrop(payload, found.target);
      // Let the click event from this pointerup pass before re-enabling click targets.
      window.setTimeout(() => (this.dragging = false));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }
}
