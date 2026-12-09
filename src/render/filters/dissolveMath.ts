// Pure dissolve maths: the per-pixel noise the shader uses, and the particle bits shed as pixels vanish.
import { DISSOLVE } from '../../config/postfx';
import type { Rgb } from '../../utils/color';

const ALPHA_CHANNEL = 3;
const RGBA = 4;
const OPAQUE_FROM = 128;

/** A pixel that turned to a particle: where it was, its colour, and when (0..1 of the dissolve) it left. */
export interface DissolveBit {
  readonly x: number;
  readonly y: number;
  readonly color: Rgb;
  readonly delay: number;
  readonly vx: number;
  readonly vy: number;
}

/** 0..1 noise per source pixel; every intermediate stays below 2^24, so float32 shaders compute it exactly. */
export function dissolveNoise(x: number, y: number, seed: number): number {
  const { hash } = DISSOLVE;
  const a = (x * hash.x + y * hash.y + seed * hash.seed) % hash.modulus;
  return ((a * a + hash.mix) % hash.modulus) / hash.modulus;
}

/** Noise blended with height, so a unit crumbles from the head down. `rowFraction` is y / frame height. */
export function dissolveValue(noise: number, rowFraction: number): number {
  return noise * DISSOLVE.noiseWeight + rowFraction * DISSOLVE.heightWeight;
}

/** Pixels with a value under this cut are gone at `amount` (0 = whole, 1 = nothing left). */
export function dissolveCut(amount: number): number {
  return amount * DISSOLVE.spread - DISSOLVE.offset;
}

/** The amount at which a pixel of this value disappears. */
export function vanishAmount(value: number): number {
  return (value + DISSOLVE.offset) / DISSOLVE.spread;
}

/** Picks about `share` of the opaque pixels (thinned to `max`) and gives each a launch time and velocity. */
export function planDissolveBits(rgba: Uint8ClampedArray, size: number, seed: number, rand: () => number): DissolveBit[] {
  const { particles } = DISSOLVE;
  const picked: DissolveBit[] = [];
  for (let i = 0; i < size * size; i++) {
    if ((rgba[i * RGBA + ALPHA_CHANNEL] ?? 0) < OPAQUE_FROM || rand() >= particles.share) continue;
    const x = i % size;
    const y = Math.floor(i / size);
    const delay = Math.min(1, Math.max(0, vanishAmount(dissolveValue(dissolveNoise(x, y, seed), y / size))));
    const color: Rgb = [rgba[i * RGBA] ?? 0, rgba[i * RGBA + 1] ?? 0, rgba[i * RGBA + 2] ?? 0];
    picked.push({ x, y, color, delay, vx: (rand() - 0.5) * particles.speed, vy: -(particles.rise + rand() * particles.riseSpread) });
  }
  const stride = Math.max(1, Math.ceil(picked.length / particles.max));
  return picked.filter((_, index) => index % stride === 0).sort((a, b) => a.delay - b.delay);
}
