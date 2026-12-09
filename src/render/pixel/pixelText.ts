// A tiny bitmap font (3x5 digits, 5x5 status icons) so combat text stays crisp at native resolution.
import type { Texture } from 'pixi.js';
import { makeCanvas } from '../color';
import { pixelTexture } from './spriteCache';

const GLYPHS: Record<string, readonly string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '-': ['...', '...', '###', '...', '...'],
  '—': ['.....', '.....', '#####', '.....', '.....'],
  '!': ['.#.', '.#.', '.#.', '...', '.#.'],
  '✦': ['..#..', '.###.', '#####', '.###.', '..#..'],
  '◐': ['.###.', '##..#', '##..#', '##..#', '.###.'],
  '♥': ['##.##', '#####', '#####', '.###.', '..#..'],
  '✖': ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
};
const HEIGHT = 5;
const GAP = 1;
const OUTLINE = '#0d1418';
const MAX_CACHED = 400;

const cache = new Map<string, Texture>();

function width(text: string): number {
  return [...text].reduce((sum, ch) => sum + (GLYPHS[ch]?.[0]?.length ?? 3) + GAP, -GAP);
}

function stamp(ctx: CanvasRenderingContext2D, text: string, ox: number, oy: number): void {
  let x = ox;
  for (const ch of text) {
    const rows = GLYPHS[ch] ?? [];
    rows.forEach((row, y) => [...row].forEach((cell, dx) => cell === '#' && ctx.fillRect(x + dx, oy + y, 1, 1)));
    x += (rows[0]?.length ?? 3) + GAP;
  }
}

/** Texture of a short string in the pixel font, with a 1 px dark outline. */
export function pixelText(text: string, color: string): Texture {
  const key = `${text}|${color}`;
  let texture = cache.get(key);
  if (texture) return texture;
  const { canvas, ctx } = makeCanvas(width(text) + 2, HEIGHT + 2);
  ctx.fillStyle = OUTLINE;
  for (const [dx, dy] of [
    [0, 1],
    [2, 1],
    [1, 0],
    [1, 2],
  ] as const) {
    stamp(ctx, text, dx, dy);
  }
  ctx.fillStyle = color;
  stamp(ctx, text, 1, 1);
  texture = pixelTexture(canvas);
  if (cache.size >= MAX_CACHED) {
    const [oldKey, old] = cache.entries().next().value as [string, Texture];
    old.destroy(true);
    cache.delete(oldKey);
  }
  cache.set(key, texture);
  return texture;
}
