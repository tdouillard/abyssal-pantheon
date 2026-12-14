// Pixel passes for the story plate: the battle grade and fog on the backdrop, the accent glow, the ground shadow, the portrait's rim light, and a dithered vignette.
import { BAYER_4, BAYER_MASK, CAMEO_COLOURS, DITHER_LEVELS, STORY_PLATE } from '../../config/storyVignette';
import type { WorldDef } from '../../core/content/world';
import { hexToRgb } from '../../utils/color';
import { fogBands } from '../filters/fogMath';
import { gradePixel, gradeUniforms, type Vec3 } from '../filters/gradeMath';

const ORIGIN = 0;
const CHANNEL = 255;
const RGBA = 4;
const HALF = 2;
const UNIT = 1;
/** Share of the Bayer levels that take the lighter ink in the cameo background (out of 16). */
const CAMEO_DITHER_LEVEL = 6;
/** Rivets sit one native pixel in from each frame corner. */
const RIVET_INSET = 1;

type Rgb = readonly [number, number, number];

/** Bayer threshold (0 to 15) for a pixel: a dithered step switches on where the strength beats it. */
export function ditherAt(x: number, y: number): number {
  return BAYER_4[((y & BAYER_MASK) << HALF) + (x & BAYER_MASK)] ?? ORIGIN;
}

/** Pulls one pixel's colour toward `target` by `mix`. */
function mixInto(px: Uint8ClampedArray, i: number, target: Rgb, mix: number): void {
  for (let c = 0; c < HALF + UNIT; c++) {
    const current = px[i + c] ?? ORIGIN;
    px[i + c] = current + ((target[c] ?? ORIGIN) - current) * mix;
  }
}

/** The battle's grade (lift, gamma, gain) applied per pixel: the same formula as the grade shader. */
export function applyGrade(ctx: CanvasRenderingContext2D, world: WorldDef): void {
  const { width, height } = ctx.canvas;
  const image = ctx.getImageData(ORIGIN, ORIGIN, width, height);
  const px = image.data;
  const uniforms = gradeUniforms(world.grade);
  for (let i = 0; i < px.length; i += RGBA) {
    const rgb: Vec3 = [(px[i] ?? ORIGIN) / CHANNEL, (px[i + 1] ?? ORIGIN) / CHANNEL, (px[i + 2] ?? ORIGIN) / CHANNEL];
    const [r, g, b] = gradePixel(rgb, uniforms);
    px[i] = r * CHANNEL;
    px[i + 1] = g * CHANNEL;
    px[i + 2] = b * CHANNEL;
  }
  ctx.putImageData(image, ORIGIN, ORIGIN);
}

/** The depth fog bands the battle lays over the far backdrop, in the zone's fog colour. */
export function applyFog(ctx: CanvasRenderingContext2D, world: WorldDef): void {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = world.grade.fog;
  for (const band of fogBands(height, world.depth)) {
    ctx.globalAlpha = band.alpha;
    ctx.fillRect(ORIGIN, band.y, width, band.height);
  }
  ctx.globalAlpha = UNIT;
}

/** Dithered warm glow behind the head, in the story accent. */
export function glowBehind(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, accent: string): void {
  const { width, height } = ctx.canvas;
  const image = ctx.getImageData(ORIGIN, ORIGIN, width, height);
  const px = image.data;
  const accentRgb = hexToRgb(accent);
  const x0 = Math.max(ORIGIN, Math.floor(cx - radius));
  const x1 = Math.min(width - UNIT, Math.ceil(cx + radius));
  const y0 = Math.max(ORIGIN, Math.floor(cy - radius));
  const y1 = Math.min(height - UNIT, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / radius;
      if (d >= UNIT) continue;
      const strength = (UNIT - d) * (UNIT - d) * STORY_PLATE.glowStrength;
      if (strength * DITHER_LEVELS <= ditherAt(x, y)) continue;
      mixInto(px, (y * width + x) * RGBA, accentRgb, STORY_PLATE.glowMix);
    }
  }
  ctx.putImageData(image, ORIGIN, ORIGIN);
}

/** Dark dithered background inside the cameo: two ink tones in a Bayer pattern. */
export function cameoBackground(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      ctx.fillStyle = ditherAt(x + px, y + py) < CAMEO_DITHER_LEVEL ? CAMEO_COLOURS.inkHi : CAMEO_COLOURS.ink;
      ctx.fillRect(x + px, y + py, UNIT, UNIT);
    }
  }
}

/** Ornate pixel frame: a dark outline, a lit brass band top-left and a shaded one bottom-right, and bright rivets at the corners. */
export function cameoFrame(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, thickness: number): void {
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const depth = Math.min(px, py, size - UNIT - px, size - UNIT - py);
      if (depth >= thickness) continue;
      const corner = (px === RIVET_INSET || px === size - UNIT - RIVET_INSET) && (py === RIVET_INSET || py === size - UNIT - RIVET_INSET);
      ctx.fillStyle = frameColour(depth, corner, px + py < size - UNIT);
      ctx.fillRect(x + px, y + py, UNIT, UNIT);
    }
  }
}

function frameColour(depth: number, corner: boolean, lit: boolean): string {
  if (depth === ORIGIN) return CAMEO_COLOURS.outline;
  if (corner && depth === RIVET_INSET) return CAMEO_COLOURS.brassHi;
  if (depth === RIVET_INSET) return lit ? CAMEO_COLOURS.brassHi : CAMEO_COLOURS.brassDark;
  return lit ? CAMEO_COLOURS.brass : CAMEO_COLOURS.brassDark;
}

/** One-pixel rim light on the side of the sprite that faces the scene's light, in the accent. */
export function rimLight(ctx: CanvasRenderingContext2D, accent: string, facingRight: boolean): void {
  const { width, height } = ctx.canvas;
  const image = ctx.getImageData(ORIGIN, ORIGIN, width, height);
  const px = image.data;
  const accentRgb = hexToRgb(accent);
  const step = facingRight ? UNIT : -UNIT;
  const alphaAt = (x: number, y: number): number => (x < ORIGIN || x >= width ? ORIGIN : (px[(y * width + x) * RGBA + HALF + UNIT] ?? ORIGIN));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * RGBA;
      if (alphaAt(x, y) === ORIGIN || alphaAt(x + step, y) !== ORIGIN) continue;
      px[i] = accentRgb[0];
      px[i + 1] = accentRgb[1];
      px[i + 2] = accentRgb[2];
    }
  }
  ctx.putImageData(image, ORIGIN, ORIGIN);
}

/** Darkens the edges toward the world's darkest colour, in ordered-dither steps. */
export function vignette(ctx: CanvasRenderingContext2D, colour: string): void {
  const { width, height, vignetteStart, vignetteRange, vignetteMix } = STORY_PLATE;
  const image = ctx.getImageData(ORIGIN, ORIGIN, width, height);
  const px = image.data;
  const target = hexToRgb(colour);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = (x + UNIT / HALF - width / HALF) / (width / HALF);
      const ny = (y + UNIT / HALF - height / HALF) / (height / HALF);
      const edge = Math.min(UNIT, Math.max(ORIGIN, (Math.hypot(nx, ny) - vignetteStart) / vignetteRange));
      if (edge * DITHER_LEVELS <= ditherAt(x, y)) continue;
      mixInto(px, (y * width + x) * RGBA, target, vignetteMix);
    }
  }
  ctx.putImageData(image, ORIGIN, ORIGIN);
}
