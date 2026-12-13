// Hub overlays: pixel corner brackets on hovered set pieces, a 1 px silhouette outline on hovered actors, and "!" alerts.
import type { ActorFrame, HotspotRect } from './types';

const CORNER = 5;
const ALERT = { w: 7, h: 9, lift: 4, bob: 1, rate: 5 } as const;
const ALERT_PAPER = '#fff4d6';
const ALERT_INK = '#2a1a14';
const ALERT_RED = '#d7263d';
const OPAQUE = 128;
const CHANNELS = 4;

/** Four L-shaped corners just outside a rectangle. */
export function hoverBrackets(ctx: CanvasRenderingContext2D, box: HotspotRect, colour: string): void {
  const x0 = box.x - 2;
  const y0 = box.y - 2;
  const x1 = box.x + box.width + 1;
  const y1 = box.y + box.height + 1;
  ctx.fillStyle = colour;
  for (const [x, y, sx, sy] of [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ] as const) {
    ctx.fillRect(sx > 0 ? x : x - CORNER + 1, y, CORNER, 1);
    ctx.fillRect(x, sy > 0 ? y : y - CORNER + 1, 1, CORNER);
  }
}

/** 1 px outline around the opaque pixels of an actor sprite, drawn at the sprite's place. */
export function outlineSprite(ctx: CanvasRenderingContext2D, frame: ActorFrame, colour: string): void {
  const { sprite } = frame;
  const sctx = sprite.getContext('2d');
  if (!sctx) return;
  const { width, height } = sprite;
  const data = sctx.getImageData(0, 0, width, height).data;
  const solid = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < height && (data[(y * width + x) * CHANNELS + 3] ?? 0) >= OPAQUE;
  ctx.fillStyle = colour;
  for (let y = -1; y <= height; y++) {
    for (let x = -1; x <= width; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) ctx.fillRect(frame.x + x, frame.y + y, 1, 1);
    }
  }
}

/** A small paper tag with a red "!" bobbing above a hotspot. */
export function alertMark(ctx: CanvasRenderingContext2D, box: HotspotRect, time: number): void {
  const bob = Math.round(Math.sin(time * ALERT.rate) * ALERT.bob);
  const x = Math.round(box.x + box.width / 2 - ALERT.w / 2);
  const y = box.y - ALERT.h - ALERT.lift + bob;
  ctx.fillStyle = ALERT_INK;
  ctx.fillRect(x - 1, y - 1, ALERT.w + 2, ALERT.h + 2);
  ctx.fillStyle = ALERT_PAPER;
  ctx.fillRect(x, y, ALERT.w, ALERT.h);
  ctx.fillStyle = ALERT_RED;
  const cx = x + Math.floor(ALERT.w / 2);
  ctx.fillRect(cx, y + 1, 1, 5);
  ctx.fillRect(cx, y + 7, 1, 1);
}
