// God rays from the focal light, added per pixel with ordered-dither edges so they read as light, not blur.
import { DESIGN, GROUND, LIGHT, RAYS } from '../../../config/backdrop';
import { bayerLevel } from './dither';
import type { Rand } from './shapes';
import type { ZoneColors } from './zone';

interface Ray {
  readonly x0: number;
  readonly slope: number;
  readonly width: number;
  readonly strength: number;
}

function makeRays(rand: Rand): Ray[] {
  return Array.from({ length: RAYS.count }, () => ({
    x0: LIGHT.x + (rand() - 0.5) * 70,
    slope: (rand() - 0.5) * 0.7,
    width: RAYS.width * (0.6 + rand() * 0.8),
    strength: 0.5 + rand() * 0.5,
  }));
}

/** Coverage of the beams at a design point, 0 outside every beam, fading with depth. */
function coverage(rays: readonly Ray[], x: number, y: number): number {
  let sum = 0;
  for (const r of rays) {
    const centre = r.x0 + r.slope * y;
    const half = r.width + y * RAYS.widthGrowth;
    const d = Math.abs(x - centre) / half;
    if (d < 1) sum += (1 - d) * (1 - d) * r.strength;
  }
  return Math.min(1, sum * (1 - y / GROUND) ** 1.5);
}

/** Adds the rays to the canvas: a pixel is lit with probability equal to its coverage. */
export function paintRays(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  const { width, height } = ctx.canvas;
  const rays = makeRays(rand);
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const sx = width / DESIGN.width;
  const sy = height / DESIGN.height;
  const add = z.light.map((c) => c * RAYS.gain);
  for (let py = 0; py < height; py++) {
    const y = (py + 0.5) / sy;
    if (y >= GROUND) break;
    for (let px = 0; px < width; px++) {
      const v = coverage(rays, (px + 0.5) / sx, y);
      if (v <= bayerLevel(px, py)) continue;
      const i = (py * width + px) * 4;
      data[i] = (data[i] ?? 0) + (add[0] ?? 0);
      data[i + 1] = (data[i + 1] ?? 0) + (add[1] ?? 0);
      data[i + 2] = (data[i + 2] ?? 0) + (add[2] ?? 0);
    }
  }
  ctx.putImageData(image, 0, 0);
}
