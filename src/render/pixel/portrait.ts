// Speaker portraits: painted once from small palettes into 24x24 canvases and cached as data URLs.
import { makeCanvas } from '../color';
import { PORTRAIT_ART } from './portraits';
import { PORTRAIT_SIZE, paintPortrait } from './portraits/paint';

const cache = new Map<string, string>();

/** Data URL of a speaker's portrait (24x24, show with image-rendering: pixelated). Empty string for an unknown speaker. */
export function portraitUrl(speakerId: string): string {
  const cached = cache.get(speakerId);
  if (cached !== undefined) return cached;
  const art = PORTRAIT_ART[speakerId];
  if (!art) return '';
  const { canvas, ctx } = makeCanvas(PORTRAIT_SIZE, PORTRAIT_SIZE);
  ctx.putImageData(new ImageData(paintPortrait(art), PORTRAIT_SIZE, PORTRAIT_SIZE), 0, 0);
  const url = canvas.toDataURL();
  cache.set(speakerId, url);
  return url;
}
