// Software rasteriser: ellipsoids into a small depth-buffered pixel grid, shaded with colour ramps.
import type { Rgb } from '../../utils/color';
import type { Prim } from './model';
import { SHADE_TONES, TONE, toneOf } from './ramp';
import { add, dot, normalize, scale, type Vec3 } from './vec';

/** Camera looks slightly down so heads and shoulders show their tops. */
const PITCH = 18 * (Math.PI / 180);
const LIGHT: Vec3 = normalize([-0.5, 0.7, 0.55]);
const HALF: Vec3 = normalize(add(LIGHT, [0, 0, 1]));
const AMBIENT = 0.2;
const SPECULAR = 0.94;
const GLOW_FACING = 0.55;
/** Tiny checker bias on band edges: a hint of dithering, never noise. */
const DITHER = 0.15;
const EMPTY_DEPTH = -1e9;

export interface Glow {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly color: Rgb;
}

/** Frame geometry: square size and where the feet sit. */
export interface FrameBox {
  readonly size: number;
  readonly ox: number;
  readonly oy: number;
}

export interface PixelBuffer {
  readonly box: FrameBox;
  readonly rgba: Uint8ClampedArray;
  readonly depth: Float32Array;
  readonly part: Int16Array;
  readonly tone: Int8Array;
  readonly ramp: Int16Array;
  readonly glows: Glow[];
}

export interface Viewer {
  rot: (v: Vec3) => Vec3;
  /** Model point to frame pixel coordinates. */
  screen: (v: Vec3) => [number, number];
}

/** Model-to-view transform for a facing (yaw in radians, 0 faces the camera) and size scale. */
export function viewer(yaw: number, k: number, box: FrameBox): Viewer {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(PITCH);
  const sp = Math.sin(PITCH);
  const rot = (v: Vec3): Vec3 => {
    const x = v[0] * cy + v[2] * sy;
    const z = -v[0] * sy + v[2] * cy;
    return [x, v[1] * cp - z * sp, v[1] * sp + z * cp];
  };
  return {
    rot,
    screen: (v) => {
      const p = scale(rot(v), k);
      return [box.ox + p[0], box.oy - p[1]];
    },
  };
}

function shadeTone(p: Prim, n: Vec3, q: Vec3, px: number, py: number): number {
  if (p.glow) return n[2] > GLOW_FACING ? TONE.Lightest : TONE.Lightest - 1;
  const light = AMBIENT + (1 - AMBIENT) * Math.max(0, dot(n, LIGHT));
  let t = Math.floor(light * (SHADE_TONES - 0.4) + ((px + py) % 2 ? DITHER : -DITHER));
  if (p.pattern) t += p.pattern(q);
  t = Math.min(TONE.Lightest, Math.max(TONE.Darkest, t));
  return p.metal && dot(n, HALF) > SPECULAR ? TONE.Specular : t;
}

/** Draws one primitive into the buffer; returns how many pixels it won. */
function drawPrim(buf: PixelBuffer, p: Prim, index: number, view: Viewer, k: number): number {
  const { size, ox, oy } = buf.box;
  const c = scale(view.rot(p.c), k);
  const [a0, a1, a2] = [view.rot(p.frame[0]), view.rot(p.frame[1]), view.rot(p.frame[2])];
  const [r0, r1, r2] = [p.r[0] * k, p.r[1] * k, p.r[2] * k];
  const [k0, k1, k2] = [a0[2] / r0, a1[2] / r1, a2[2] / r2];
  const a = k0 * k0 + k1 * k1 + k2 * k2;
  const reach = Math.max(r0, r1, r2);
  let hits = 0;
  const x0 = Math.max(0, Math.floor(ox + c[0] - reach) - 1);
  const x1 = Math.min(size, Math.ceil(ox + c[0] + reach) + 1);
  const y0 = Math.max(0, Math.floor(oy - c[1] - reach) - 1);
  const y1 = Math.min(size, Math.ceil(oy - c[1] + reach) + 1);
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const dx = px + 0.5 - ox - c[0];
      const dy = oy - (py + 0.5) - c[1];
      const b0 = (a0[0] * dx + a0[1] * dy) / r0;
      const b1 = (a1[0] * dx + a1[1] * dy) / r1;
      const b2 = (a2[0] * dx + a2[1] * dy) / r2;
      const b = 2 * (b0 * k0 + b1 * k1 + b2 * k2);
      const disc = b * b - 4 * a * (b0 * b0 + b1 * b1 + b2 * b2 - 1);
      if (disc < 0) continue;
      const z = (-b + Math.sqrt(disc)) / (2 * a);
      const i = py * size + px;
      const depth = c[2] + z;
      if (depth <= (buf.depth[i] ?? 0)) continue;
      const q: Vec3 = [b0 + k0 * z, b1 + k1 * z, b2 + k2 * z];
      const n = normalize(add(add(scale(a0, q[0] / r0), scale(a1, q[1] / r1)), scale(a2, q[2] / r2)));
      const tone = shadeTone(p, n, q, px, py);
      const ramp = p.alt && p.altRamp !== undefined && p.alt(q) ? p.altRamp : p.ramp;
      const color = toneOf(ramp, tone);
      buf.depth[i] = depth;
      buf.part[i] = index;
      buf.tone[i] = tone;
      buf.ramp[i] = ramp;
      buf.rgba.set([color[0], color[1], color[2], 255], i * 4);
      hits++;
    }
  }
  if (p.glow && hits) buf.glows.push({ x: ox + c[0], y: oy - c[1], r: p.glow * k, color: toneOf(p.ramp, TONE.Lightest) });
  return hits;
}

export function raster(prims: readonly Prim[], yaw: number, k: number, box: FrameBox): PixelBuffer {
  const n = box.size * box.size;
  const buf: PixelBuffer = {
    box,
    rgba: new Uint8ClampedArray(n * 4),
    depth: new Float32Array(n).fill(EMPTY_DEPTH),
    part: new Int16Array(n).fill(-1),
    tone: new Int8Array(n),
    ramp: new Int16Array(n),
    glows: [],
  };
  const view = viewer(yaw, k, box);
  prims.forEach((p, index) => drawPrim(buf, p, index, view, k));
  return buf;
}
