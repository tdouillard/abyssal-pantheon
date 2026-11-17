// Renders a painted-stack unit to an offscreen canvas: stacked lit slices, team-coloured rim, emissive glow.
import type { UnitLook } from '../../core/content/unit';
import { ellipse, makeCanvas, mix, rgba } from '../color';
import { TILT } from '../layout';
import { MODEL, modelTop, paletteFor, sliceAt, type Palette } from './unitShapes';

/** Style B parameters from the approved mockup. */
const STYLE = { pxPerUnit: 2.6, slicePx: 1.5, dark: 0.52, light: 0.2, outlinePx: 1.6, glowRadius: 16 } as const;
const GLOW_EVERY = 4;
/** Light comes from the upper left. */
const LIGHT = { x: -0.8, y: 0.35 } as const;

export interface SpriteRequest {
  readonly look: UnitLook;
  readonly seed: number;
  readonly enemy: boolean;
  readonly rim: string;
  /** Model rotation. 0 faces the camera. */
  readonly yaw: number;
  /** Texture resolution multiplier (2 for crisp sprites on high quality). */
  readonly resolution: number;
}

export interface PaintedSprite {
  readonly canvas: HTMLCanvasElement;
  /** Anchor of the feet inside the canvas, as fractions. */
  readonly anchorX: number;
  readonly anchorY: number;
}

const toneCache = new Map<string, string>();
function tone(color: string, kind: 'dark' | 'light' | 'glow'): string {
  const key = `${color}${kind}`;
  let value = toneCache.get(key);
  if (!value) {
    value = kind === 'glow' ? mix(color, '#ffffff', 0.35) : kind === 'dark' ? mix(color, '#000000', STYLE.dark) : mix(color, '#ffffff', STYLE.light);
    toneCache.set(key, value);
  }
  return value;
}

function drawSlices(ctx: CanvasRenderingContext2D, req: SpriteRequest, C: Palette, x: number, y: number, scale: number): Array<[number, number, string]> {
  const top = modelTop(req.look);
  const step = STYLE.slicePx / scale;
  const cos = Math.cos(req.yaw);
  const sin = Math.sin(req.yaw);
  const lx = LIGHT.x * cos + LIGHT.y * sin;
  const ly = -LIGHT.x * sin + LIGHT.y * cos;
  const glows: Array<[number, number, string]> = [];
  for (const outline of [true, false]) {
    for (let h = 0, i = 0; h < top; h += step, i++) {
      ctx.save();
      ctx.translate(x, y - h * scale);
      ctx.scale(scale, scale * TILT);
      ctx.rotate(req.yaw);
      for (const [sx, sy, rx, ry, col, emissive] of sliceAt(req.look, C, h)) {
        if (outline) {
          ctx.fillStyle = req.rim;
          ellipse(ctx, sx, sy, rx + STYLE.outlinePx / scale, ry + STYLE.outlinePx / scale);
          continue;
        }
        if (emissive) {
          ctx.fillStyle = tone(col, 'glow');
          ellipse(ctx, sx, sy, rx, ry);
          if (i % GLOW_EVERY === 0) glows.push([x + (sx * cos - sy * sin) * scale, y - h * scale + (sx * sin + sy * cos) * scale * TILT, col]);
          continue;
        }
        const r = Math.min(rx, ry);
        ctx.fillStyle = tone(col, 'dark');
        ellipse(ctx, sx, sy, rx, ry);
        ctx.fillStyle = tone(col, 'light');
        ellipse(ctx, sx + lx * r * 0.22, sy + ly * r * 0.22, rx - r * 0.22, ry - r * 0.22);
      }
      ctx.restore();
    }
  }
  return glows;
}

/** Paints one unit. Callers cache the result: this is far too slow to run per frame. */
export function paintUnit(req: SpriteRequest): PaintedSprite {
  const scale = STYLE.pxPerUnit * (req.look.scale ?? 1) * req.resolution;
  const halfW = MODEL.width * 0.75 * scale;
  const height = (modelTop(req.look) + MODEL.width * 0.5) * scale;
  const { canvas, ctx } = makeCanvas(halfW * 2, height);
  const footX = halfW;
  const footY = height - MODEL.width * 0.3 * scale * TILT;
  const C = paletteFor(req.look, req.seed, req.enemy);
  const glows = drawSlices(ctx, req, C, footX, footY, scale);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const radius = STYLE.glowRadius * req.resolution;
  for (const [gx, gy, col] of glows) {
    const gradient = ctx.createRadialGradient(gx, gy, 0, gx, gy, radius);
    gradient.addColorStop(0, rgba(col, 0.5));
    gradient.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(gx - radius, gy - radius, radius * 2, radius * 2);
  }
  ctx.restore();
  return { canvas, anchorX: footX / canvas.width, anchorY: footY / canvas.height };
}

/** The glowing team ring and drop shadow drawn under every unit. */
export function paintBaseRing(team: string, radius: number): HTMLCanvasElement {
  const pad = radius * 0.5;
  const { canvas, ctx } = makeCanvas((radius + pad) * 2, (radius + pad) * 2 * TILT);
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ellipse(ctx, cx + radius * 0.12, cy + radius * 0.06, radius * 0.85, radius * 0.85 * TILT);
  ctx.strokeStyle = team;
  ctx.lineWidth = Math.max(2, radius * 0.08);
  ctx.shadowColor = team;
  ctx.shadowBlur = radius * 0.3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, radius, radius * TILT, 0, 0, Math.PI * 2);
  ctx.stroke();
  return canvas;
}

/** A framed bust used by DOM cards (shop, bench, tooltips). Returns a data URL. */
export function paintPortrait(sprite: PaintedSprite, background: string, size: number): string {
  const { canvas, ctx } = makeCanvas(size, size);
  const gradient = ctx.createRadialGradient(size / 2, size * 0.35, 0, size / 2, size / 2, size * 0.7);
  gradient.addColorStop(0, mix(background, '#ffffff', 0.15));
  gradient.addColorStop(1, mix(background, '#000000', 0.6));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  // Frame the upper body: the feet fall below the card, like a bust.
  const src = sprite.canvas;
  const fit = (size * 1.55) / src.height;
  const w = src.width * fit;
  const h = src.height * fit;
  ctx.drawImage(src, (size - w) / 2, size * 0.02, w, h);
  return canvas.toDataURL();
}
