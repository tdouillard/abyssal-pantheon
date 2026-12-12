// The captain's cabin between fights: a pixel-art room with the board in the window, crew and objects to click, and the log on the desk.
import { CABIN_LOOP } from '../../config/cabin';
import type { Content } from '../../core/content';
import type { CrewContext } from '../../core/run/crewTalk';
import { t, text } from '../../i18n';
import type { CrewUiKey } from '../../i18n/en/crew';
import { createCabinArt } from '../../render/cabin/cabinArt';
import { CABIN_NATIVE, CabinHotspot, clientToNative, hotspotAt, type CabinArtApi, type HotspotRect } from '../../render/cabin/types';
import { Attr, Cls } from '../classes';
import { h, toggle, type Child } from '../dom';
import { CabinTalk, type Talker } from './cabinTalk';
import { notePanel, shelfPanel } from './cabinPanels';
import { CrewBubble, type Anchor } from './crewBubble';

export interface CabinHandlers {
  /** The window was clicked: look out at the deck. */
  readonly onWindow: () => void;
  /** The log was clicked: open the captain's log. */
  readonly onLog: () => void;
  /** The chart was clicked (optional). */
  readonly onChart?: () => void;
  /** Title of the playing track, or null when the music box is silent (optional). */
  readonly onMusicBox?: () => string | null;
}

export interface CabinDeps {
  readonly content: Content;
  /** Whether speech types out letter by letter (false under the skip setting or reduced motion). */
  readonly animate: () => boolean;
  /** Random source for choosing lines; defaults to Math.random. */
  readonly random?: () => number;
}

/** What the cabin shows each time it opens. */
export interface CabinView {
  readonly crew: CrewContext;
  readonly augments: readonly string[];
}

const PCT = 100;
const HALF = 2;
const CENTER: Anchor = { x: PCT / HALF, y: PCT / HALF };
const CSS_VAR = { hitX: '--hit-x', hitY: '--hit-y', hitW: '--hit-w', hitH: '--hit-h', labelX: '--label-x', labelY: '--label-y' } as const;
const OBJECT_LINE: Partial<Record<CabinHotspot, CrewUiKey>> = {
  [CabinHotspot.Lantern]: 'object.lantern',
  [CabinHotspot.Bottle]: 'object.bottle',
};

const percent = (value: number, total: number): string => `${(value / total) * PCT}%`;

/** Places a hit button over a native rectangle. The frame is 16:9 like the native picture, so percentages match `object-fit: cover`. */
function hitVars(spot: HotspotRect): Record<string, string> {
  const { width, height } = CABIN_NATIVE;
  return {
    [CSS_VAR.hitX]: percent(spot.x, width),
    [CSS_VAR.hitY]: percent(spot.y, height),
    [CSS_VAR.hitW]: percent(spot.width, width),
    [CSS_VAR.hitH]: percent(spot.height, height),
  };
}

/** The cabin lobby. The view controller shows or hides it and sets its text. */
export class Cabin {
  /** Root element; mount it under the game screen. */
  readonly el: HTMLElement;
  private readonly art: CabinArtApi;
  private readonly frame: HTMLElement;
  private readonly talk: CabinTalk;
  private readonly bubble: CrewBubble;
  private readonly hits: HTMLButtonElement[];
  private readonly status = h('div', { cls: Cls.CabinStatus });
  private readonly pin = h('div', { cls: Cls.CabinPin });
  private readonly seal = h('span', { cls: Cls.CabinSeal, text: t('cabin.logNew') });
  private readonly label = h('div', { cls: Cls.CabinLabel });
  private readonly hintWindow = h('div', { cls: [Cls.CabinHint, Cls.CabinHintWindow], text: t('cabin.windowHint') });
  private readonly hintLog = h('div', { cls: [Cls.CabinHint, Cls.CabinHintLog], text: t('cabin.logHint') });
  private panel: HTMLElement | null = null;
  private augments: readonly string[] = [];
  private pinText = '';
  private frameId: number | null = null;
  private lastTime: number | null = null;

  constructor(
    private readonly handlers: CabinHandlers,
    private readonly deps: CabinDeps,
  ) {
    this.art = createCabinArt();
    this.art.canvas.classList.add(Cls.CabinArt);
    this.talk = new CabinTalk(deps.content, deps.random ?? Math.random);
    this.frame = h('div', { cls: Cls.CabinFrame, on: { pointermove: (event) => this.onPointer(event), pointerleave: () => this.showHover(null, null) } });
    this.bubble = new CrewBubble(this.frame, deps.animate);
    this.hits = this.art.hotspots.map((spot) => this.hitButton(spot));
    this.frame.append(this.art.canvas, ...this.hits, this.hintWindow, this.hintLog, this.label, this.status, this.pin);
    this.el = h('div', { cls: Cls.Cabin }, this.frame);
  }

