// Pixel item icons: the item's glyph rasterised at 16x16 with hard alpha, shown upscaled with nearest-neighbour.
// A stand-in for hand-drawn 16x16 icons; a manifest file can replace it later.
import { makeCanvas } from '../color';

const SIZE = 16;
const FONT_SIZE = '13px';
/** Emoji font stack, from the --font-emoji design token. */
const fontFamily = (): string => getComputedStyle(document.documentElement).getPropertyValue('--font-emoji').trim() || 'sans-serif';
const ALPHA_CUT = 110;
const OPAQUE = 255;
const BASELINE = 9;

const cache = new Map<string, string>();

/** Data URL of a 16x16 pixel icon for an item glyph. */
export function itemIconUrl(glyph: string): string {
  let url = cache.get(glyph);
  if (url) return url;
  const { canvas, ctx } = makeCanvas(SIZE, SIZE);
  ctx.font = `${FONT_SIZE} ${fontFamily()}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, SIZE / 2, BASELINE);
  const image = ctx.getImageData(0, 0, SIZE, SIZE);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = (image.data[i] ?? 0) > ALPHA_CUT ? OPAQUE : 0;
  ctx.putImageData(image, 0, 0);
  url = canvas.toDataURL();
  cache.set(glyph, url);
  return url;
}
