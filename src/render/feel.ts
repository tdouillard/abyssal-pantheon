// Render-only juice state: decaying trauma shake and hit-stop. Reads no sim state and never steps the sim.
import { FEEL, MAX_TRAUMA, MS_PER_SECOND } from '../config/feel';
import { Quality, type Settings } from '../config/settings';
import type { Point } from './layout';

/** Juice runs only above Low quality and when the screen-shake setting is on. */
export function feelEnabled(settings: Pick<Settings, 'quality' | 'impactFlashes'>): boolean {
  return settings.quality !== Quality.Low && settings.impactFlashes;
}

/** Snaps a shake offset to whole native pixels. */
export function snapOffset(trauma: number, noise: Point, maxPx: number = FEEL.shake.maxOffsetPx): Point {
  const strength = trauma * trauma * maxPx;
  return { x: Math.round(noise.x * strength) || 0, y: Math.round(noise.y * strength) || 0 };
}

/** Squash-and-stretch scale at `elapsedMs` into an attack; eases out and lands exactly on 1. */
export function squashScale(elapsedMs: number): Point {
  const left = 1 - elapsedMs / FEEL.squash.durationMs;
  if (left <= 0) return { x: 1, y: 1 };
  const amount = FEEL.squash.attackScale * left * left;
  return { x: 1 + amount, y: 1 - amount };
}

export class Feel {
  trauma = 0;
  private stopLeft = 0;
  private enabled = true;

  constructor(private readonly random: () => number = Math.random) {}

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.reset();
  }

  reset(): void {
    this.trauma = 0;
    this.stopLeft = 0;
  }

  addTrauma(amount: number): void {
    if (this.enabled) this.trauma = Math.min(MAX_TRAUMA, this.trauma + amount);
  }

  /** Freezes render playback for `ms`; longer stops win, they do not stack. */
  hitStop(ms: number): void {
    if (this.enabled) this.stopLeft = Math.max(this.stopLeft, ms / MS_PER_SECOND);
  }

  get frozen(): boolean {
    return this.stopLeft > 0;
  }

  /** Real-time step: decays trauma and returns the playback dt (0 while frozen). */
  tick(dt: number): number {
    this.trauma = Math.max(0, this.trauma - FEEL.shake.decayPerSec * dt);
    const frozenFor = Math.min(dt, this.stopLeft);
    this.stopLeft -= frozenFor;
    return dt - frozenFor;
  }

  /** Current whole-pixel shake offset. */
  offset(): Point {
    if (this.trauma <= 0) return { x: 0, y: 0 };
    return snapOffset(this.trauma, { x: this.random() * 2 - 1, y: this.random() * 2 - 1 });
  }
}
