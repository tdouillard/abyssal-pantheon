// Pixel fish, jellyfish and distant silhouettes, painted once per colour and cached.
import type { Texture } from 'pixi.js';
import { JELLY } from '../../config/life';
import { cachedTexture } from './textures';
import { Silhouette } from './plan';

export interface FishColors {
  readonly body: string;
  readonly belly: string;
  readonly tail: string;
}

const TWO_PI = Math.PI * 2;
const TAIL_PIXELS = 2;
const FISH_EYE = '#0b1218';
const EYE_MIN_LENGTH = 7;
const BELLY_LINE = 0.35;
const FLICK_STEP = 0.6;
const BELL_WIDTH = 10;
const BELL_CANVAS_WIDTH = 12;
const BELL_CANVAS_HEIGHT = 16;
const BELL_PULSE = [0, 1, 2, 1] as const;
const BELL_BASE = 4;
const TENTACLE_X = [2, 5, 8] as const;
const TENTACLE_BOTTOM = BELL_CANVAS_HEIGHT - 1;
const HIGHLIGHT = '#ffffff';
const SILHOUETTE_RATIO: Readonly<Record<Silhouette, number>> = {
  [Silhouette.Whale]: 0.36,
  [Silhouette.Manta]: 0.5,
  [Silhouette.Serpent]: 0.14,
};

/** Body height of a fish of a given length. */
function fishHeight(length: number): number {
  return Math.max(4, Math.round(length * 0.6));
}

/** A small two-tone fish facing right, with a tail that flicks between two frames. */
export function fishTexture(colors: FishColors, length: number, frame: number): Texture {
  const height = fishHeight(length) + 2;
  const key = `fish|${colors.body}|${colors.belly}|${colors.tail}|${length}|${frame}`;
  return cachedTexture(key, length + TAIL_PIXELS, height, (ctx) => paintFish(ctx, colors, length, frame, height));
}

function paintFish(ctx: CanvasRenderingContext2D, colors: FishColors, length: number, frame: number, height: number): void {
  const cx = TAIL_PIXELS + length / 2;
  const cy = height / 2;
  const rx = length / 2;
  const ry = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = TAIL_PIXELS; x < TAIL_PIXELS + length; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy > 1) continue;
      ctx.fillStyle = y + 0.5 > cy + ry * BELLY_LINE ? colors.belly : colors.body;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const flick = frame === 0 ? -1 : 1;
  for (let x = 0; x < TAIL_PIXELS; x++) {
    const centre = cy + flick * (TAIL_PIXELS - x) * FLICK_STEP;
    const spread = x === 0 ? 1 : 0.9;
    ctx.fillStyle = colors.tail;
    for (let y = 0; y < height; y++) {
      if (Math.abs(y + 0.5 - centre) <= spread) ctx.fillRect(x, y, 1, 1);
    }
  }
  if (length >= EYE_MIN_LENGTH) {
    ctx.fillStyle = FISH_EYE;
    ctx.fillRect(TAIL_PIXELS + length - 2, Math.round(cy) - 1, 1, 1);
  }
}

/** One frame of a jellyfish: the bell pulses through four frames and the tentacles wave. */
export function jellyTexture(colour: string, frame: number): Texture {
  const key = `jelly|${colour}|${frame}`;
  return cachedTexture(key, BELL_CANVAS_WIDTH, BELL_CANVAS_HEIGHT, (ctx) => paintJelly(ctx, colour, frame % JELLY.frames));
}

function paintJelly(ctx: CanvasRenderingContext2D, colour: string, frame: number): void {
  const pulse = BELL_PULSE[frame] ?? 0;
  const bell = BELL_BASE + pulse;
  const rx = BELL_WIDTH / 2;
  for (let y = 0; y < bell; y++) {
    for (let x = 1; x <= BELL_WIDTH; x++) {
      const dx = (x + 0.5 - BELL_CANVAS_WIDTH / 2) / rx;
      const dy = (y + 0.5 - bell) / bell;
      if (dx * dx + dy * dy > 1) continue;
      ctx.fillStyle = y === 1 && x > 2 && x < BELL_WIDTH - 1 ? HIGHLIGHT : colour;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = colour;
  for (const x of TENTACLE_X) {
    for (let y = bell; y < TENTACLE_BOTTOM; y++) {
      const wave = Math.round(Math.sin(y * 1.3 + frame * Math.PI * 0.5));
      ctx.fillRect(x + wave, y, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

/** A dark distant silhouette (whale, manta or serpent) of a given width, in one colour. */
export function silhouetteTexture(kind: Silhouette, width: number, colour: string): Texture {
  const height = Math.round(width * SILHOUETTE_RATIO[kind]);
  return cachedTexture(`silhouette|${kind}|${width}|${colour}`, width, height, (ctx) => paintSilhouette(ctx, kind, width, height, colour));
}

function paintSilhouette(ctx: CanvasRenderingContext2D, kind: Silhouette, w: number, h: number, colour: string): void {
  ctx.fillStyle = colour;
  if (kind === Silhouette.Serpent) {
    for (let x = 0; x < w; x++) {
      const y = h / 2 + Math.sin((x / w) * Math.PI * 3) * h * 0.3;
      ctx.fillRect(x, Math.round(y) - 1, 1, 3);
    }
    return;
  }
  ctx.beginPath();
  if (kind === Silhouette.Whale) {
    ctx.ellipse(w * 0.6, h * 0.5, w * 0.4, h * 0.42, 0, 0, TWO_PI);
    ctx.moveTo(w * 0.22, h * 0.5);
    ctx.lineTo(0, h * 0.1);
    ctx.lineTo(w * 0.04, h * 0.5);
    ctx.lineTo(0, h * 0.9);
    ctx.closePath();
  } else {
    ctx.moveTo(0, h * 0.5);
    ctx.quadraticCurveTo(w * 0.5, -h * 0.2, w, h * 0.5);
    ctx.quadraticCurveTo(w * 0.5, h * 1.1, 0, h * 0.5);
    ctx.closePath();
  }
  ctx.fill();
}
