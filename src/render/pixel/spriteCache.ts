// Lazily rasterised unit frames as nearest-filtered textures, with a size cap so memory stays bounded.
import { Texture } from 'pixi.js';
import type { UnitDef } from '../../core/content/unit';
import type { Rgb } from '../../utils/color';
import { buildModel } from './build';
import { finish } from './finish';
import { AnimState, pose } from './poses';
import { raster, type FrameBox, type Glow } from './raster';
import { drawSpriteFx } from './spriteFx';
import { DEG } from './vec';

/** Base frame: 112 px square, feet at (56, 100). Larger units get a proportionally larger frame. */
export const BASE_FRAME = { size: 112, ox: 56, oy: 100 } as const;
/** Eight facings, 45 degrees apart, clockwise from facing the camera (south). */
export const DIRECTIONS = 8;
const STEP_DEG = 360 / DIRECTIONS;
/** Most frames kept alive at once (about 50 KB each). */
const MAX_FRAMES = 1600;
/** Cache-key part for frames drawn without the team rim light. */
const NO_RIM = 'none';

export const Facing = { South: 0, East: 2, North: 4, West: 6 } as const;

export interface UnitFrame {
  readonly texture: Texture;
  readonly box: FrameBox;
  readonly glows: readonly Glow[];
  /** Weapon tip in frame pixels (projectile origin). */
  readonly tip: readonly [number, number];
  flash?: Texture;
}

/** Facing index (0..7) for a screen-space direction (dy grows toward the camera). */
export function facingOf(dx: number, dy: number): number {
  const index = Math.round(Math.atan2(dx, dy) / (STEP_DEG * DEG));
  return ((index % DIRECTIONS) + DIRECTIONS) % DIRECTIONS;
}

export function frameBox(def: UnitDef): FrameBox {
  const k = Math.max(1, def.look.scale ?? 1);
  const size = Math.ceil((BASE_FRAME.size * k) / 2) * 2;
  return { size, ox: size / 2, oy: Math.round((size * BASE_FRAME.oy) / BASE_FRAME.size) };
}

function toCanvas(rgba: Uint8ClampedArray, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), size, size), 0, 0);
  return canvas;
}

/** Wraps a canvas as a pixel-art texture (nearest filtering). */
export function pixelTexture(canvas: HTMLCanvasElement): Texture {
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return texture;
}

/** Renders one frame to RGBA pixels (shared by the game and portraits). */
export function renderFrame(def: UnitDef, facing: number, state: AnimState, frame: number, rim: Rgb | null): { rgba: Uint8ClampedArray; box: FrameBox; glows: Glow[]; tip: [number, number] } {
  const look = def.look;
  const k = look.scale ?? 1;
  const box = frameBox(def);
  const yaw = facing * STEP_DEG * DEG;
  const model = buildModel(look, pose(look, state, frame));
  const buf = raster(model.prims, yaw, k, box);
  finish(buf, k, rim);
  const tip: [number, number] = state === AnimState.Attack ? drawSpriteFx(buf, look, yaw, k, frame) : [box.ox, box.oy - BASE_FRAME.oy / 2];
  return { rgba: buf.rgba, box, glows: buf.glows, tip };
}

const frames = new Map<string, UnitFrame>();

function evictOldest(): void {
  while (frames.size > MAX_FRAMES) {
    const [key, frame] = frames.entries().next().value as [string, UnitFrame];
    releaseFrame(frame);
    frames.delete(key);
  }
}

/** Frees GPU memory without destroying: a live sprite may still hold the texture and will re-upload it. */
function releaseFrame(frame: UnitFrame): void {
  frame.texture.source.unload();
  frame.flash?.source.unload();
}

/** A unit frame for a team rim colour (null for no rim light), built on first use. */
export function unitFrame(def: UnitDef, rim: Rgb | null, facing: number, state: AnimState, frame: number): UnitFrame {
  const key = `${def.id}|${rim ? rim.join(',') : NO_RIM}|${facing}|${state}|${frame}`;
  let cached = frames.get(key);
  if (!cached) {
    const out = renderFrame(def, facing, state, frame, rim);
    cached = { texture: pixelTexture(toCanvas(out.rgba, out.box.size)), box: out.box, glows: out.glows, tip: out.tip };
    frames.set(key, cached);
    evictOldest();
  }
  return cached;
}

/** White silhouette of a frame for hit flashes (built on first use). */
export function flashTexture(frame: UnitFrame): Texture {
  if (!frame.flash) {
    const source = frame.texture.source.resource as HTMLCanvasElement;
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    frame.flash = pixelTexture(canvas);
  }
  return frame.flash;
}

/** Drops every cached frame (quality or rim changes). */
export function clearUnitFrames(): void {
  frames.forEach(releaseFrame);
  frames.clear();
}

export { toCanvas as pixelsToCanvas };
