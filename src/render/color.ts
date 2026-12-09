// Colour helpers for procedural painting.
import { hexToRgb, mixHex } from '../utils/color';

const HEX_BASE = 16;
const CHANNEL_MAX = 255;

export const rgbOf = hexToRgb;
export const mix = mixHex;

export function rgba(hex: string, alpha: number): string {
  return `rgba(${rgbOf(hex).join(',')},${alpha})`;
}

/** #rrggbb to the 0xRRGGBB number Pixi expects. */
export function toNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), HEX_BASE);
}

/** A CSS design token (e.g. `--danger`) as a Pixi colour, so canvas and DOM share one palette. */
export function tokenColor(token: string, fallback: number): number {
  if (typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return /^#[0-9a-f]{6}$/i.test(value) ? toNumber(value) : fallback;
}

/** #rrggbb to [r, g, b] in 0..1 for shader uniforms. */
export function toUnit(hex: string): [number, number, number] {
  return rgbOf(hex).map((v) => v / CHANNEL_MAX) as [number, number, number];
}

/** Small deterministic hash so procedural art is stable per id. */
export function hashString(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0;
  return hash >>> 0;
}

/** Seeded float generator for painting (not used by the simulation). */
export function paintRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Creates an offscreen 2D canvas. */
export function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return { canvas, ctx };
}

export function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(rx, 0.01), Math.max(ry, 0.01), 0, 0, Math.PI * 2);
  ctx.fill();
}
