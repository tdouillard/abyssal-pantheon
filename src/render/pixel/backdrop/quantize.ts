// Reduces a painted canvas to a small palette (k-means), with light ordered dithering and stray-pixel cleanup.
import { paintRng } from '../../color';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BAYER_SIZE = 4;
const BAYER_LEVELS = 16;
/** Dither strength in 0..255 channel units: enough to break bands, not enough to look noisy. */
const DITHER = 14;
const DITHER_CENTER = 0.47;
const ITERATIONS = 7;
const SAMPLES = 9000;
const ALPHA_CUT = 128;
const SEED = 5;

type Color = [number, number, number];

function nearest(palette: Color[], r: number, g: number, b: number): number {
  let best = 0;
  let bestDist = Infinity;
  for (let k = 0; k < palette.length; k++) {
    const c = palette[k] as Color;
    const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = k;
    }
  }
  return best;
}

function train(data: Uint8ClampedArray, opaque: number[], colors: number): Color[] {
  const rand = paintRng(SEED);
  const pick = (): number => (opaque[Math.floor(rand() * opaque.length)] ?? 0) * 4;
  const palette: Color[] = Array.from({ length: colors }, () => {
    const i = pick();
    return [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
  });
  for (let it = 0; it < ITERATIONS; it++) {
    const sums = palette.map(() => [0, 0, 0, 0]);
    for (let s = 0; s < SAMPLES; s++) {
      const i = pick();
      const sum = sums[nearest(palette, data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0)] as number[];
      sum[0]! += data[i] ?? 0;
      sum[1]! += data[i + 1] ?? 0;
      sum[2]! += data[i + 2] ?? 0;
      sum[3]! += 1;
    }
    sums.forEach((sum, k) => {
      if (sum[3]) palette[k] = [sum[0]! / sum[3], sum[1]! / sum[3], sum[2]! / sum[3]];
    });
  }
  return palette;
}

/** Replaces pixels that differ from all four neighbours with the neighbours' majority. */
function cleanup(index: Int16Array, width: number, height: number): void {
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const v = index[i] ?? -1;
      if (v < 0) continue;
      const around = [index[i - 1], index[i + 1], index[i - width], index[i + width]] as number[];
      if (around.some((n) => n === v)) continue;
      const majority = around.find((n) => n >= 0 && around.filter((m) => m === n).length >= 2);
      if (majority !== undefined) index[i] = majority;
    }
  }
}

/** Quantises the canvas in place. Transparent pixels stay transparent; partial alpha becomes on or off. */
export function quantize(ctx: CanvasRenderingContext2D, colors: number): void {
  const { width, height } = ctx.canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const opaque: number[] = [];
  for (let i = 0; i < width * height; i++) if ((data[i * 4 + 3] ?? 0) >= ALPHA_CUT) opaque.push(i);
  if (opaque.length === 0) return;
  const palette = train(data, opaque, colors);
  const index = new Int16Array(width * height).fill(-1);
  for (const i of opaque) {
    const x = i % width;
    const y = Math.floor(i / width);
    const bias = ((BAYER[(x % BAYER_SIZE) + (y % BAYER_SIZE) * BAYER_SIZE] ?? 0) / BAYER_LEVELS - DITHER_CENTER) * DITHER;
    index[i] = nearest(palette, (data[i * 4] ?? 0) + bias, (data[i * 4 + 1] ?? 0) + bias, (data[i * 4 + 2] ?? 0) + bias);
  }
  cleanup(index, width, height);
  for (let i = 0; i < width * height; i++) {
    const k = index[i] ?? -1;
    if (k < 0) {
      data[i * 4 + 3] = 0;
      continue;
    }
    const c = palette[k] as Color;
    data.set([c[0], c[1], c[2], 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
}
