// Pixel glyph icons: an emoji rasterised at a small square size with hard alpha, shown upscaled with nearest-neighbour.
// A stand-in for hand-drawn icons; a manifest file can replace it later.
import { makeCanvas } from '../color';

/** Item icons in inventory, tooltips and bench slots. */
export const ITEM_ICON_SIZE = 16;
/** Trait glyphs inside unit badges: the smallest size at which the emoji still reads at 640x360. */
export const BADGE_ICON_SIZE = 13;
/** Glyph font size and baseline as fractions of the icon size (13 px and 9 px at 16 px). */
const FONT_RATIO = 13 / 16;
const BASELINE_RATIO = 9 / 16;
const ALPHA_CUT = 110;
const OPAQUE = 255;

const canvases = new Map<string, HTMLCanvasElement>();
const urls = new Map<string, string>();

/** Emoji font stack, from the --font-emoji design token. */
const fontFamily = (): string => getComputedStyle(document.documentElement).getPropertyValue('--font-emoji').trim() || 'sans-serif';

/** Canvas with the glyph rasterised at `size` x `size` pixels and hard alpha (cached per glyph and size). */
export function glyphCanvas(glyph: string, size: number): HTMLCanvasElement {
  const key = `${size}|${glyph}`;
  const cached = canvases.get(key);
  if (cached) return cached;
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.font = `${size * FONT_RATIO}px ${fontFamily()}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, size / 2, size * BASELINE_RATIO);
  const image = ctx.getImageData(0, 0, size, size);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = (image.data[i] ?? 0) > ALPHA_CUT ? OPAQUE : 0;
  ctx.putImageData(image, 0, 0);
  canvases.set(key, canvas);
  return canvas;
}

/** Data URL of a 16x16 pixel icon for an item glyph. */
export function itemIconUrl(glyph: string): string {
  let url = urls.get(glyph);
  if (url) return url;
  url = glyphCanvas(glyph, ITEM_ICON_SIZE).toDataURL();
  urls.set(glyph, url);
  return url;
}
