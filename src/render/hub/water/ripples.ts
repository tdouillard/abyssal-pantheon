// Click splashes on the open sea: rings that spread and fade, and sometimes a fish that leaps out and back.
import { dot, noise } from '../kit';
import type { WaterSplash } from '../types';
import { fadeDot, type WaterFrame } from './frame';
import { WATER_BOTTOM, WATER_TOP, WATER_WIDTH } from './tuning';

export const SPLASH = {
  ringSeconds: 1.3,
  ringGap: 0.28,
  rings: 2,
  maxRadius: 14,
  aspect: 0.35,
  dots: 16,
  jumpSeconds: 0.9,
  jumpHeight: 7,
  jumpSpan: 6,
  /** Share of clicks that also send a fish up. */
  jumpChance: 0.34,
  /** Seconds a splash stays on screen. */
  life: 1.6,
  seed: 83,
} as const;

const MARGIN = 2;
const HALF = 0.5;
const TWO_PI = Math.PI * 2;

/** A splash at a native point, clamped to the water. `serial` makes each click roll its own fish. */
export function makeSplash(x: number, y: number, time: number, serial: number): WaterSplash {
  const jump = noise(serial, Math.round(x), SPLASH.seed) < SPLASH.jumpChance;
  const clampedX = Math.min(WATER_WIDTH - MARGIN, Math.max(MARGIN, x));
  const clampedY = Math.min(WATER_BOTTOM - MARGIN, Math.max(WATER_TOP + MARGIN, y));
  return { x: clampedX, y: clampedY, start: time, jump };
}

/** True while a splash still has something to draw. */
export function splashAlive(splash: WaterSplash, time: number): boolean {
  return time - splash.start < SPLASH.life;
}

/** Draws every splash: its rings, and the leap when it has one. */
export function drawSplashes(frame: WaterFrame, splashes: readonly WaterSplash[]): void {
  for (const splash of splashes) {
    for (let k = 0; k < SPLASH.rings; k++) drawRing(frame, splash, k);
    if (splash.jump) drawLeap(frame, splash);
  }
}

function drawRing(frame: WaterFrame, splash: WaterSplash, index: number): void {
  const p = (frame.time - splash.start - index * SPLASH.ringGap) / SPLASH.ringSeconds;
  if (p < 0 || p >= 1) return;
  const radius = 1 + p * SPLASH.maxRadius;
  for (let i = 0; i < SPLASH.dots; i++) {
    const angle = (i / SPLASH.dots) * TWO_PI;
    fadeDot(frame.ctx, splash.x + Math.cos(angle) * radius, splash.y + Math.sin(angle) * radius * SPLASH.aspect, frame.palette.moonHalo, 1 - p);
  }
}

function drawLeap(frame: WaterFrame, splash: WaterSplash): void {
  const p = (frame.time - splash.start) / SPLASH.jumpSeconds;
  if (p < 0 || p >= 1) return;
  const x = splash.x + (p - HALF) * SPLASH.jumpSpan;
  const y = splash.y - Math.sin(Math.PI * p) * SPLASH.jumpHeight;
  const colour = frame.palette.coral[1];
  for (let dx = -1; dx <= 1; dx++) dot(frame.ctx, x + dx, y, colour);
  dot(frame.ctx, x - 2, y - 1, colour);
  dot(frame.ctx, x + 2, y - 1, frame.palette.coral[2]);
}
