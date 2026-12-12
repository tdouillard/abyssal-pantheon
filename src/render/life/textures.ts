// Small pixel textures for life sprites, painted once per key and cached for the session.
import type { Texture } from 'pixi.js';
import { RAYS } from '../../config/life';
import { makeCanvas } from '../color';
import { pixelTexture } from '../pixel/spriteCache';

const WHITE = '#ffffff';
const STREAK_LENGTH = 4;
const BUBBLE_SIZE = 3;
const BLOB_WIDTH = 14;
const BLOB_HEIGHT = 6;
const KELP_WIDTH = 3;
const KELP_HEIGHT = 8;
const NET_WIDTH = 16;
const NET_HEIGHT = 10;
const TWO_PI = Math.PI * 2;

const cache = new Map<string, Texture>();

/** The cached texture for a key, painted on first request. */
export function cachedTexture(key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): Texture {
  const hit = cache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeCanvas(width, height);
  paint(ctx);
  const texture = pixelTexture(canvas);
  cache.set(key, texture);
  return texture;
}

/** A solid square of white, tinted at draw time (1 px dust, 2 px embers and spores). */
export function dotTexture(size: number): Texture {
  return cachedTexture(`dot|${size}`, size, size, (ctx) => {
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, size, size);
  });
}

/** A one-pixel-wide falling streak for rain, tinted at draw time. */
export function streakTexture(): Texture {
  return cachedTexture('streak', 1, STREAK_LENGTH, (ctx) => {
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, 1, STREAK_LENGTH);
  });
}

/** A light shaft: a diagonal band that fades downward, tinted at draw time. */
export function rayTexture(): Texture {
  const width = RAYS.band + Math.round(RAYS.height * RAYS.lean);
  return cachedTexture('ray', width, RAYS.height, (ctx) => {
    for (let y = 0; y < RAYS.height; y++) {
      const shift = Math.round(y * RAYS.lean);
      ctx.fillStyle = `rgba(255,255,255,${(1 - y / RAYS.height) * RAYS.peak})`;
      ctx.fillRect(shift, y, RAYS.band, 1);
    }
  });
}

/** A three-pixel bubble ring, tinted at draw time. */
export function bubbleTexture(): Texture {
  return cachedTexture('bubble', BUBBLE_SIZE, BUBBLE_SIZE, (ctx) => {
    ctx.fillStyle = WHITE;
    for (const [x, y] of [
      [1, 0],
      [0, 1],
      [2, 1],
      [1, 2],
    ] as const) {
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

/** A soft elliptical blob (heat shimmer, ink wisps), tinted at draw time. */
export function blobTexture(): Texture {
  return cachedTexture('blob', BLOB_WIDTH, BLOB_HEIGHT, (ctx) => {
    const gradient = ctx.createRadialGradient(BLOB_WIDTH / 2, BLOB_HEIGHT / 2, 0, BLOB_WIDTH / 2, BLOB_HEIGHT / 2, BLOB_WIDTH / 2);
    gradient.addColorStop(0, WHITE);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, BLOB_WIDTH, BLOB_HEIGHT);
  });
}

/** A kelp segment: a shaded stalk with a lighter core and a knot every fourth row. */
export function kelpTexture(base: string, shade: string): Texture {
  return cachedTexture(`kelp|${base}|${shade}`, KELP_WIDTH, KELP_HEIGHT, (ctx) => {
    for (let y = 0; y < KELP_HEIGHT; y++) {
      ctx.fillStyle = shade;
      ctx.fillRect(0, y, 1, 1);
      ctx.fillRect(KELP_WIDTH - 1, y, 1, 1);
      ctx.fillStyle = y % 4 === 3 ? shade : base;
      ctx.fillRect(1, y, 1, 1);
    }
  });
}

/** A caustic light net: two crossing wave lines, tinted at draw time. */
export function netTexture(): Texture {
  return cachedTexture('net', NET_WIDTH, NET_HEIGHT, (ctx) => {
    ctx.fillStyle = WHITE;
    for (let x = 0; x < NET_WIDTH; x++) {
      const mid = NET_HEIGHT / 2;
      ctx.fillRect(x, Math.round(mid + Math.sin((x / NET_WIDTH) * TWO_PI) * (mid - 1)), 1, 1);
      ctx.fillRect(x, Math.round(mid + Math.cos((x / NET_WIDTH) * TWO_PI * 2) * (mid - 2)), 1, 1);
    }
  });
}
