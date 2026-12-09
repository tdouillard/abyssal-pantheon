// The captain's cabin between fights: a planked wall with an arched window onto the deck, and a desk with the log.
import { t } from '../../i18n';
import { Attr, Cls } from '../classes';
import { h, toggle } from '../dom';
import { cabinWall } from './cabinWall';

export interface CabinHandlers {
  /** The window was clicked: look out at the deck. */
  readonly onWindow: () => void;
  /** The log was clicked: open the captain's log. */
  readonly onLog: () => void;
}

interface DeskProp {
  readonly icon: string;
  /** Position inside the desk box, in percent. */
  readonly x: string;
  readonly y: string;
}

const DESK_PROPS: readonly DeskProp[] = [
  { icon: '🪶', x: '22%', y: '22%' },
  { icon: '🏮', x: '75%', y: '4%' },
  { icon: '🧭', x: '84%', y: '30%' },
];
const CSS_VAR = { x: '--prop-x', y: '--prop-y' } as const;

function propEl(prop: DeskProp): HTMLElement {
  return h('span', { cls: Cls.CabinProp, text: prop.icon, vars: { [CSS_VAR.x]: prop.x, [CSS_VAR.y]: prop.y } });
}

/** The cabin lobby. The view controller shows or hides it and sets its text. */
export class Cabin {
  /** Root element; mount it under the game screen. */
  readonly el: HTMLElement;
  private readonly status = h('div', { cls: Cls.CabinStatus });
  private readonly pin = h('div', { cls: Cls.CabinPin });
  private readonly seal = h('span', { cls: Cls.CabinSeal, text: t('cabin.logNew') });
  /** Disabled while the cabin is away, so gamepad focus skips them. */
  private readonly clickables: HTMLButtonElement[];

  constructor(handlers: CabinHandlers) {
    const windowBtn = h('button', {
      cls: Cls.CabinWindow,
      title: t('cabin.windowTip'),
      attrs: { type: 'button', [Attr.Focus]: '' },
      on: { click: () => handlers.onWindow() },
    });
    const logBtn = h(
      'button',
      { cls: Cls.CabinLog, attrs: { type: 'button', [Attr.Focus]: '' }, on: { click: () => handlers.onLog() } },
      h('h2', { cls: Cls.CabinLogTitle, text: t('cabin.logTitle') }),
      h('span', { cls: Cls.CabinRibbon }),
      this.seal,
    );
    const desk = h('div', { cls: Cls.CabinDesk }, ...DESK_PROPS.map(propEl));
    const frame = h(
      'div',
      { cls: Cls.CabinFrame },
      cabinWall(),
      windowBtn,
      h('div', { cls: [Cls.CabinHint, Cls.CabinHintWindow], text: t('cabin.windowHint') }),
      this.status,
      this.pin,
      desk,
      logBtn,
      h('div', { cls: [Cls.CabinHint, Cls.CabinHintLog], text: t('cabin.logHint') }),
    );
    this.el = h('div', { cls: Cls.Cabin }, frame);
    this.clickables = [windowBtn, logBtn];
  }

  /** Zooms the cabin toward the window and fades it out, so the deck is in view. */
  hide(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.el.contains(active)) active.blur();
    this.setClickable(false);
    this.el.classList.add(Cls.CabinAway);
  }

  /** Zooms the cabin back in from the window. */
  show(): void {
    this.setClickable(true);
    this.el.classList.remove(Cls.CabinAway);
  }

  private setClickable(on: boolean): void {
    for (const button of this.clickables) button.disabled = !on;
  }

  setStatus(text: string): void {
    this.status.textContent = text;
  }

  /** The pinned note on the window frame. `warn` highlights it (no heading chosen yet). */
  setPin(text: string, warn: boolean): void {
    this.pin.textContent = text;
    toggle(this.pin, Cls.CabinPinWarn, warn);
  }

  /** Shows or hides the "new entry" tag on the log. */
  setNewEntry(on: boolean): void {
    toggle(this.seal, Cls.CabinSealOn, on);
  }
}
