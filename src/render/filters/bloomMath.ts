// Pure bloom maths; bloomFilter.ts evaluates the same blur weights and ladder per pixel.
import { BLOOM } from '../../config/postfx';

/** 3x3 [1 2 1] kernel weight for a tap offset (-1..1), summing to 1 over the nine taps. */
export function blurWeight(dx: number, dy: number): number {
  return ((2 - Math.abs(dx)) * (2 - Math.abs(dy))) / 16;
}

/** Quantises a blurred 0..1 brightness into flat glow levels: 0 below the threshold, then `steps` levels up to 1. */
export function bloomLevel(brightness: number, threshold: number = BLOOM.threshold, steps: number = BLOOM.steps): number {
  const boosted = Math.min(1, brightness * BLOOM.boost);
  if (boosted < threshold) return 0;
  return Math.min(1, Math.ceil(((boosted - threshold) / (1 - threshold)) * steps) / steps);
}

/** Size of the small emissive target for a native frame. */
export function bloomSize(width: number, height: number): { width: number; height: number } {
  return { width: Math.ceil(width / BLOOM.downscale), height: Math.ceil(height / BLOOM.downscale) };
}
