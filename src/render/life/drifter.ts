// A pooled sprite that drifts with a sine wobble, then wraps around the screen or rises back to its home.
import type { Sprite, Texture } from 'pixi.js';
import { DRIFT, LIFE_DESIGN, LIFE_EDGE } from '../../config/life';
import { boardFade, nativeX, nativeY, pulseAlpha, wrap, type LifeScale } from './geometry';
import type { SpritePool } from './pool';
import type { LifeActor } from './types';

export const DriftMode = { Wrap: 'wrap', Rise: 'rise' } as const;
export type DriftMode = (typeof DriftMode)[keyof typeof DriftMode];

export interface DriftSpec {
  readonly texture: Texture;
  readonly tint: number;
  readonly additive: boolean;
  readonly x: number;
  readonly y: number;
  readonly homeX: number;
  readonly homeY: number;
  readonly vx: number;
  readonly vy: number;
  readonly wobble: number;
  readonly phase: number;
  readonly alpha: number;
  /** Pulse period in seconds; zero for a steady alpha. */
  readonly pulse: number;
  readonly mode: DriftMode;
}

/** A sprite in design space that drifts, wobbles, pulses and fades over the board. */
export class Drifter implements LifeActor {
  private readonly sprite: Sprite;
  private x: number;
  private y: number;

  constructor(
    pool: SpritePool,
    private readonly spec: DriftSpec,
    private readonly scale: LifeScale,
  ) {
    this.sprite = pool.take(spec.texture, spec.tint, spec.additive);
    this.x = spec.x;
    this.y = spec.y;
  }

  update(dt: number, time: number): void {
    const s = this.spec;
    this.x += (s.vx + Math.sin(time * DRIFT.wobbleRate + s.phase) * s.wobble) * dt;
    this.y += s.vy * dt;
    if (s.mode === DriftMode.Rise) this.rise();
    else this.wrapEdges();
    this.sprite.position.set(nativeX(this.x, this.scale), nativeY(this.y, this.scale));
    this.sprite.alpha = pulseAlpha(s.alpha, time, s.pulse, s.phase) * boardFade(this.x, this.y);
  }

  private rise(): void {
    if (this.y >= -LIFE_EDGE) return;
    this.x = this.spec.homeX;
    this.y = this.spec.homeY;
  }

  private wrapEdges(): void {
    this.x = wrap(this.x, -LIFE_EDGE, LIFE_DESIGN.width + LIFE_EDGE);
    this.y = wrap(this.y, -LIFE_EDGE, LIFE_DESIGN.height + LIFE_EDGE);
  }
}
