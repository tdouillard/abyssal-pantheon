// Tooltip and Modal: the two floating components. Tooltips work on hover, keyboard focus and long-press.
import { Cls } from '../classes';
import { h, replace, type Child } from '../dom';

const OFFSET = 16;
const LONG_PRESS_MS = 450;
/** Minimum gap between the tooltip and the screen edge. */
const EDGE = 4;

/** One shared tooltip element that follows the pointer and avoids the screen edges. */
export class Tooltip {
  private readonly el = h('div', { cls: Cls.Tooltip, attrs: { role: 'tooltip' } });
  private owner: Element | null = null;

  constructor() {
    document.body.append(this.el);
  }

  /** Shows `content()` while the element is hovered, focused or long-pressed. */
  attach(target: HTMLElement, content: () => Child): void {
    let timer = 0;
    const show = (x: number, y: number): void => {
      const body = content();
      if (body === null || body === undefined) return;
      this.owner = target;
      replace(this.el, body);
      this.el.classList.add(Cls.TooltipShow);
      this.place(x, y);
    };
    target.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show(e.clientX, e.clientY));
    target.addEventListener('pointermove', (e) => this.owner === target && this.place(e.clientX, e.clientY));
    target.addEventListener('pointerleave', () => this.hide(target));
    target.addEventListener('focus', () => {
      const rect = target.getBoundingClientRect();
      show(rect.right, rect.top);
    });
    target.addEventListener('blur', () => this.hide(target));
    target.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return this.hide(target);
      timer = window.setTimeout(() => show(e.clientX, e.clientY), LONG_PRESS_MS);
    });
    target.addEventListener('pointerup', () => window.clearTimeout(timer));
  }

  hide(owner?: Element): void {
    if (owner && owner !== this.owner) return;
    this.owner = null;
    this.el.classList.remove(Cls.TooltipShow);
  }

  private place(x: number, y: number): void {
    const rect = this.el.getBoundingClientRect();
    const left = x + OFFSET + rect.width > window.innerWidth ? x - OFFSET - rect.width : x + OFFSET;
    const top = Math.min(window.innerHeight - rect.height - EDGE, Math.max(EDGE, y - rect.height - OFFSET));
    this.el.style.left = `${Math.max(EDGE, left)}px`;
    this.el.style.top = `${top}px`;
  }
}

export interface ModalOptions {
  title: string;
  hero?: HTMLElement;
  body?: Child;
  cards?: HTMLElement[];
  actions?: HTMLElement[];
  /** Lays the actions out in a vertical column (for menus). */
  stackedActions?: boolean;
  /** Shrinks the box to fit small content such as a menu. */
  compact?: boolean;
  /** Called on Escape / gamepad B. Omit for decisions that must be made. */
  onCancel?: () => void;
  /** Extra class on the dialog box, e.g. the captain's log book frame. */
  boxClass?: Cls;
  /** Skips the heading and divider so the body draws its own header; `title` stays the accessible name. */
  untitled?: boolean;
  /** Runs when the modal closes, for listeners it added. */
  onClose?: () => void;
}

export interface ModalHandle {
  readonly el: HTMLElement;
  close(): void;
}

let open: ModalHandle | null = null;

export function openModal(options: ModalOptions): ModalHandle {
  open?.close();
  const base = options.compact ? [Cls.Panel, Cls.Modal, Cls.ModalCompact] : [Cls.Panel, Cls.Modal];
  const titleRow = options.untitled ? [] : [h('h2', { cls: Cls.ModalTitle, text: options.title }), h('div', { cls: Cls.Divider })];
  const named: Record<string, string> = options.untitled ? { 'aria-label': options.title } : {};
  const box = h(
    'div',
    { cls: [...base, options.boxClass], attrs: { role: 'dialog', 'aria-modal': 'true', ...named } },
    ...titleRow,
    options.hero,
    options.body ? h('div', { cls: Cls.ModalBody }, options.body) : null,
    options.cards ? h('div', { cls: Cls.ModalCards }, ...options.cards) : null,
    options.actions ? h('div', { cls: options.stackedActions ? [Cls.ModalActions, Cls.ModalActionsStacked] : Cls.ModalActions }, ...options.actions) : null,
  );
  const backdrop = h('div', { cls: Cls.ModalBackdrop }, box);
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && options.onCancel) options.onCancel();
  };
  const handle: ModalHandle = {
    el: backdrop,
    close() {
      backdrop.remove();
      window.removeEventListener('keydown', onKey);
      options.onClose?.();
      if (open === handle) open = null;
    },
  };
  window.addEventListener('keydown', onKey);
  document.body.append(backdrop);
  open = handle;
  const first = box.querySelector<HTMLElement>('button:not([disabled])');
  first?.focus({ preventScroll: true });
  return handle;
}

export function modalOpen(): boolean {
  return open !== null;
}

export function closeModal(): void {
  open?.close();
}

/** Yes / no confirmation built on the modal. */
export function confirmModal(title: string, body: string, yes: string, no: string, onYes: () => void): void {
  const yesBtn = h('button', { cls: [Cls.Btn, Cls.BtnPrimary], text: yes, attrs: { type: 'button' } });
  const noBtn = h('button', { cls: Cls.Btn, text: no, attrs: { type: 'button' } });
  const modal = openModal({ title, body, actions: [noBtn, yesBtn], onCancel: () => modal.close() });
  yesBtn.addEventListener('click', () => {
    modal.close();
    onYes();
  });
  noBtn.addEventListener('click', () => modal.close());
}
