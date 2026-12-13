// Story scene plate: the world backdrop graded and fogged as in battle, with the speaker standing on the ground line. Cached per world, speaker and accent.
import { LIGHT } from '../../config/backdrop';
import { STORY_PLATE } from '../../config/storyVignette';
import type { WorldDef } from '../../core/content/world';
import { makeCanvas } from '../color';
import { paintBackdrop } from './backdrop/paintBackdrop';
import { PORTRAIT_ART } from './portraits';
import { PORTRAIT_SIZE, paintPortrait, type PortraitArt } from './portraits/paint';
import { applyFog, applyGrade, glowBehind, groundShadow, rimLight, vignette } from './storyPlatePass';

const cache = new Map<string, string>();
const ORIGIN = 0;
const HALF = 2;

/** Data URL of a story plate at its native size (the stage scales it with cover and image-rendering: pixelated). */
export function storyPlateUrl(world: WorldDef, speakerId: string, accent: string): string {
  const key = `${world.id}|${speakerId}|${accent}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const url = paintPlate(world, speakerId, accent).toDataURL();
  cache.set(key, url);
  return url;
}

/** The whole backdrop at its design size, with the battle's grade and fog applied. */
function gradedBackdrop(world: WorldDef): HTMLCanvasElement {
  const { width, backdropHeight } = STORY_PLATE;
  const { canvas, ctx } = makeCanvas(width, backdropHeight);
  const backdrop = paintBackdrop(world, width, backdropHeight);
  ctx.drawImage(backdrop.far, ORIGIN, ORIGIN);
  ctx.drawImage(backdrop.near, ORIGIN, ORIGIN);
  applyFog(ctx, world);
  applyGrade(ctx, world);
  return canvas;
}

function paintPlate(world: WorldDef, speakerId: string, accent: string): HTMLCanvasElement {
  const { width, height, bandTop } = STORY_PLATE;
  const full = gradedBackdrop(world);
  const { canvas, ctx } = makeCanvas(width, height);
  ctx.drawImage(full, ORIGIN, bandTop, width, height, ORIGIN, ORIGIN, width, height);
  const art = PORTRAIT_ART[speakerId];
  if (art) standSpeaker(ctx, art, accent, world.palette.base);
  vignette(ctx, world.palette.base);
  return canvas;
}

/** The speaker's art on the ground line: accent glow behind the head, a ground shadow, then the sprite with its rim light. */
function standSpeaker(ctx: CanvasRenderingContext2D, art: PortraitArt, accent: string, shadowColour: string): void {
  const { portraitScale, portraitX, groundY, headY, glowRadius, shadowRx, shadowRy } = STORY_PLATE;
  const size = PORTRAIT_SIZE * portraitScale;
  const cx = portraitX + size / HALF;
  const top = groundY - size;
  glowBehind(ctx, cx, top + size * headY, glowRadius, accent);
  groundShadow(ctx, cx, groundY - 1, shadowRx, shadowRy, shadowColour);
  const sprite = scaledSprite(art, size);
  rimLight(sprite.ctx, accent, LIGHT.x > cx);
  ctx.drawImage(sprite.canvas, portraitX, top);
}

/** The 24 px art scaled by a whole number, nearest-neighbour, on its own canvas. */
function scaledSprite(art: PortraitArt, size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const source = makeCanvas(PORTRAIT_SIZE, PORTRAIT_SIZE);
  source.ctx.putImageData(new ImageData(paintPortrait(art), PORTRAIT_SIZE, PORTRAIT_SIZE), ORIGIN, ORIGIN);
  const out = makeCanvas(size, size);
  out.ctx.imageSmoothingEnabled = false;
  out.ctx.drawImage(source.canvas, ORIGIN, ORIGIN, size, size);
  return out;
}
