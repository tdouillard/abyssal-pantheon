// Tiny typed DOM builder used by every component, so views stay declarative without a framework.
import type { Cls } from './classes';

export type Child = Node | string | number | null | undefined | false;

export interface Props {
  cls?: ReadonlyArray<Cls | string | false | null | undefined> | Cls;
  text?: string;
  title?: string;
  attrs?: Record<string, string | number>;
  /** CSS custom properties or style values, e.g. { '--trait': '#35C8E0' }. */
  vars?: Record<string, string>;
  on?: Partial<{ [K in keyof HTMLElementEventMap]: (event: HTMLElementEventMap[K]) => void }>;
}

/** Creates an element with classes, attributes, listeners and children. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  const classes = typeof props.cls === 'string' ? [props.cls] : (props.cls ?? []);
  for (const cls of classes) if (cls) el.classList.add(cls);
  if (props.text !== undefined) el.textContent = props.text;
  if (props.title !== undefined) el.title = props.title;
  for (const [name, value] of Object.entries(props.attrs ?? {})) el.setAttribute(name, String(value));
  for (const [name, value] of Object.entries(props.vars ?? {})) el.style.setProperty(name, value);
  for (const [name, handler] of Object.entries(props.on ?? {})) el.addEventListener(name, handler as EventListener);
  append(el, ...children);
  return el;
}

export function append(el: Element, ...children: Child[]): void {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === 'number' ? String(child) : child);
  }
}

/** Replaces every child of an element. */
export function replace(el: Element, ...children: Child[]): void {
  el.replaceChildren();
  append(el, ...children);
}

export function toggle(el: Element, cls: Cls, on: boolean): void {
  el.classList.toggle(cls, on);
}

/** Image element for a generated portrait. */
export function img(src: string, cls: Cls, alt: string): HTMLImageElement {
  const el = h('img', { cls, attrs: { alt, draggable: 'false' } });
  el.src = src;
  return el;
}