  /** Zooms the cabin toward the window and fades it out, so the deck is in view. Stops the render loop. */
  hide(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.el.contains(active)) active.blur();
    this.closeOverlays();
    this.setClickable(false);
    this.el.classList.add(Cls.CabinAway);
    this.stopLoop();
  }

  /** Zooms the cabin back in from the window and starts the render loop with the run's crew and relics. */
  show(view: CabinView): void {
    this.talk.setContext(view.crew);
    this.augments = view.augments;
    this.setClickable(true);
    this.el.classList.remove(Cls.CabinAway);
    this.refreshAlerts();
    this.startLoop();
  }

  setStatus(note: string): void {
    this.status.textContent = note;
  }

  /** The pinned note on the window frame. `warn` highlights it (no heading chosen yet). */
  setPin(note: string, warn: boolean): void {
    this.pinText = note;
    this.pin.textContent = note;
    toggle(this.pin, Cls.CabinPinWarn, warn);
  }

  /** Shows or hides the "new entry" tag on the log. */
  setNewEntry(on: boolean): void {
    toggle(this.seal, Cls.CabinSealOn, on);
  }

  private hitButton(spot: HotspotRect): HTMLButtonElement {
    const kids: Child[] = spot.id === CabinHotspot.Log ? [this.seal] : [];
    return h(
      'button',
      {
        cls: [Cls.CabinHit, spot.id === CabinHotspot.Window && Cls.CabinWindow, spot.id === CabinHotspot.Log && Cls.CabinLog],
        title: spot.id === CabinHotspot.Window ? t('cabin.windowTip') : undefined,
        attrs: { type: 'button', 'aria-label': this.talk.nameOf(spot.id), [Attr.Focus]: '' },
        vars: hitVars(spot),
        on: {
          click: () => this.activate(spot.id),
          focus: () => this.showHover(spot.id, this.anchorOf(spot.id)),
          blur: () => this.showHover(null, null),
        },
      },
      ...kids,
    );
  }

  private activate(id: CabinHotspot): void {
    if (id === CabinHotspot.Window) {
      this.handlers.onWindow();
      return;
    }
    if (id === CabinHotspot.Log) {
      this.handlers.onLog();
      return;
    }
    this.closeOverlays();
    this.art.react(id);
    this.act(id);
  }

  /** What a non-window click does: a panel, the chart, or a line of speech. */
  private act(id: CabinHotspot): void {
    switch (id) {
      case CabinHotspot.Chart:
        this.handlers.onChart?.();
        return;
      case CabinHotspot.RelicShelf:
        this.openPanel(shelfPanel(this.deps.content, this.augments, () => this.closeOverlays()));
        return;
      case CabinHotspot.Compass:
        this.openPanel(notePanel(text.crewUi('panel.compass'), this.pinText, () => this.closeOverlays()));
        return;
      default:
        this.speak(id, this.talkerFor(id));
    }
  }

  /** Who speaks for a hotspot: a crew member, the cat, or an object with a line. */
  private talkerFor(id: CabinHotspot): Talker | null {
    if (id === CabinHotspot.MusicBox) return { name: this.talk.nameOf(id), speaker: null, line: this.musicLine() };
    const key = OBJECT_LINE[id];
    if (key) return { name: this.talk.nameOf(id), speaker: null, line: text.crewUi(key) };
    return this.talk.talk(id);
  }

  private musicLine(): string {
    const title = this.handlers.onMusicBox?.() ?? null;
    return title ? text.crewUi('object.musicTrack', { title }) : text.crewUi('object.musicBox');
  }

  private speak(id: CabinHotspot, talker: Talker | null): void {
    if (talker) this.bubble.say({ ...talker, anchor: this.anchorOf(id) });
    this.refreshAlerts();
  }

  private openPanel(el: HTMLElement): void {
    this.closeOverlays();
    this.panel = el;
    this.frame.append(el);
  }

  private closeOverlays(): void {
    this.bubble.close();
    this.panel?.remove();
    this.panel = null;
  }

  private refreshAlerts(): void {
    for (const { hotspot, news } of this.talk.alertState()) this.art.setAlert(hotspot, news);
  }

  private anchorOf(id: CabinHotspot): Anchor {
    const spot = this.art.hotspots.find((entry) => entry.id === id);
    if (!spot) return CENTER;
    return { x: ((spot.x + spot.width / HALF) / CABIN_NATIVE.width) * PCT, y: (spot.y / CABIN_NATIVE.height) * PCT };
  }

  private onPointer(event: PointerEvent): void {
    const point = clientToNative(this.art.canvas, event.clientX, event.clientY);
    const id = hotspotAt(this.art.hotspots, point.x, point.y);
    this.showHover(id, id ? this.pointerAnchor(event) : null);
  }

  private pointerAnchor(event: PointerEvent): Anchor {
    const rect = this.frame.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * PCT, y: ((event.clientY - rect.top) / rect.height) * PCT };
  }

  /** Highlights a hotspot in the art, shows its name near the pointer, and lights the matching hint. */
  private showHover(id: CabinHotspot | null, at: Anchor | null): void {
    this.art.setHover(id);
    toggle(this.el, Cls.CabinHover, id !== null);
    toggle(this.label, Cls.CabinLabelOn, id !== null);
    toggle(this.hintWindow, Cls.CabinHintOn, id === CabinHotspot.Window);
    toggle(this.hintLog, Cls.CabinHintOn, id === CabinHotspot.Log);
    this.label.textContent = id ? this.talk.nameOf(id) : '';
    if (at) {
      this.label.style.setProperty(CSS_VAR.labelX, `${at.x}%`);
      this.label.style.setProperty(CSS_VAR.labelY, `${at.y}%`);
    }
  }

  private setClickable(on: boolean): void {
    for (const hit of this.hits) hit.disabled = !on;
  }

  private startLoop(): void {
    if (this.frameId !== null) return;
    this.lastTime = null;
    this.frameId = requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    this.frameId = null;
  }

  private readonly tick = (now: number): void => {
    const elapsed = this.lastTime === null ? 0 : (now - this.lastTime) / CABIN_LOOP.msPerSecond;
    this.lastTime = now;
    this.art.update(Math.min(elapsed, CABIN_LOOP.maxFrameSeconds));
    this.frameId = requestAnimationFrame(this.tick);
  };
}
