// Effects drawn into the sprite's own pixels: melee smear trails, muzzle flashes and cast rings.
import { AttackStyle, type RigLook } from '../../core/content/unit';
import { hexToRgb, type Rgb } from '../../utils/color';
import { jointsFor, reachOf } from './build';
import { AnimState, HIT_FRAME, lerpPose, pose } from './poses';
import { viewer, type PixelBuffer } from './raster';
import { add, DEG, scale, type Vec3 } from './vec';

type Point = [number, number];

const WHITE: Rgb = [255, 255, 255];
const FLASH: Rgb = [255, 200, 90];
const EMBER: Rgb = [255, 150, 60];
const SMOKE: readonly Rgb[] = [
  [140, 146, 150],
  [95, 100, 106],
];
const SMEAR_STEPS = 6;
const MUZZLE_LENGTH = 5;
const SMOKE_PUFFS = 7;
const CAST_RING_FIRST = 2;
const CAST_RING_BURST = 8;
const RING_STEP = 30;
const BURST_STEP = 20;

function setPixel(buf: PixelBuffer, x: number, y: number, c: Rgb, onlyEmpty = false): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const size = buf.box.size;
  if (px < 0 || py < 0 || px >= size || py >= size) return;
  const i = (py * size + px) * 4;
  if (onlyEmpty && buf.rgba[i + 3]) return;
  buf.rgba.set([c[0], c[1], c[2], 255], i);
}

/** Fills a triangle behind the body (only empty pixels); `checker` skips every other pixel. */
function triangle(buf: PixelBuffer, a: Point, b: Point, c: Point, color: Rgb, checker: boolean): void {
  const edge = (p: Point, q: Point, x: number, y: number): number => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  for (let y = Math.floor(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y++) {
    for (let x = Math.floor(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) {
      const w0 = edge(b, c, x + 0.5, y + 0.5);
      const w1 = edge(c, a, x + 0.5, y + 0.5);
      const w2 = edge(a, b, x + 0.5, y + 0.5);
      const inside = (w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0);
      if (inside && !(checker && (x + y) % 2)) setPixel(buf, x, y, color, true);
    }
  }
}

function line(buf: PixelBuffer, a: Point, b: Point, color: Rgb): void {
  const steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) || 1;
  for (let i = 0; i <= steps; i++) setPixel(buf, a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps, color);
}

function smear(buf: PixelBuffer, look: RigLook, toScreen: (v: Vec3) => Point, frame: number, accent: Rgb): void {
  const [inner, tip] = reachOf(look);
  const from = pose(look, AnimState.Attack, frame - 1);
  const to = pose(look, AnimState.Attack, frame);
  const pts: Array<[Point, Point]> = [];
  for (let i = 0; i <= SMEAR_STEPS; i++) {
    const J = jointsFor(look, lerpPose(from, to, i / SMEAR_STEPS));
    pts.push([toScreen(add(J.handR, scale(J.wdR, inner))), toScreen(add(J.handR, scale(J.wdR, tip + 1)))]);
  }
  const fading = frame > HIT_FRAME;
  for (let i = 0; i < SMEAR_STEPS; i++) {
    const [a, b] = pts[i] ?? pts[0]!;
    const [c, d] = pts[i + 1] ?? pts[0]!;
    triangle(buf, a, b, d, accent, fading);
    triangle(buf, a, d, c, accent, fading);
    if (!fading) line(buf, b, d, WHITE);
  }
}

function muzzle(buf: PixelBuffer, tip: Point, beyond: Point): void {
  const dx = beyond[0] - tip[0];
  const dy = beyond[1] - tip[1];
  for (let i = 0; i < MUZZLE_LENGTH; i++) setPixel(buf, beyond[0] + dx * i, beyond[1] + dy * i, i < 2 ? WHITE : FLASH);
  for (const s of [-1, 1]) for (let i = 1; i < 3; i++) setPixel(buf, beyond[0] - dy * i * s + dx, beyond[1] + dx * i * s + dy, EMBER);
}

function smoke(buf: PixelBuffer, tip: Point): void {
  for (let i = 0; i < SMOKE_PUFFS; i++) setPixel(buf, tip[0] + i * 0.8 * (i % 2 ? 1 : -1) + i, tip[1] - i * 0.9, SMOKE[i % 2] ?? WHITE);
}

function castRing(buf: PixelBuffer, tip: Point, frame: number, accent: Rgb): void {
  const burst = frame === HIT_FRAME;
  const radius = burst ? CAST_RING_BURST : CAST_RING_FIRST + frame;
  for (let a = 0; a < 360; a += burst ? BURST_STEP : RING_STEP) {
    setPixel(buf, tip[0] + Math.cos(a * DEG) * radius, tip[1] + Math.sin(a * DEG) * radius, a % 40 ? accent : WHITE);
  }
}

/** Draws attack effects for a frame. Returns the weapon tip in frame pixels (projectile origin). */
export function drawSpriteFx(buf: PixelBuffer, look: RigLook, yaw: number, k: number, frame: number): Point {
  const view = viewer(yaw, k, buf.box);
  const toScreen = (v: Vec3): Point => view.screen(v);
  const J = jointsFor(look, pose(look, AnimState.Attack, frame));
  const [, reach] = reachOf(look);
  const tip = toScreen(add(J.handR, scale(J.wdR, reach)));
  const accent = hexToRgb(look.accent);
  if (look.style === AttackStyle.Melee && (frame === HIT_FRAME || frame === HIT_FRAME + 1)) smear(buf, look, toScreen, frame, accent);
  if (look.style === AttackStyle.Shoot && frame === HIT_FRAME) muzzle(buf, tip, toScreen(add(J.handR, scale(J.wdR, reach + 1))));
  if (look.style === AttackStyle.Shoot && frame === HIT_FRAME + 1) smoke(buf, tip);
  if (look.style === AttackStyle.Cast && frame >= CAST_RING_FIRST && frame <= HIT_FRAME) castRing(buf, tip, frame, accent);
  return tip;
}
