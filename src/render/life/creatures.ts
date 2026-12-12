// Jellyfish drifting through the mid water, and one rare silhouette that crosses the far background.
import type { Sprite, Texture } from 'pixi.js';
import { JELLY, LIFE_DESIGN, LIFE_EDGE, WHALE } from '../../config/life';
import { jellyTexture, silhouetteTexture } from './creatureTextures';
import { boardFade, nativeX, nativeY, range, wrap, type LifeScale } from './geometry';
import type { LifePlan, Silhouette } from './plan';
import type { LifeActor, SpawnContext } from './types';

const WHITE_TINT = 0xffffff;
const TWO_PI = Math.PI * 2;

/** A jellyfish: a slow drift, a bob, and a four-frame bell pulse. */
class Jelly implements LifeActor {
  private readonly sprite: Sprite;
  private readonly frames: Texture[];
  private readonly scale: LifeScale;
  private readonly homeY: number;
  private readonly phase: number;
  private x: number;

  constructor(ctx: SpawnContext, colour: string) {
    this.scale = ctx.scale;
    this.frames = Array.from({ length: JELLY.frames }, (_, frame) => jellyTexture(colour, frame));
    this.sprite = ctx.pool.take(this.frames[0] ?? jellyTexture(colour, 0), WHITE_TINT);
    this.x = range(ctx.rand, 0, LIFE_DESIGN.width);
    this.homeY = range(ctx.rand, JELLY.minY, JELLY.maxY);
    this.phase = ctx.rand() * JELLY.frames;
  }

  update(dt: number, time: number): void {
    this.x = wrap(this.x + JELLY.driftSpeed * dt, -LIFE_EDGE, LIFE_DESIGN.width + LIFE_EDGE);
    const y = this.homeY + Math.sin((time * TWO_PI) / JELLY.bobSeconds + this.phase) * JELLY.bobPixels;
    const texture = this.frames[Math.floor(time / JELLY.frameSeconds + this.phase) % JELLY.frames];
    if (texture && this.sprite.texture !== texture) this.sprite.texture = texture;
    this.sprite.position.set(nativeX(this.x, this.scale), nativeY(y, this.scale));
    this.sprite.alpha = JELLY.alpha * boardFade(this.x, y);
  }
}

/** A dark silhouette that crosses the far water once every 30 to 60 seconds. */
class Passing implements LifeActor {
  private readonly sprite: Sprite;
  private readonly scale: LifeScale;
  private untilNext: number;
  private progress = -1;
  private from = 0;
  private to = 0;

  constructor(
    private readonly ctx: SpawnContext,
    kind: Silhouette,
    width: number,
  ) {
    this.scale = ctx.scale;
    this.sprite = ctx.pool.take(silhouetteTexture(kind, width, ctx.colors.silhouette), WHITE_TINT);
    this.sprite.anchor.set(0.5);
    this.sprite.renderable = false;
    this.untilNext = range(ctx.rand, WHALE.minGapSeconds, WHALE.maxGapSeconds);
  }

  update(dt: number): void {
    if (this.progress < 0) {
      this.untilNext -= dt;
      if (this.untilNext <= 0) this.start();
      return;
    }
    this.progress += dt / WHALE.crossSeconds;
    if (this.progress >= 1) {
      this.stop();
      return;
    }
    const x = this.from + (this.to - this.from) * this.progress;
    this.sprite.position.set(nativeX(x, this.scale), nativeY(WHALE.y, this.scale));
    this.sprite.alpha = WHALE.alpha * Math.sin(Math.PI * this.progress);
  }

  private start(): void {
    const leftToRight = this.ctx.rand() < 0.5;
    const off = WHALE.maxWidth;
    this.from = leftToRight ? -off : LIFE_DESIGN.width + off;
    this.to = leftToRight ? LIFE_DESIGN.width + off : -off;
    this.sprite.scale.x = leftToRight ? 1 : -1;
    this.sprite.renderable = true;
    this.progress = 0;
  }

  private stop(): void {
    this.progress = -1;
    this.sprite.renderable = false;
    this.untilNext = range(this.ctx.rand, WHALE.minGapSeconds, WHALE.maxGapSeconds);
  }
}

/** Jellyfish and the rare silhouette, as the plan asks for them. */
export function spawnCreatures(plan: LifePlan, ctx: SpawnContext): LifeActor[] {
  const out: LifeActor[] = Array.from({ length: plan.jellies }, () => new Jelly(ctx, ctx.colors.accent));
  if (plan.silhouette) out.push(new Passing(ctx, plan.silhouette, plan.silhouetteWidth));
  return out;
}
