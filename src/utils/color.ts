// Pure #rrggbb colour helpers shared by content data and the renderer.

const HEX_BASE = 16;
const CHANNEL_MAX = 255;
const BLACK = '#000000';
const WHITE = '#ffffff';

export type Rgb = [number, number, number];

/** #rrggbb to [r, g, b] in 0..255. */
export function hexToRgb(hex: string): Rgb {
  const pairs = hex.replace('#', '').match(/../g) ?? [];
  return [0, 1, 2].map((i) => parseInt(pairs[i] ?? '0', HEX_BASE)) as Rgb;
}

/** [r, g, b] in 0..255 to #rrggbb. */
export function rgbToHex(rgb: readonly number[]): string {
  return `#${rgb
    .map((v) =>
      Math.round(Math.min(CHANNEL_MAX, Math.max(0, v)))
        .toString(HEX_BASE)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** Mixes two #rrggbb colours. t = 0 gives a, t = 1 gives b. */
export function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v + ((B[i] ?? 0) - v) * t));
}

/** Darkens (negative) or lightens (positive) a colour by mixing toward black or white. */
export function shadeHex(hex: string, amount: number): string {
  return amount < 0 ? mixHex(hex, BLACK, -amount) : mixHex(hex, WHITE, amount);
}
