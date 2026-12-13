// Shared pixel-figure helpers for the hub's crew: shaded parts with seam outlines, edge light, rain sheen, and sprites that repaint only when their pose changes.
import { type ActorFrame, type CabinHotspot, type HubMood, HubMoodId, type ReactionView, hubCanvas } from '../types';
import { Mask, noise, outlineMask, shadeMask, type LightDir } from '../kit';

export const TAU = Math.PI * 2;
/** Light from the upper left, the same direction as the rest of the hub. */
export const LIGHT: LightDir = { dx: -1, dy: -1 };
/** Turns of the wave swing across one reaction. */
export const WAVE_TURNS = 3;

const GRAIN = 0.1;
const HALF = 0.5;
const BREATH_PERIOD = 3.4;
const INHALE_LEVEL = 0.4;
const BLINK_PERIOD = 4.2;
const BLINK_SHARE = 0.035;
const WET_NOISE = 0.62;
const WET_SEED = 9;

export type Painter = (ctx: CanvasRenderingContext2D) => void;
export type Point = readonly [number, number];

interface Part {
  readonly mask: Mask;
  readonly ramp: readonly string[];
}

interface Rim {
  readonly side: -1 | 1;
  readonly colour: string;
}

/** Fills a box with its top-left at (x, y); pass a colour when painting outside a mask. */
export function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour = ''): void {
  if (colour) c.fillStyle = colour;
  c.fillRect(x, y, w, h);
}

/** Fills an ellipse centred on pixel (cx, cy) with radii rx and ry. */
export function disc(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number): void {
  c.beginPath();
  c.ellipse(cx + HALF, cy + HALF, rx, ry, 0, 0, TAU);
  c.fill();
}

/** Fills a polygon through corner points. */
export function poly(c: CanvasRenderingContext2D, pts: readonly Point[]): void {
  c.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  });
  c.closePath();
  c.fill();
}

/** A thick round-capped stroke between two pixel centres: arms, legs, hoses, tails. */
export function limb(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, width: number): void {
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1 + HALF, y1 + HALF);
  c.lineTo(x2 + HALF, y2 + HALF);
  c.stroke();
}

/** A face at 1 px: two eyes, a nose shadow and a mouth hint, centred on cx; eyeY moves with the breath lift. */
export function face(c: CanvasRenderingContext2D, cx: number, eyeY: number, lift: number, eye: string, shade: string): void {
  box(c, cx - 2, eyeY - lift, 1, 1, eye);
  box(c, cx + 2, eyeY - lift, 1, 1, eye);
  box(c, cx, eyeY + 1 - lift, 1, 1, shade);
  box(c, cx - 1, eyeY + 3 - lift, 2, 1, shade);
}

/** A 2x2 hand at (x, y) in the given skin colour. */
export function hand(c: CanvasRenderingContext2D, x: number, y: number): void {
  box(c, x, y, 2, 2);
}

/** A ramp tone by index, clamped to the ramp's ends. */
export function tone(ramp: readonly string[], i: number): string {
  return ramp[Math.max(0, Math.min(ramp.length - 1, i))] ?? '#000000';
}

/** Breath cycle: 1 while the chest is raised, else 0. */
export function breathing(time: number): number {
  return Math.sin((time * TAU) / BREATH_PERIOD) > INHALE_LEVEL ? 1 : 0;
}

/** Position 0..1 within a repeating cycle, shifted by phase (0..1). */
export function cycle(time: number, period: number, phase = 0): number {
  const t = time / period + phase;
  return t - Math.floor(t);
}

/** True for the few frames of a blink. */
export function blinking(time: number, phase: number): boolean {
  return cycle(time, BLINK_PERIOD, phase) < BLINK_SHARE;
}

/** A stable per-actor phase 0..1 from the hub seed, so the crew never move in lockstep. */
export function actorPhase(seed: number, index: number): number {
  return noise(index, 17, seed);
}

/** The key a sprite repaints on: the mood plus every pose value. */
export function poseKey(mood: HubMood, pose: object): string {
  return `${mood.id}:${JSON.stringify(pose)}`;
}

/** Pixel figure: shaded parts from back to front, each outlined so overlaps read as seams; then rim light, sheen and details. */
export class Figure {
  private readonly parts: Part[] = [];
  private readonly details: Painter[] = [];
  private readonly rims: Rim[] = [];
  private wetColour = '';

