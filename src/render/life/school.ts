// Fish schools: members hover around a drifting centre, flick their tails and turn now and then.
import type { Sprite, Texture } from 'pixi.js';
import { DRIFT, FISH, LIFE_DESIGN, LIFE_EDGE } from '../../config/life';
import { fishTexture, type FishColors } from './creatureTextures';
import { boardFade, clamp, nativeX, nativeY, range, wrap, type LifeScale } from './geometry';
import type { LifeActor, Rand, SpawnContext } from './types';

const WHITE_TINT = 0xffffff;
const TWO_PI = Math.PI * 2;

interface Member {
  readonly sprite: Sprite;
  readonly first: Texture;
  readonly second: Texture;
  readonly ox: number;
  readonly oy: number;
  readonly phase: number;
}

/** One school: a shared centre that cruises and turns, with fish offset around it. */
class School implements LifeActor {
  private readonly members: Member[] = [];
  private readonly colors: FishColors;
  private readonly scale: LifeScale;
  private x: number;
  private y: number;
  private vx: number;
  private vy = 0;
  private turnIn = 0;

  constructor(
    private readonly ctx: SpawnContext,
    count: number,
  ) {
    this.colors = { body: ctx.colors.fishBody, belly: ctx.colors.fishBelly, tail: ctx.colors.warm };
    this.scale = ctx.scale;
    this.x = range(ctx.rand, 0, LIFE_DESIGN.width);
    this.y = range(ctx.rand, FISH.topY, FISH.bottomY);
    this.vx = (ctx.rand() < 0.5 ? -1 : 1) * FISH.cruiseSpeed;
    for (let i = 0; i < count; i++) this.members.push(this.member());
  }

  update(dt: number, time: number): void {
    this.steer(dt);
    const facing = this.vx < 0 ? -1 : 1;
    for (const member of this.members) this.place(member, time, facing);
  }

  private member(): Member {
    const length = FISH.minLength + Math.floor(this.ctx.rand() * (FISH.maxLength - FISH.minLength + 1));
    const first = fishTexture(this.colors, length, 0);
    const second = fishTexture(this.colors, length, 1);
    const sprite = this.ctx.pool.take(first, WHITE_TINT);
    sprite.anchor.set(0.5);
    return {
      sprite,
      first,
      second,
      ox: range(this.ctx.rand, -FISH.spread, FISH.spread),
      oy: range(this.ctx.rand, -FISH.spread / 2, FISH.spread / 2),
      phase: this.ctx.rand() * TWO_PI,
    };
  }

  private steer(dt: number): void {
    this.turnIn -= dt;
    if (this.turnIn <= 0) this.turn(this.ctx.rand);
    this.x = wrap(this.x + this.vx * dt, -LIFE_EDGE, LIFE_DESIGN.width + LIFE_EDGE);
    this.y = clamp(this.y + this.vy * dt, FISH.topY, FISH.bottomY);
  }

  private turn(rand: Rand): void {
    this.vy = range(rand, -FISH.verticalSpeed, FISH.verticalSpeed);
    if (rand() < FISH.reverseChance) this.vx = -this.vx;
    this.turnIn = range(rand, FISH.turnMinSeconds, FISH.turnMaxSeconds);
  }

  private place(member: Member, time: number, facing: number): void {
    const wobble = FISH.wobble;
    const x = this.x + member.ox + Math.sin(time * DRIFT.wobbleRate + member.phase) * wobble;
    const y = this.y + member.oy + Math.cos(time * DRIFT.wobbleRate + member.phase) * wobble;
    const flick = Math.floor(time / FISH.flickSeconds + member.phase) % 2;
    const texture = flick === 0 ? member.first : member.second;
    if (member.sprite.texture !== texture) member.sprite.texture = texture;
    member.sprite.position.set(nativeX(x, this.scale), nativeY(y, this.scale));
    member.sprite.scale.x = facing;
    member.sprite.alpha = FISH.alpha * boardFade(x, y);
  }
}

/** One school per entry in the plan, each sized by its count. */
export function spawnSchools(sizes: readonly number[], ctx: SpawnContext): LifeActor[] {
  return sizes.map((count) => new School(ctx, count));
}
