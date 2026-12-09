// Keyboard shortcuts and gamepad support (Steam Deck): spatial focus navigation plus action buttons.
import { Attr, Cls } from './classes';

export const Action = {
  Reroll: 'reroll',
  BuyXp: 'buyXp',
  Lock: 'lock',
  Fight: 'fight',
  Sell: 'sell',
  Speed: 'speed',
  Tide: 'tide',
  Cancel: 'cancel',
  Inspect: 'inspect',
  Deck: 'deck',
  Cabin: 'cabin',
  Log: 'log',
  Buy1: 'buy1',
  Buy2: 'buy2',
  Buy3: 'buy3',
  Buy4: 'buy4',
  Buy5: 'buy5',
} as const;
export type Action = (typeof Action)[keyof typeof Action];

/** Shop slot actions in slot order. */
export const SHOP_ACTIONS: readonly Action[] = [Action.Buy1, Action.Buy2, Action.Buy3, Action.Buy4, Action.Buy5];

const KEYS: Record<string, Action> = {
  d: Action.Reroll,
  f: Action.BuyXp,
  l: Action.Lock,
  ' ': Action.Fight,
  e: Action.Sell,
  s: Action.Speed,
  t: Action.Tide,
  Escape: Action.Cancel,
  i: Action.Inspect,
  b: Action.Deck,
  c: Action.Cabin,
  j: Action.Log,
  '1': Action.Buy1,
  '2': Action.Buy2,
  '3': Action.Buy3,
  '4': Action.Buy4,
  '5': Action.Buy5,
};

/** Standard gamepad mapping indices. */
const PAD = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, select: 8, start: 9, rs: 11, up: 12, down: 13, left: 14, right: 15 } as const;
const PAD_ACTIONS: ReadonlyArray<readonly [number, Action]> = [
  [PAD.b, Action.Cancel],
  [PAD.x, Action.Reroll],
  [PAD.y, Action.BuyXp],
  [PAD.lb, Action.Lock],
  [PAD.rb, Action.Speed],
  [PAD.start, Action.Fight],
  [PAD.select, Action.Tide],
  [PAD.rs, Action.Inspect],
];
const STICK_DEADZONE = 0.55;
const REPEAT_MS = 180;

type Direction = 'up' | 'down' | 'left' | 'right';

/** Keeps only candidates inside the topmost modal; with no modal open, all candidates stay. */
export function limitToModal<T extends Node>(candidates: readonly T[], topModal: Node | null): T[] {
  return topModal ? candidates.filter((el) => topModal.contains(el)) : [...candidates];
}

/** Moves keyboard focus to the nearest focusable element in a direction. */
export function moveFocus(direction: Direction): void {
  const modals = document.querySelectorAll<HTMLElement>(`.${Cls.ModalBackdrop}`);
  const visible = [...document.querySelectorAll<HTMLElement>(`[${Attr.Focus}]`)].filter((el) => el.offsetParent !== null && !(el as HTMLButtonElement).disabled);
  const candidates = limitToModal(visible, modals[modals.length - 1] ?? null);
  const current = document.activeElement instanceof HTMLElement && candidates.includes(document.activeElement) ? document.activeElement : null;
  if (!current) return candidates[0]?.focus();
  const from = current.getBoundingClientRect();
  const cx = from.left + from.width / 2;
  const cy = from.top + from.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of candidates) {
    if (el === current) continue;
    const rect = el.getBoundingClientRect();
    const dx = rect.left + rect.width / 2 - cx;
    const dy = rect.top + rect.height / 2 - cy;
    const along = direction === 'left' ? -dx : direction === 'right' ? dx : direction === 'up' ? -dy : dy;
    const across = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (along <= 1) continue;
    const score = along + across * 2;
    if (score < bestScore) {
      best = el;
      bestScore = score;
    }
  }
  best?.focus();
}

/** Routes keys and pad buttons to actions. Call `poll()` every frame for gamepads. */
export class Input {
  private handler: ((action: Action) => void) | null = null;
  private held = new Set<number>();
  private nextRepeat = 0;

  constructor() {
    window.addEventListener('keydown', (event) => {
      if (event.target instanceof HTMLInputElement) return;
      const action = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (!action || !this.handler) return;
      // Space and Enter on a focused button should press the button, not start the fight.
      if (action === Action.Fight && document.activeElement instanceof HTMLButtonElement) return;
      event.preventDefault();
      this.handler(action);
    });
  }

  /** Sets the active screen's handler (null to ignore input). */
  bind(handler: ((action: Action) => void) | null): void {
    this.handler = handler;
  }

  poll(): void {
    const pad = navigator.getGamepads?.().find((entry) => entry?.connected);
    if (!pad) return;
    const pressed = (index: number): boolean => Boolean(pad.buttons[index]?.pressed);
    const edge = (index: number): boolean => {
      const down = pressed(index);
      const fresh = down && !this.held.has(index);
      if (down) this.held.add(index);
      else this.held.delete(index);
      return fresh;
    };
    if (edge(PAD.a) && document.activeElement instanceof HTMLElement) document.activeElement.click();
    for (const [button, action] of PAD_ACTIONS) if (edge(button)) this.handler?.(action);
    this.navigate(pad, pressed);
  }

  private navigate(pad: Gamepad, pressed: (index: number) => boolean): void {
    const [x = 0, y = 0] = pad.axes;
    const direction: Direction | null =
      pressed(PAD.up) || y < -STICK_DEADZONE ? 'up' : pressed(PAD.down) || y > STICK_DEADZONE ? 'down' : pressed(PAD.left) || x < -STICK_DEADZONE ? 'left' : pressed(PAD.right) || x > STICK_DEADZONE ? 'right' : null;
    const now = performance.now();
    if (!direction) {
      this.nextRepeat = 0;
      return;
    }
    if (now < this.nextRepeat) return;
    this.nextRepeat = now + REPEAT_MS;
    moveFocus(direction);
  }
}
