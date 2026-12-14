// The captain's cabin between fights: the Tidehaven hub fills the screen; its hotspots open the deck, the log or the codex, or speak.
import { CABIN_LOOP } from '../../config/cabin';
import type { Content } from '../../core/content';
import type { CrewContext } from '../../core/run/crewTalk';
import type { StoryVisitor } from '../../core/run/visitors';
import { Sfx } from '../../audio/sounds';
import { t, text } from '../../i18n';
import { createHubArt } from '../../render/hub/hubArt';
import { CabinHotspot, clientToNative, HUB_NATIVE, hotspotAt, type CabinArtApi } from '../../render/hub/types';
import { Cls } from '../classes';
import { modalOpen } from '../components/overlay';
import { h, toggle } from '../dom';
import { CabinHits } from './cabinHits';
import { CabinHint } from './cabinHint';
import { hubMoodOf } from './cabinMood';
import { notePanel, shelfPanel } from './cabinPanels';
import { CabinTalk, type Talker } from './cabinTalk';
import { hubVisitorOf } from './cabinVisitor';
import { CrewBubble, type Anchor } from './crewBubble';

export interface CabinHandlers {
  /** The ship was clicked (or the deck key B pressed): look at the deck. */
  readonly onWindow: () => void;
  /** The captain's hall was clicked (or the log key J pressed): open the captain's log. */
  readonly onLog: () => void;
  /** The chart was clicked (optional). */
  readonly onChart?: () => void;
  /** The bestiary was clicked: open the codex (optional). */
  readonly onCodex?: () => void;
  /** Title of the playing track, or null when the music box is silent (optional). */
  readonly onMusicBox?: () => string | null;
}

export interface CabinDeps {
  readonly content: Content;
  /** Whether speech types out letter by letter (false under the skip setting or reduced motion). */
  readonly animate: () => boolean;
  /** Reduced motion: the hub's ambient events become rarer. */
  readonly calm?: boolean;
  /** Plays a sound effect (the ship's bell). */
  readonly sfx?: (id: Sfx) => void;
  /** Random source for choosing lines; defaults to Math.random. */
  readonly random?: () => number;
}

/** What the cabin shows each time it opens: the run snapshot for crew and mood, the augments on the shelf and the story visitor. */
export interface CabinView {
  readonly crew: CrewContext;
  readonly augments: readonly string[];
  readonly visitor: StoryVisitor | null;
}

const PCT = 100;
const HALF = 2;
const CENTER: Anchor = { x: PCT / HALF, y: PCT / HALF };
const CSS_VAR = { labelX: '--label-x', labelY: '--label-y' } as const;
const CABIN_KEYS = { deck: 'b', log: 'j' } as const;
/** The cabin lobby. The view controller shows or hides it and sets its text. */
export class Cabin {
  /** Root element; mount it under the game screen. */
  readonly el: HTMLElement;
  private readonly art: CabinArtApi;
  private readonly frame: HTMLElement;
  private readonly talk: CabinTalk;
  private readonly bubble: CrewBubble;
  private readonly hits: CabinHits;
  private readonly hint = new CabinHint();
  private readonly status = h('div', { cls: Cls.CabinStatus });
  private readonly pin = h('div', { cls: Cls.CabinPin });
  private readonly seal = h('span', { cls: Cls.CabinSeal, text: t('cabin.logNew') });
  private readonly label = h('div', { cls: Cls.CabinLabel });
  private readonly greeted = new Set<string>();
  private readonly pointAt: { x: number; y: number } = { x: 0, y: 0 };
  private panel: HTMLElement | null = null;
  private augments: readonly string[] = [];
  private visitor: StoryVisitor | null = null;
  private pinText = '';
  private frameId: number | null = null;
  private lastTime: number | null = null;

  constructor(
    private readonly handlers: CabinHandlers,
    private readonly deps: CabinDeps,
  ) {
    this.art = createHubArt(deps.calm ?? false);
    this.art.canvas.classList.add(Cls.CabinArt);
    this.talk = new CabinTalk(deps.content, deps.random ?? Math.random);
    this.frame = h(
      'div',
      { cls: Cls.CabinFrame, on: { pointermove: (event) => this.onPointer(event), pointerdown: (event) => this.remember(event), pointerleave: () => this.showHover(null, null) } },
      this.art.canvas,
    );
    this.bubble = new CrewBubble(this.frame, deps.animate);
    this.hits = new CabinHits(this.frame, this.seal, {
      click: (id) => this.activate(id),
      focus: (id) => this.showHover(id, this.anchorOf(id)),
      blur: () => this.showHover(null, null),
      nameOf: (id) => this.talk.nameOf(id),
      tip: t('cabin.windowTip'),
    });
    this.hits.place(this.art.hotspots);
    this.frame.append(this.label, this.status, this.pin, this.hint.el);
    this.el = h('div', { cls: Cls.Cabin }, this.frame);
  }