  constructor(
    private readonly width: number,
    private readonly height: number,
    private readonly outline: string,
  ) {}

  /** Adds a shaded part in local pixels; `lift` raises it by whole pixels (breathing, bobbing). */
  part(ramp: readonly string[], paint: Painter, lift = 0): this {
    const mask = Mask.draw(0, 0, this.width, this.height, (c) => {
      c.translate(0, -lift);
      paint(c);
    });
    this.parts.push({ mask, ramp });
    return this;
  }

  /** Adds unshaded pixels drawn last: eyes, buttons, glints, flames. */
  detail(paint: Painter): this {
    this.details.push(paint);
    return this;
  }

  /** Warm firelight on the silhouette edges facing `side` (-1 left, 1 right). */
  rim(side: -1 | 1, colour: string): this {
    this.rims.push({ side, colour });
    return this;
  }

  /** Rain highlights on the lit edges (storm mood). */
  wet(colour: string): this {
    this.wetColour = colour;
    return this;
  }

  /** Paints every part, then the rim, sheen and details onto the sprite context. */
  render(ctx: CanvasRenderingContext2D): void {
    for (const part of this.parts) {
      shadeMask(ctx, part.mask, { ramp: part.ramp, light: LIGHT, grain: GRAIN });
      outlineMask(ctx, part.mask, this.outline);
    }
    const union = this.union();
    for (const rim of this.rims) paintRim(ctx, union, rim);
    if (this.wetColour) paintWet(ctx, union, this.wetColour);
    for (const paint of this.details) paint(ctx);
  }

  private union(): Mask {
    const bits = new Uint8Array(this.width * this.height);
    for (const part of this.parts) {
      for (let i = 0; i < bits.length; i++) if (part.mask.bits[i] === 1) bits[i] = 1;
    }
    return new Mask(0, 0, this.width, this.height, bits);
  }
}

function paintRim(ctx: CanvasRenderingContext2D, union: Mask, rim: Rim): void {
  ctx.fillStyle = rim.colour;
  union.each((x, y) => {
    if (!union.has(x + rim.side, y)) ctx.fillRect(x, y, 1, 1);
  });
}

function paintWet(ctx: CanvasRenderingContext2D, union: Mask, colour: string): void {
  ctx.fillStyle = colour;
  union.each((x, y) => {
    const lit = !union.has(x - 1, y) || !union.has(x, y - 1);
    if (lit && noise(x, y, WET_SEED) > WET_NOISE) ctx.fillRect(x, y, 1, 1);
  });
}

/** Anything the hub composer can ask for a frame. */
export interface ActorDrawer {
  frame(mood: HubMood, time: number, react: ReactionView): ActorFrame;
}

/** Where and how big one crew sprite is. */
export interface CrewSpec {
  readonly id: CabinHotspot;
  /** Centre x of the feet on the quay. */
  readonly anchorX: number;
  /** Row of the sprite's last pixel row (the feet, or the dangling boots). */
  readonly bottomY: number;
  /** Column of the sprite that sits on anchorX. */
  readonly centreX: number;
  readonly width: number;
  readonly height: number;
}

/** One actor: a canvas repainted only when its pose or mood changes, placed so its feet sit on bottomY. */
export class CrewActor<P extends object> implements ActorDrawer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private key = '';

  constructor(
    private readonly spec: CrewSpec,
    private readonly poseAt: (time: number, reaction: number | null) => P,
    private readonly paint: (mood: HubMood, pose: P) => Figure,
  ) {
    const made = hubCanvas(spec.width, spec.height);
    this.canvas = made.canvas;
    this.ctx = made.ctx;
  }

  /** The sprite for this frame, repainted only when the pose key changed. */
  frame(mood: HubMood, time: number, react: ReactionView): ActorFrame {
    const pose = this.poseAt(time, react(this.spec.id));
    const key = poseKey(mood, pose);
    if (key !== this.key) {
      this.key = key;
      this.ctx.clearRect(0, 0, this.spec.width, this.spec.height);
      const figure = this.paint(mood, pose);
      if (mood.id === HubMoodId.Storm) figure.wet(mood.palette.moon);
      figure.render(this.ctx);
    }
    return {
      id: this.spec.id,
      x: this.spec.anchorX - this.spec.centreX,
      y: this.spec.bottomY - this.spec.height + 1,
      sprite: this.canvas,
    };
  }
}
