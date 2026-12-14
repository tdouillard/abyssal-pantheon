// Public entry of the hub renderer: composes sky, clouds, colossi, harbour, actors, ambient events and water into one 640x360 canvas.
import { HubActors } from './actors';
import { drawFarEvents, drawFarLife, drawGhostShip, paintClouds, paintColossi, paintSky } from './far';
import { drawHarbourLife, paintHarbour } from './near';
import { LAMP_POSTS } from './near/layout';
import { HubLiveState } from './live';
import { HUB_PALETTES } from './palette';
import { drawWater } from './water';
import {
  CLOUD_STRIP,
  CabinHotspot,
  HUB_LINES,
  HUB_NATIVE,
  HUB_PIECES,
  HubMoodId,
  LAMP_HOTSPOTS,
  hubCanvas,
  type ActorFrame,
  type CabinArtApi,
  type HotspotRect,
  type HubMood,
  type HubVisitor,
} from './types';
import { alertMark, hoverBrackets, outlineSprite } from './overlay';

const HUB_SEED = 1711;
const CLOUD_SPEED = 2.5;
const MAX_STEP = 0.25;
const HULL_BUCKETS = 4;
const LAMP_BOX = { dx: -4, dy: -8, width: 9, height: 12 } as const;

/** The default mood before the run tells the hub where it is. */
export const DEFAULT_MOOD: HubMood = { id: HubMoodId.Dusk, palette: HUB_PALETTES[HubMoodId.Dusk], beacons: 0, relics: 0, hull: 1 };

/** Set pieces that do not move, back to front (later entries win the hit test). The open sea comes first, so everything above it wins. */
const STATIC_SPOTS: readonly HotspotRect[] = [
  { id: CabinHotspot.Water, x: 0, y: HUB_LINES.waterline, width: HUB_NATIVE.width, height: HUB_NATIVE.height - HUB_LINES.waterline },
  { id: CabinHotspot.StatueKing, ...HUB_PIECES.statueKing },
  { id: CabinHotspot.StatueSiren, ...HUB_PIECES.statueSiren },
  { id: CabinHotspot.Serpent, ...HUB_PIECES.serpent },
  { id: CabinHotspot.Lantern, x: 446, y: 162, width: 20, height: 30 },
  { id: CabinHotspot.Window, ...HUB_PIECES.ship },
  { id: CabinHotspot.Bell, ...HUB_PIECES.bell },
  { id: CabinHotspot.Chart, ...HUB_PIECES.tower },
  { id: CabinHotspot.Bestiary, ...HUB_PIECES.bestiary },
  { id: CabinHotspot.Log, ...HUB_PIECES.hall },
  { id: CabinHotspot.Compass, ...HUB_PIECES.weathervane },
  { id: CabinHotspot.RelicShelf, ...HUB_PIECES.shrine },
  { id: CabinHotspot.Bottle, ...HUB_PIECES.bottle },
  { id: CabinHotspot.Titan, ...HUB_PIECES.titanEye },
  { id: CabinHotspot.Campfire, ...HUB_PIECES.campfire },
  ...LAMP_POSTS.map((post, i): HotspotRect => ({ id: LAMP_HOTSPOTS[i] ?? CabinHotspot.Lamp0, x: post.x + LAMP_BOX.dx, y: post.y + LAMP_BOX.dy, width: LAMP_BOX.width, height: LAMP_BOX.height })),
];

/** Hotspots that get no corner brackets when hovered (the open sea is too big to frame). */
const UNFRAMED: ReadonlySet<CabinHotspot> = new Set([CabinHotspot.Water]);

interface Layers {
  readonly sky: HTMLCanvasElement;
  readonly clouds: HTMLCanvasElement;
  readonly colossi: HTMLCanvasElement;
  readonly harbour: HTMLCanvasElement;
}

function moodKey(mood: HubMood): string {
  return [mood.id, mood.beacons, mood.relics, Math.round(mood.hull * HULL_BUCKETS)].join('|');
}

function paintLayers(mood: HubMood): Layers {
  return { sky: paintSky(mood), clouds: paintClouds(mood), colossi: paintColossi(mood), harbour: paintHarbour(mood) };
}

