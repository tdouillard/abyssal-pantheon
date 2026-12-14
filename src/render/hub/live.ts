// The hub's live state between frames: reactions, lamps, gulls, water splashes, ambient events and the visitor.
import { AMBIENT_POOL, AmbientScheduler } from './ambient';
import { GullFlock } from './flock';
import { GULLS, LAMP_POSTS } from './near/layout';
import { ReactionClock } from './reactions';
import { makeSplash, splashAlive } from './water/ripples';
import { hashSeed } from '../../utils/rng';
import { CabinHotspot, GULL_HOTSPOTS, HUB_PIECES, HubMoodId, LAMP_HOTSPOTS, type AmbientEvent, type HotspotRect, type HubLive, type HubVisitor, type WaterSplash } from './types';

const GULL_SEED = 311;
const MAX_SPLASHES = 6;
const GULL_BOX = { dx: -3, dy: -5, width: 7, height: 6 } as const;

/** Holds everything that moves or changes on click. The composer advances it and reads `snapshot()`. */
export class HubLiveState {
  private time = 0;
  private moodId: HubMoodId = HubMoodId.Dusk;
  private scheduler: AmbientScheduler;
  private events: readonly AmbientEvent[] = [];
  private splashes: WaterSplash[] = [];
  private serial = 0;
  private readonly clock = new ReactionClock();
  private readonly lamps: boolean[] = LAMP_POSTS.map(() => true);
  private readonly flock = new GullFlock(GULLS, GULL_SEED);
  private visitor: HubVisitor | null = null;

  constructor(private readonly calm: boolean) {
    this.scheduler = this.schedulerFor(this.moodId);
  }

  /** Switches the ambient events to the mood's pool; the same mood keeps its timeline. */
  setMood(id: HubMoodId): void {
    if (id === this.moodId) return;
    this.moodId = id;
    this.scheduler = this.schedulerFor(id);
    this.events = [];
  }

  setVisitor(visitor: HubVisitor | null): void {
    this.visitor = visitor;
  }

  /** Runs a click on a hotspot: lamps toggle, gulls take off, everything else plays its reaction. */
  react(id: CabinHotspot): void {
    const lamp = LAMP_HOTSPOTS.indexOf(id);
    if (lamp >= 0) this.lamps[lamp] = !(this.lamps[lamp] ?? true);
    const gull = GULL_HOTSPOTS.indexOf(id);
    if (gull >= 0) this.flock.take(gull, this.time);
    this.clock.start(id);
  }

  /** A click on open water: rings and sometimes a leaping fish at (x, y). */
  poke(x: number, y: number): void {
    this.splashes.push(makeSplash(x, y, this.time, this.serial));
    this.serial += 1;
    if (this.splashes.length > MAX_SPLASHES) this.splashes.shift();
  }

  advance(dt: number): void {
    this.time += dt;
    this.clock.tick(dt);
    this.events = this.scheduler.update(this.time);
    this.splashes = this.splashes.filter((splash) => splashAlive(splash, this.time));
  }

  snapshot(): HubLive {
    return {
      time: this.time,
      react: (id) => this.clock.progress(id),
      lampLit: (index) => this.lamps[index] ?? true,
      gulls: this.flock.poses(this.time),
      splashes: this.splashes,
      events: this.events,
      visitor: this.visitor,
    };
  }

  /** Clickable boxes that move or appear: the gulls sitting on their perches, and the visitor. */
  dynamicSpots(): HotspotRect[] {
    const spots: HotspotRect[] = [];
    for (const gull of this.flock.poses(this.time)) {
      const id = GULL_HOTSPOTS[gull.index];
      if (gull.airborne || id === undefined) continue;
      spots.push({ id, x: gull.x + GULL_BOX.dx, y: gull.y + GULL_BOX.dy, width: GULL_BOX.width, height: GULL_BOX.height });
    }
    if (this.visitor) spots.push({ id: CabinHotspot.Visitor, ...HUB_PIECES.visitor });
    return spots;
  }

  private schedulerFor(id: HubMoodId): AmbientScheduler {
    return new AmbientScheduler(hashSeed(id), AMBIENT_POOL[id], this.calm, this.time);
  }
}
