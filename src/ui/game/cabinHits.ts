// Transparent buttons over the hub's hotspots. They follow the art each frame, and only restyle when a rectangle moved.
import { CabinHotspot, HUB_NATIVE, type HotspotRect } from '../../render/hub/types';
import { Attr, Cls } from '../classes';
import { h } from '../dom';

const PCT = 100;
const CSS_VAR = { hitX: '--hit-x', hitY: '--hit-y', hitW: '--hit-w', hitH: '--hit-h' } as const;

/** What a hit button does when used. */
export interface HitHandlers {
  readonly click: (id: CabinHotspot) => void;
  readonly focus: (id: CabinHotspot) => void;
  readonly blur: () => void;
  /** Label for the button's accessible name. */
  readonly nameOf: (id: CabinHotspot) => string;
  /** Tooltip of the ship hit. */
  readonly tip: string;
}

const percent = (value: number, total: number): string => `${(value / total) * PCT}%`;

/** The buttons over the hub. Created on first sight of a hotspot id, then moved and shown or hidden. */
export class CabinHits {
  private readonly buttons = new Map<CabinHotspot, HTMLButtonElement>();
  private readonly boxes = new Map<CabinHotspot, string>();
  private clickable = false;

  /** `frame` receives the buttons; `badge` (the "new entry" tag) sits on the log hit. */
  constructor(
    private readonly frame: HTMLElement,
    private readonly badge: HTMLElement,
    private readonly handlers: HitHandlers,
  ) {}

  /** Places each live hotspot's button and hides the ones no longer in the art. */
  place(spots: readonly HotspotRect[]): void {
    const live = new Set<CabinHotspot>(spots.map((spot) => spot.id));
    for (const spot of spots) this.placeOne(spot);
    for (const [id, hit] of this.buttons) hit.hidden = !live.has(id);
  }

  /** Enables or disables every button (a hidden cabin takes no clicks). */
  setClickable(on: boolean): void {
    this.clickable = on;
    for (const hit of this.buttons.values()) hit.disabled = !on;
  }

  private placeOne(spot: HotspotRect): void {
    const hit = this.buttonFor(spot.id);
    hit.hidden = false;
    const key = `${spot.x},${spot.y},${spot.width},${spot.height}`;
    if (this.boxes.get(spot.id) === key) return;
    this.boxes.set(spot.id, key);
    hit.style.setProperty(CSS_VAR.hitX, percent(spot.x, HUB_NATIVE.width));
    hit.style.setProperty(CSS_VAR.hitY, percent(spot.y, HUB_NATIVE.height));
    hit.style.setProperty(CSS_VAR.hitW, percent(spot.width, HUB_NATIVE.width));
    hit.style.setProperty(CSS_VAR.hitH, percent(spot.height, HUB_NATIVE.height));
  }

  private buttonFor(id: CabinHotspot): HTMLButtonElement {
    const known = this.buttons.get(id);
    if (known) return known;
    const kids = id === CabinHotspot.Log ? [this.badge] : [];
    const hit = h(
      'button',
      {
        cls: [Cls.CabinHit, id === CabinHotspot.Log && Cls.CabinLog],
        title: id === CabinHotspot.Window ? this.handlers.tip : undefined,
        attrs: { type: 'button', 'aria-label': this.handlers.nameOf(id), [Attr.Focus]: '' },
        on: {
          click: () => this.handlers.click(id),
          focus: () => this.handlers.focus(id),
          blur: () => this.handlers.blur(),
        },
      },
      ...kids,
    );
    hit.disabled = !this.clickable;
    this.buttons.set(id, hit);
    this.frame.append(hit);
    return hit;
  }
}