/** Composes the hub each frame. Static layers are repainted only when the mood changes. */
class HubComposer {
  private time = 0;
  private mood: HubMood = DEFAULT_MOOD;
  private key = '';
  private layers: Layers = paintLayers(DEFAULT_MOOD);
  private readonly actors = new HubActors(HUB_SEED);
  private readonly live: HubLiveState;
  private readonly alerts = new Set<CabinHotspot>();
  private readonly upper = hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height);
  private actorFrames: ActorFrame[] = [];
  hover: CabinHotspot | null = null;

  constructor(
    private readonly out: CanvasRenderingContext2D,
    calm: boolean,
  ) {
    this.key = moodKey(DEFAULT_MOOD);
    this.live = new HubLiveState(calm);
  }

  setMood(mood: HubMood): void {
    this.mood = mood;
    this.live.setMood(mood.id);
    const key = moodKey(mood);
    if (key === this.key) return;
    this.key = key;
    this.layers = paintLayers(mood);
  }

  react(id: CabinHotspot): void {
    this.live.react(id);
  }

  setAlert(id: CabinHotspot, on: boolean): void {
    if (on) this.alerts.add(id);
    else this.alerts.delete(id);
  }

  poke(x: number, y: number): void {
    this.live.poke(x, y);
  }

  setVisitor(visitor: HubVisitor | null): void {
    this.live.setVisitor(visitor);
  }

  advance(dt: number): void {
    const step = Math.min(Math.max(dt, 0), MAX_STEP);
    this.time += step;
    this.actors.advance(step);
    this.live.advance(step);
  }

  /** Static set pieces first, then the actors and the moving hotspots in front of them. */
  hotspots(): HotspotRect[] {
    const moving = this.actorFrames.map((f) => ({ id: f.id, x: f.x, y: f.y, width: f.sprite.width, height: f.sprite.height }));
    return [...STATIC_SPOTS, ...moving, ...this.live.dynamicSpots()];
  }

  paint(): void {
    const live = this.live.snapshot();
    const ctx = this.upper.ctx;
    const { sky, clouds, colossi, harbour } = this.layers;
    ctx.drawImage(sky, 0, 0);
    const shift = Math.floor((this.time * CLOUD_SPEED) % CLOUD_STRIP.width);
    ctx.drawImage(clouds, -shift, CLOUD_STRIP.y);
    ctx.drawImage(clouds, CLOUD_STRIP.width - shift, CLOUD_STRIP.y);
    ctx.drawImage(colossi, 0, 0);
    drawFarLife(ctx, this.mood, this.time, live.react);
    drawFarEvents(ctx, this.mood.palette, live.events);
    ctx.drawImage(harbour, 0, 0);
    drawHarbourLife(ctx, this.mood, live);
    drawGhostShip(ctx, this.mood.palette, live.events);
    this.actorFrames = this.actors.frames(this.mood, this.time, live.react);
    for (const frame of this.actorFrames) {
      ctx.drawImage(frame.sprite, frame.x, frame.y);
      if (this.hover === frame.id) outlineSprite(ctx, frame, this.mood.palette.lamp[2]);
    }
    this.out.drawImage(this.upper.canvas, 0, 0);
    drawWater(this.out, this.upper.canvas, this.mood, live);
    this.paintOverlays();
  }

  private paintOverlays(): void {
    const hot = this.mood.palette.lamp[2];
    const spot = STATIC_SPOTS.find((s) => s.id === this.hover);
    if (spot && !UNFRAMED.has(spot.id)) hoverBrackets(this.out, spot, hot);
    if (this.alerts.size === 0) return;
    const boxes = this.hotspots();
    for (const id of this.alerts) {
      const box = boxes.find((s) => s.id === id);
      if (box) alertMark(this.out, box, this.time);
    }
  }
}

/** Creates the pixel-art hub. `update(dt)` takes seconds since the last call. `calm` (reduced motion) makes ambient events rarer. */
export function createHubArt(calm = false): CabinArtApi {
  const { canvas, ctx } = hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height);
  const composer = new HubComposer(ctx, calm);
  const hotspots: HotspotRect[] = [];
  const redraw = (): void => {
    composer.paint();
    hotspots.splice(0, hotspots.length, ...composer.hotspots());
  };
  redraw();
  return {
    canvas,
    hotspots,
    update(dt: number): void {
      composer.advance(dt);
      redraw();
    },
    setHover(id: CabinHotspot | null): void {
      composer.hover = id;
      redraw();
    },
    react(id: CabinHotspot): void {
      composer.react(id);
      redraw();
    },
    setAlert(id: CabinHotspot, on: boolean): void {
      composer.setAlert(id, on);
      redraw();
    },
    setMood(mood: HubMood): void {
      composer.setMood(mood);
      redraw();
    },
    poke(x: number, y: number): void {
      composer.poke(x, y);
      redraw();
    },
    setVisitor(visitor: HubVisitor | null): void {
      composer.setVisitor(visitor);
      redraw();
    },
  };
}