  /** Zooms the cabin toward the ship and fades it out, so the deck is in view. Stops the render loop. */
  hide(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.el.contains(active)) active.blur();
    this.closeOverlays();
    this.hits.setClickable(false);
    this.el.classList.add(Cls.CabinAway);
    window.removeEventListener('keydown', this.onKey);
    this.stopLoop();
  }

  /** Zooms the cabin back in from the ship, paints the hub's mood for the run and starts the render loop. */
  show(view: CabinView): void {
    this.talk.setContext(view.crew);
    this.augments = view.augments;
    this.visitor = view.visitor;
    if (view.crew.runStart) this.greeted.clear();
    this.art.setMood(hubMoodOf({ stage: view.crew.zone, beacons: view.crew.chapter, relics: view.augments.length, hull: view.crew.hullFraction }));
    this.art.setVisitor(view.visitor ? hubVisitorOf(view.visitor) : null);
    this.hint.setRunStart(view.crew.runStart);
    this.hits.setClickable(true);
    this.el.classList.remove(Cls.CabinAway);
    this.refreshAlerts();
    this.hits.place(this.art.hotspots);
    window.addEventListener('keydown', this.onKey);
    this.startLoop();
  }

  setStatus(note: string): void {
    this.status.textContent = note;
  }

  /** The pinned note on the frame. `warn` highlights it (no heading chosen yet). */
  setPin(note: string, warn: boolean): void {
    this.pinText = note;
    this.pin.textContent = note;
    toggle(this.pin, Cls.CabinPinWarn, warn);
  }

  /** Shows or hides the "new entry" tag on the log. */
  setNewEntry(on: boolean): void {
    toggle(this.seal, Cls.CabinSealOn, on);
  }

  /** B opens the deck and J the log, unless a modal (the log itself, the codex) already has the screen. */
  private readonly onKey = (event: KeyboardEvent): void => {
    if (modalOpen() || event.repeat) return;
    if (event.key === CABIN_KEYS.deck) this.handlers.onWindow();
    if (event.key === CABIN_KEYS.log) this.handlers.onLog();
  };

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

  /** What a click does besides the ship and the hall: a panel, the chart, the codex, the water, the visitor, or a line of speech. */
  private act(id: CabinHotspot): void {
    switch (id) {
      case CabinHotspot.Chart:
        this.handlers.onChart?.();
        return;
      case CabinHotspot.Bestiary:
        this.handlers.onCodex?.();
        return;
      case CabinHotspot.RelicShelf:
        this.openPanel(shelfPanel(this.deps.content, this.augments, () => this.closeOverlays()));
        return;
      case CabinHotspot.Compass:
        this.openPanel(notePanel(text.crewUi('panel.compass'), this.pinText, () => this.closeOverlays()));
        return;
      case CabinHotspot.Visitor:
        this.greetVisitor();
        return;
      case CabinHotspot.Water:
        this.art.poke(this.pointAt.x, this.pointAt.y);
        break;
      case CabinHotspot.Bell:
        this.deps.sfx?.(Sfx.Bell);
        break;
      default:
        break;
    }
    this.speak(id, this.talkerFor(id));
  }

  /** The story visitor's hook: once said, the visitor's "!" goes out. */
  private greetVisitor(): void {
    if (!this.visitor) return;
    this.greeted.add(this.visitor.storyId);
    this.speak(CabinHotspot.Visitor, this.talk.visitorLine(this.visitor));
  }

  /** Who speaks for a hotspot: a crew member, the cat, an object, the cook at the fire, or the music box. */
  private talkerFor(id: CabinHotspot): Talker | null {
    if (id === CabinHotspot.MusicBox) return { name: this.talk.nameOf(id), speaker: null, line: this.musicLine() };
    return this.talk.objectTalk(id) ?? this.talk.talk(id);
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
    const waiting = this.visitor !== null && !this.greeted.has(this.visitor.storyId);
    this.art.setAlert(CabinHotspot.Visitor, waiting);
  }

  /** Where a hotspot sits in the frame, in percent: the bubble's tail points there. */
  private anchorOf(id: CabinHotspot): Anchor {
    const spot = this.art.hotspots.find((entry) => entry.id === id);
    if (!spot) return CENTER;
    return { x: ((spot.x + spot.width / HALF) / HUB_NATIVE.width) * PCT, y: (spot.y / HUB_NATIVE.height) * PCT };
  }

  /** Remembers where a press landed in the picture, so a click on open water can splash there. */
  private remember(event: PointerEvent): void {
    const point = clientToNative(this.art.canvas, event.clientX, event.clientY);
    this.pointAt.x = point.x;
    this.pointAt.y = point.y;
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

  /** Highlights a hotspot in the art and shows its name near the pointer. */
  private showHover(id: CabinHotspot | null, at: Anchor | null): void {
    this.art.setHover(id);
    toggle(this.el, Cls.CabinHover, id !== null);
    toggle(this.label, Cls.CabinLabelOn, id !== null);
    this.label.textContent = id ? this.talk.nameOf(id) : '';
    if (at) {
      this.label.style.setProperty(CSS_VAR.labelX, `${at.x}%`);
      this.label.style.setProperty(CSS_VAR.labelY, `${at.y}%`);
    }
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

  /** Advances the hub and moves the hit buttons with the actors. */
  private readonly tick = (now: number): void => {
    const elapsed = this.lastTime === null ? 0 : (now - this.lastTime) / CABIN_LOOP.msPerSecond;
    this.lastTime = now;
    this.art.update(Math.min(elapsed, CABIN_LOOP.maxFrameSeconds));
    this.hits.place(this.art.hotspots);
    this.frameId = requestAnimationFrame(this.tick);
  };
}
