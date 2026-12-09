// Generic building blocks: Button, Panel, Card, ProgressBar, Tabs and Toast.
import { Attr, Cls } from '../classes';
import { h, replace, type Child } from '../dom';

export interface ButtonOptions {
  primary?: boolean;
  small?: boolean;
  disabled?: boolean;
  /** Highlighted as the current choice (toggles). */
  active?: boolean;
  title?: string;
}

export function button(label: Child, onClick: () => void, options: ButtonOptions = {}): HTMLButtonElement {
  const el = h('button', {
    cls: [Cls.Btn, options.primary && Cls.BtnPrimary, options.small && Cls.BtnSmall, options.active && Cls.BtnActive],
    title: options.title,
    attrs: { type: 'button', [Attr.Focus]: '' },
    on: { click: () => onClick() },
  }, label);
  el.disabled = Boolean(options.disabled);
  return el;
}

export function panel(title: string | null, ...children: Child[]): HTMLElement {
  return h('section', { cls: Cls.Panel }, title ? h('h2', { cls: Cls.PanelTitle, text: title }) : null, ...children);
}

export interface CardOptions {
  icon: Child;
  title: string;
  text: Child;
  /** Adds a tier class such as `tier--gold`. */
  tier?: string;
  disabled?: boolean;
  footer?: Child;
  onPick: () => void;
}

/** A pickable choice tile (augments, relics, drift units, story choices). */
export function card(options: CardOptions): HTMLButtonElement {
  const el = h(
    'button',
    {
      cls: [Cls.Card, options.tier ? `${Cls.Tier}${options.tier}` : null, options.disabled && Cls.CardDisabled],
      attrs: { type: 'button', [Attr.Focus]: '' },
      on: { click: () => !options.disabled && options.onPick() },
    },
    h('span', { cls: Cls.CardIcon }, options.icon),
    h('span', { cls: Cls.CardTitle, text: options.title }),
    h('span', { cls: Cls.CardText }, options.text),
    options.footer,
  );
  el.setAttribute('aria-disabled', String(Boolean(options.disabled)));
  return el;
}

export interface ProgressBar {
  readonly el: HTMLElement;
  set(value: number, max: number, label: string): void;
}

export function progressBar(extra?: Cls): ProgressBar {
  const fill = h('div', { cls: Cls.ProgressFill });
  const label = h('span', { cls: Cls.ProgressLabel });
  const el = h('div', { cls: [Cls.Progress, extra] }, fill, label);
  return {
    el,
    set(value, max, text) {
      fill.style.width = `${Math.max(0, Math.min(1, max > 0 ? value / max : 0)) * 100}%`;
      label.textContent = text;
    },
  };
}

export interface Tab<T extends string> {
  id: T;
  label: string;
}

/** Tab strip. Calls `onSelect` with the chosen id and highlights it. */
export function tabs<T extends string>(items: ReadonlyArray<Tab<T>>, active: T, onSelect: (id: T) => void): HTMLElement {
  const strip = h('div', { cls: Cls.Tabs });
  const render = (current: T): void =>
    replace(
      strip,
      ...items.map((item) =>
        h('button', {
          cls: [Cls.Tab, item.id === current && Cls.TabActive],
          text: item.label,
          attrs: { type: 'button', [Attr.Focus]: '' },
          on: {
            click: () => {
              render(item.id);
              onSelect(item.id);
            },
          },
        }),
      ),
    );
  render(active);
  return strip;
}

const TOAST_MS = 1400;

/** Short message near the top of the screen (failed actions). */
export function toast(message: string): void {
  const el = h('div', { cls: Cls.Toast, text: message });
  document.body.append(el);
  window.setTimeout(() => el.remove(), TOAST_MS);
}
