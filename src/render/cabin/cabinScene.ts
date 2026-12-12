// The live cabin: owns the animated actors, reactions, motes and alerts, and paints one frame over the static picture.
import { Rng } from '../../utils/rng';
import { CabinHotspot, type HotspotRect } from './types';
import { COOK_X, DIVER_X, FIRST_MATE_X, NAVIGATOR_X } from './cabinLayout';
import { catRect, createCat, drawCat, startStretch, stepCat, type CatState } from './cat';
import { drawCook, drawFirstMate, drawNavigator } from './crewMates';
import { crewTick, waveSway, type CrewTick } from './crewTick';
import { drawDiver } from './diver';
import { buildHotspots, type MovingBoxes } from './hotspots';
import { drawLantern, lanternAngle, lanternBody, lanternFlicker, lanternRect } from './lantern';
import { LAMP_LIGHT, lightPool } from './lightPool';
import { DustMotes } from './motes';
import { alertBubble, hoverColour, outlineArch, outlineRect, outlineSilhouette } from './overlays';
import type { Pixels } from './pixels';
import { createPorthole, drawPorthole, stepPorthole, type PortholeState } from './porthole';
import { drawBottleGlint, drawCandle, drawCompassNeedle, drawMusicBoxLid, drawMusicNotes, drawSteam, lidOpen } from './propEffects';
import { ReactionClock, ReactionKind, reactionFor } from './reactions';

const MAX_STEP = 0.25;
const LANTERN_LIGHT_R = 90;
const LANTERN_LIGHT_LEVEL = 0.5;
const LANTERN_LIGHT_DROP = 4;
const DESK_LIGHT = { x: 300, y: 292, r: 170, level: 0.1 } as const;
const CREW_ALERT_Y = 180;
const DIVER_LIFT = 4;
const PULSE_FLASHES = 6;
const CREW_STAGGER: Readonly<Record<'firstMate' | 'cook' | 'navigator' | 'diver', number>> = {
  firstMate: 0,
  cook: 2,
  navigator: 4,
  diver: 1,
};

/** Hotspots that are drawn as a silhouette when hovered (everything else gets a rectangle). */
const SILHOUETTE_IDS: readonly CabinHotspot[] = [
  CabinHotspot.FirstMate,
  CabinHotspot.Cook,
  CabinHotspot.Navigator,
  CabinHotspot.Diver,
  CabinHotspot.Cat,
  CabinHotspot.Lantern,
];

/** One frame's worth of cabin state, painted on demand. */
export class CabinScene {
  private time = 0;
  private readonly rng: Rng;
  private readonly cat: CatState;
  private readonly porthole: PortholeState;
  private readonly motes: DustMotes;
  private readonly reactions = new ReactionClock();
  private readonly alerts = new Set<CabinHotspot>();
  private hover: CabinHotspot | null = null;

  constructor(seed: number) {
    this.rng = new Rng(seed);
    this.cat = createCat();
    this.porthole = createPorthole();
    this.motes = new DustMotes(this.rng);
  }

  /** Advances all timers; long gaps (a background tab) are clamped to a quarter second. */
  advance(dt: number): void {
    const step = Math.min(Math.max(dt, 0), MAX_STEP);
    this.time += step;
    stepCat(this.cat, step, this.rng);
    stepPorthole(this.porthole, step, this.rng);
    this.motes.advance(step, this.time);
    this.reactions.tick(step);
  }

  /** Starts the reaction for a hotspot; the cat also stretches at once. */
  react(id: CabinHotspot): void {
    this.reactions.start(id);
    if (id === CabinHotspot.Cat) startStretch(this.cat);
  }

  setAlert(id: CabinHotspot, on: boolean): void {
    if (on) this.alerts.add(id);
    else this.alerts.delete(id);
  }

  setHover(id: CabinHotspot | null): void {
    this.hover = id;
  }

  /** All hotspots at the current frame (the lantern and cat boxes follow them). */
  hotspots(): HotspotRect[] {
    const moving: MovingBoxes = { cat: catRect(this.cat), lantern: lanternRect(this.lanternAngleNow()) };
    return buildHotspots(moving);
  }

