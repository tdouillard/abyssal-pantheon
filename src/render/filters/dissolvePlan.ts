// Reads a unit frame's pixels and plans the particles it sheds while the dissolve filter eats it.
import { paintRng } from '../color';
import type { Point } from '../layout';
import type { UnitFrame } from '../pixel/spriteCache';
import { planDissolveBits, type DissolveBit } from './dissolveMath';

export interface DissolvePlan {
  /** Screen position of the frame's top-left pixel. */
  readonly origin: Point;
  readonly bits: readonly DissolveBit[];
}

/** Null when the frame has no readable canvas (nothing to shed). */
export function planDissolve(frame: UnitFrame, feet: Point, seed: number): DissolvePlan | null {
  const source = frame.texture.source.resource;
  if (!(source instanceof HTMLCanvasElement)) return null;
  const ctx = source.getContext('2d');
  if (!ctx) return null;
  const { size, ox, oy } = frame.box;
  const rgba = ctx.getImageData(0, 0, size, size).data;
  return { origin: { x: feet.x - ox, y: feet.y - oy }, bits: planDissolveBits(rgba, size, seed, paintRng(seed + 1)) };
}
