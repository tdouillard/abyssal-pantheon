// Opaque night sky: dithered gradient, sparse stars, the mood's moon and halo, and abyss aurora curtains.
import { hexToRgb, type Rgb } from '../../../utils/color';
import { bayer, noise } from '../kit';
import { HUB_LINES, HUB_NATIVE, HubMoodId, hubCanvas, type HubMood, type HubPalette } from '../types';
import { MOON } from './geometry';

const SKY_MID_ROW = 110;
const STAR_ROWS = 120;
const STAR_CHANCE = 0.004;
const STAR_SEED = 17;
const HALO_STRENGTH = 0.8;
const HALO_LEVELS = 4;
const STORM_MOON_MIX = 0.5;
const DISC_SHADE = 0.3;
const DISC_DEEP = 0.6;
const RING_RADIUS = 26;
const AURORA_ROWS = 120;
const AURORA_X = [96, 318, 508] as const;
const PLUS_STARS = [
  [58, 40],
  [176, 14],
  [404, 58],
  [566, 22],
] as const;

interface RowColour {
  readonly a: Rgb;
  readonly b: Rgb;
  readonly f: number;
}

function lerp(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Two-colour dither band per row: skyTop to skyMid, then skyMid to skyHorizon. */
function skyRows(p: HubPalette): RowColour[] {
  const top = hexToRgb(p.skyTop);
  const mid = hexToRgb(p.skyMid);
  const hor = hexToRgb(p.skyHorizon);
  const midT = SKY_MID_ROW / HUB_LINES.horizon;
  const rows: RowColour[] = [];
  for (let y = 0; y < HUB_NATIVE.height; y++) {
    const t = Math.min(1, y / HUB_LINES.horizon);
    rows.push(t <= midT ? { a: top, b: mid, f: t / midT } : { a: mid, b: hor, f: Math.min(1, (t - midT) / (1 - midT)) });
  }
  return rows;
}

function writePixel(data: Uint8ClampedArray, x: number, y: number, c: Rgb): void {
  const i = (y * HUB_NATIVE.width + x) * 4;
  data[i] = c[0];
  data[i + 1] = c[1];
  data[i + 2] = c[2];
  data[i + 3] = 255;
}

function readPixel(data: Uint8ClampedArray, x: number, y: number): Rgb {
  const i = (y * HUB_NATIVE.width + x) * 4;
  return [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
}

function fillGradient(data: Uint8ClampedArray, rows: RowColour[]): void {
  for (let y = 0; y < HUB_NATIVE.height; y++) {
    const row = rows[y];
    if (!row) continue;
    for (let x = 0; x < HUB_NATIVE.width; x++) writePixel(data, x, y, bayer(x, y) < row.f ? row.b : row.a);
  }
}

/** Soft halo: each pixel leans toward the halo colour by a dithered, quantised falloff. */
function paintHalo(data: Uint8ClampedArray, p: HubPalette, strength: number): void {
  const halo = hexToRgb(p.moonHalo);
  for (let y = MOON.y - MOON.halo; y <= MOON.y + MOON.halo; y++) {
    for (let x = MOON.x - MOON.halo; x <= MOON.x + MOON.halo; x++) {
      const d = Math.hypot(x - MOON.x, y - MOON.y) / MOON.halo;
      if (d >= 1 || y < 0) continue;
      const level = (1 - d) * (1 - d) * HALO_STRENGTH * strength * HALO_LEVELS;
      const lo = Math.floor(level);
      const k = (lo + (bayer(x, y) < level - lo ? 1 : 0)) / HALO_LEVELS;
      if (k > 0) writePixel(data, x, y, lerp(readPixel(data, x, y), halo, k));
    }
  }
}

function paintDisc(data: Uint8ClampedArray, p: HubPalette, moonColour: Rgb): void {
  const moon = moonColour;
  const shade = lerp(moon, hexToRgb(p.moonHalo), DISC_SHADE);
  const deep = lerp(moon, hexToRgb(p.moonHalo), DISC_DEEP);
  const maria = [
    { x: MOON.x - 8, y: MOON.y - 6, r: 5 },
    { x: MOON.x + 7, y: MOON.y + 7, r: 4 },
    { x: MOON.x - 2, y: MOON.y + 10, r: 3 },
  ];
  for (let y = MOON.y - MOON.radius; y <= MOON.y + MOON.radius; y++) {
    for (let x = MOON.x - MOON.radius; x <= MOON.x + MOON.radius; x++) {
      const dx = x - MOON.x;
      const dy = y - MOON.y;
      if (Math.hypot(dx, dy) > MOON.radius - 0.5) continue;
      const light = (-dx * 0.6 - dy * 0.6) / MOON.radius;
      let c = light > 0.2 ? moon : light > -0.4 ? shade : deep;
      if (maria.some((m) => Math.hypot(x - m.x, y - m.y) < m.r)) c = shade;
      writePixel(data, x, y, c);
    }
  }
}

/** Dotted ring around the drowned moon, the abyss mood's signature. */
function paintRing(data: Uint8ClampedArray, p: HubPalette): void {
  const ring = hexToRgb(p.glow[1]);
  for (let y = MOON.y - RING_RADIUS - 1; y <= MOON.y + RING_RADIUS + 1; y++) {
    for (let x = MOON.x - RING_RADIUS - 1; x <= MOON.x + RING_RADIUS + 1; x++) {
      const d = Math.hypot(x - MOON.x, y - MOON.y);
      if (Math.abs(d - RING_RADIUS) < 0.7 && bayer(x, y) < 0.5) writePixel(data, x, y, ring);
    }
  }
}

/** Vertical aurora curtains in glow and coral, fading toward the horizon and dithered. */
function paintAurora(data: Uint8ClampedArray, p: HubPalette): void {
  const colours = [p.glow[0], p.glow[1], p.coral[0]];
  AURORA_X.forEach((baseX, k) => {
    const colour = hexToRgb(colours[k] ?? p.glow[0]);
    for (let y = 0; y < AURORA_ROWS; y++) {
      const cx = baseX + Math.sin(y * 0.045 + k * 1.7) * 12;
      const hw = 5 + 3 * (1 - y / AURORA_ROWS);
      for (let x = Math.floor(cx - hw); x <= cx + hw; x++) {
        const dx = Math.abs(x - cx);
        const density = (1 - dx / hw) * (1 - y / AURORA_ROWS) * 0.9;
        if (density > 0 && bayer(x, y) < density) writePixel(data, x, y, colour);
      }
    }
  });
}

function paintStars(data: Uint8ClampedArray, p: HubPalette): void {
  const stars = hexToRgb(p.stars);
  for (let y = 0; y < STAR_ROWS; y++) {
    for (let x = 0; x < HUB_NATIVE.width; x++) {
      if (Math.hypot(x - MOON.x, y - MOON.y) < MOON.halo) continue;
      if (noise(x, y, STAR_SEED) > 1 - STAR_CHANCE) writePixel(data, x, y, stars);
    }
  }
  for (const [px, py] of PLUS_STARS) {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) writePixel(data, px + (dx ?? 0), py + (dy ?? 0), stars);
  }
}

/** Opaque 640x360 sky for a mood: gradient, halo, moon (or drowned moon), aurora and stars. Static. */
export function paintSky(mood: HubMood): HTMLCanvasElement {
  const { canvas, ctx } = hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height);
  const image = ctx.createImageData(HUB_NATIVE.width, HUB_NATIVE.height);
  const data = image.data;
  const p = mood.palette;
  const storm = mood.id === HubMoodId.Storm;
  fillGradient(data, skyRows(p));
  if (mood.id === HubMoodId.Abyss) paintAurora(data, p);
  paintHalo(data, p, storm ? STORM_MOON_MIX : 1);
  const moonRgb = storm ? lerp(hexToRgb(p.moon), hexToRgb(p.skyMid), STORM_MOON_MIX) : hexToRgb(p.moon);
  paintDisc(data, p, moonRgb);
  if (mood.id === HubMoodId.Abyss) paintRing(data, p);
  paintStars(data, p);
  ctx.putImageData(image, 0, 0);
  return canvas;
}