  /** Paints the frame: static picture, light, desk props, porthole, actors, then overlays. */
  paint(frame: Pixels, staticLayer: Pixels, spots: readonly HotspotRect[]): void {
    frame.copyFrom(staticLayer.data);
    const angle = this.lanternAngleNow();
    const body = lanternBody(angle);
    const flicker = lanternFlicker(this.time);
    lightPool(frame, DESK_LIGHT.x, DESK_LIGHT.y, DESK_LIGHT.r, DESK_LIGHT.level, LAMP_LIGHT);
    lightPool(frame, body.x, body.y + LANTERN_LIGHT_DROP, LANTERN_LIGHT_R, LANTERN_LIGHT_LEVEL * flicker, LAMP_LIGHT);
    this.motes.draw(frame, this.time);
    drawCandle(frame, this.time);
    drawPorthole(frame, this.porthole);
    this.paintDesk(frame);
    this.paintCrew(frame, spots);
    drawSteam(frame, this.time);
    this.actor(frame, CabinHotspot.Cat, spots, () => drawCat(frame, this.cat, this.time));
    this.actor(frame, CabinHotspot.Lantern, spots, () => drawLantern(frame, this.time, angle));
    this.paintOverlays(frame, spots);
  }

  private lanternAngleNow(): number {
    const progress = this.reactions.progress(CabinHotspot.Lantern);
    return lanternAngle(this.time, progress === null ? 0 : 1 - progress);
  }

  private paintDesk(px: Pixels): void {
    const music = this.reactions.progress(CabinHotspot.MusicBox);
    drawMusicBoxLid(px, lidOpen(music));
    drawMusicNotes(px, music, this.time);
    drawCompassNeedle(px, this.reactions.progress(CabinHotspot.Compass));
    drawBottleGlint(px, this.reactions.progress(CabinHotspot.Bottle));
  }

  private paintCrew(px: Pixels, spots: readonly HotspotRect[]): void {
    const crew: ReadonlyArray<{
      id: CabinHotspot;
      cx: number;
      draw: (tick: CrewTick, waving: boolean) => void;
      stagger: number;
    }> = [
      { id: CabinHotspot.FirstMate, cx: FIRST_MATE_X, stagger: CREW_STAGGER.firstMate, draw: (k, w) => drawFirstMate(px, this.time, k, w ? 1 : 0) },
      { id: CabinHotspot.Navigator, cx: NAVIGATOR_X, stagger: CREW_STAGGER.navigator, draw: (k, w) => drawNavigator(px, this.time, k, w ? 1 : 0) },
      { id: CabinHotspot.Cook, cx: COOK_X, stagger: CREW_STAGGER.cook, draw: (k, w) => drawCook(px, this.time, k, w ? 1 : 0) },
      {
        id: CabinHotspot.Diver,
        cx: DIVER_X,
        stagger: CREW_STAGGER.diver,
        draw: (k, w) => drawDiver(px, k, w ? DIVER_LIFT + waveSway(this.time) : 0),
      },
    ];
    for (const member of crew) {
      const waving = this.reactions.progress(member.id) !== null;
      const tick = crewTick(this.time, member.stagger);
      this.actor(px, member.id, spots, () => member.draw(tick, waving));
      if (this.alerts.has(member.id)) alertBubble(px, member.cx, CREW_ALERT_Y, this.time);
    }
  }

  /** Draws one actor; its silhouette is outlined when it is the hovered hotspot. */
  private actor(px: Pixels, id: CabinHotspot, spots: readonly HotspotRect[], draw: () => void): void {
    px.resetCoverage();
    draw();
    const box = findSpot(spots, id);
    if (box && this.hover === id && SILHOUETTE_IDS.includes(id)) outlineSilhouette(px, box, hoverColour());
  }

  private paintOverlays(px: Pixels, spots: readonly HotspotRect[]): void {
    for (const spot of spots) {
      if (this.hover === spot.id && !SILHOUETTE_IDS.includes(spot.id)) paintHoverBox(px, spot);
      this.pulse(px, spot);
    }
  }

  private pulse(px: Pixels, spot: HotspotRect): void {
    const progress = this.reactions.progress(spot.id);
    if (progress === null || reactionFor(spot.id) !== ReactionKind.Pulse) return;
    if (Math.floor(progress * PULSE_FLASHES) % 2 !== 0) return;
    paintHoverBox(px, spot);
  }
}

/** Rectangle outline for a static hotspot, or the window arch outline. */
function paintHoverBox(px: Pixels, spot: HotspotRect): void {
  if (spot.id === CabinHotspot.Window) outlineArch(px, hoverColour());
  else outlineRect(px, spot, hoverColour());
}

function findSpot(spots: readonly HotspotRect[], id: CabinHotspot): HotspotRect | null {
  return spots.find((spot) => spot.id === id) ?? null;
}
