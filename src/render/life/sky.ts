// Light shafts from the surface and storm lightning, drawn behind the board.
import type { Sprite } from 'pixi.js';
import { LIFE_DESIGN, LIGHTNING, RAYS } from '../../config/life';
import { toNumber } from '../color';
import { boardFade, nativeX, nativeY, pulseAlpha, range, type LifeScale } from './geometry';
import type { LifePlan } from './plan';
import { dotTexture, rayTexture } from './textures';
import type { LifeActor, Rand, SpawnContext } from './types';

const WHITE_TINT = 0xffffff;
const TWO_PI = Math.PI * 2;

/** A light shaft that sways slowly and breathes in and out. */
class Ray implements LifeActor {
  private readonly sprite: Sprite;
  private readonly scale: LifeScale;

  constructor(
    ctx: SpawnContext,
    private readonly homeX: number,
    private readonly alpha: number,
    private readonly phase: number,
  ) {
    this.scale = ctx.scale;
    this.sprite = ctx.pool.take(rayTexture(), toNumber(ctx.colors.light), true);
  }

  update(_dt: number, time: number): void {
    const x = this.homeX + Math.sin(time * RAYS.swaySpeed + this.phase) * RAYS.sway;
    this.sprite.position.set(nativeX(x, this.scale), nativeY(RAYS.top, this.scale));
    this.sprite.alpha = pulseAlpha(this.alpha, time, RAYS.pulseSeconds, this.phase) * boardFade(x, RAYS.fadeY);
  }
}

/** A full-width white wash on a random timer; decays after each strike. */
class Lightning implements LifeActor {
  private readonly sprite: Sprite;
  private untilNext: number;
  private flash = 0;

  constructor(
    ctx: SpawnContext,
    private readonly rand: Rand,
  ) {
    this.sprite = ctx.pool.take(dotTexture(1), WHITE_TINT);
    this.sprite.scale.set(ctx.width, ctx.height);
    this.sprite.alpha = 0;
    this.untilNext = range(rand, LIGHTNING.minGapSeconds, LIGHTNING.maxGapSeconds);
  }

  update(dt: number): void {
    this.untilNext -= dt;
    if (this.untilNext <= 0) {
      this.flash = LIGHTNING.flashAlpha;
      this.untilNext = range(this.rand, LIGHTNING.minGapSeconds, LIGHTNING.maxGapSeconds);
    }
    this.flash = Math.max(0, this.flash - LIGHTNING.decayPerSecond * dt);
    this.sprite.alpha = this.flash;
  }
}

/** Rays spread evenly across the top of the screen, jittered, plus lightning for storm worlds. */
export function spawnSky(plan: LifePlan, ctx: SpawnContext): LifeActor[] {
  const rays: LifeActor[] = Array.from({ length: plan.rays }, (_, index) => {
    const home = ((index + 0.5) * LIFE_DESIGN.width) / plan.rays + range(ctx.rand, -RAYS.spread, RAYS.spread);
    return new Ray(ctx, home, plan.rayAlpha, range(ctx.rand, 0, TWO_PI));
  });
  return plan.lightning ? [...rays, new Lightning(ctx, ctx.rand)] : rays;
}
