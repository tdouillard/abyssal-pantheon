// Team colours, DOM portraits cropped from the pixel rig, and pixel base rings under units.
import type { Texture } from 'pixi.js';
import type { UnitDef } from '../core/content/unit';
import { hexToRgb } from '../utils/color';
import { makeCanvas } from './color';
import { AnimState } from './pixel/poses';
import { Facing, pixelsToCanvas, pixelTexture, renderFrame } from './pixel/spriteCache';

/** Team colours, mirrored by --team-player and --team-enemy in tokens.css. */
export const TEAM_COLOR = { player: '#35E0C8', enemy: '#FF4D5E' } as const;
/** Dark slate backing behind unit portraits in the UI. */
export const PORTRAIT_BG = '#1d2a33';

/** Portrait: a square crop from the top of the sprite's bounds (head and shoulders), upscaled 2x. */
const PORTRAIT = { min: 30, share: 0.62, margin: 2, out: 88 } as const;
const RING_SHADOW = 'rgba(0,0,0,0.4)';
const RING_STEP_DEG = 4;

const portraits = new Map<string, string>();
const rings = new Map<string, Texture>();

/** Bounding box of the non-transparent pixels. */
function opaqueBounds(rgba: Uint8ClampedArray, size: number): { x: number; y: number; w: number; h: number } {
  let [x0, y0, x1, y1] = [size, size, 0, 0];
  for (let i = 0; i < size * size; i++) {
    if (!rgba[i * 4 + 3]) continue;
    const x = i % size;
    const y = Math.floor(i / size);
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  return x1 < x0 ? { x: 0, y: 0, w: size, h: size } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Data URL bust for shop cards, the bench and tooltips: front view, idle, no rim light. */
export function unitPortrait(def: UnitDef, background: string): string {
  const key = `${def.id}:${background}`;
  let url = portraits.get(key);
  if (url) return url;
  const frame = renderFrame(def, Facing.South, AnimState.Idle, 0, null);
  const box = opaqueBounds(frame.rgba, frame.box.size);
  const crop = Math.max(PORTRAIT.min, Math.round(Math.max(box.w, box.h) * PORTRAIT.share));
  const source = pixelsToCanvas(frame.rgba, frame.box.size);
  const { canvas, ctx } = makeCanvas(PORTRAIT.out, PORTRAIT.out);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, PORTRAIT.out, PORTRAIT.out);
  ctx.drawImage(source, Math.round(box.x + box.w / 2 - crop / 2), box.y - PORTRAIT.margin, crop, crop, 0, 0, PORTRAIT.out, PORTRAIT.out);
  url = canvas.toDataURL();
  portraits.set(key, url);
  return url;
}

/** Pixel ellipse ring with a soft shadow, sized to the hex. */
export function ringTexture(enemy: boolean, rx: number, ry: number): Texture {
  const key = `${enemy ? 'e' : 'p'}:${rx}:${ry}`;
  let texture = rings.get(key);
  if (texture) return texture;
  const w = rx * 2 + 3;
  const h = ry * 2 + 3;
  const { canvas, ctx } = makeCanvas(w, h);
  const cx = rx + 1;
  const cy = ry + 1;
  ctx.fillStyle = RING_SHADOW;
  for (let dy = -ry + 1; dy <= ry - 1; dy++) {
    const half = Math.round((rx - 2) * Math.sqrt(1 - (dy / ry) ** 2));
    ctx.fillRect(cx - half, cy + dy, half * 2, 1);
  }
  const [r, g, b] = hexToRgb(enemy ? TEAM_COLOR.enemy : TEAM_COLOR.player);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  for (let a = 0; a < 360; a += RING_STEP_DEG) {
    const rad = (a * Math.PI) / 180;
    ctx.fillRect(Math.round(cx + Math.cos(rad) * rx), Math.round(cy + Math.sin(rad) * ry), 1, 1);
  }
  texture = pixelTexture(canvas);
  rings.set(key, texture);
  return texture;
}
