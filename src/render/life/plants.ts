// Kelp strands rooted on the left and right floor edges; each segment sways with the strand's phase.
import type { Sprite, Texture } from 'pixi.js';
import { KELP, LIFE_DESIGN, LIFE_FLOOR_Y } from '../../config/life';
import { boardFade, nativeX, nativeY, range, swayOffset, type LifeScale } from './geometry';
import { kelpTexture } from './textures';
import type { LifeActor, SpawnContext } from './types';

const WHITE_TINT = 0xffffff;
const TWO_PI = Math.PI * 2;

/** One kelp strand: a column of segments that bends further from the root. */
class Strand implements LifeActor {
  private readonly sprites: Sprite[] = [];
  private readonly scale: LifeScale;

  constructor(
    ctx: SpawnContext,
    private readonly rootX: number,
    private readonly rootY: number,
    private readonly phase: number,
    texture: Texture,
  ) {
    this.scale = ctx.scale;
    for (let i = 0; i < KELP.segments; i++) this.sprites.push(ctx.pool.take(texture, WHITE_TINT));
  }

  update(_dt: number, time: number): void {
    for (let i = 0; i < this.sprites.length; i++) {
      const sprite = this.sprites[i];
      if (!sprite) continue;
      const x = this.rootX + swayOffset(time, this.phase, i);
      const y = this.rootY - (i + 1) * KELP.segmentHeight;
      sprite.position.set(nativeX(x, this.scale), nativeY(y, this.scale));
      sprite.alpha = KELP.alpha * boardFade(x, y);
    }
  }
}

/** Strands alternate between the left and right edges, moving inward as the count grows. */
export function spawnKelp(count: number, ctx: SpawnContext): LifeActor[] {
  const texture = kelpTexture(ctx.colors.kelp, ctx.colors.kelpShade);
  return Array.from({ length: count }, (_, index) => {
    const inset = Math.floor(index / 2) * KELP.spacing;
    const x = index % 2 === 0 ? KELP.edgeInset + inset : LIFE_DESIGN.width - KELP.edgeInset - inset;
    return new Strand(ctx, x, LIFE_FLOOR_Y + KELP.rootDrop, range(ctx.rand, 0, TWO_PI), texture);
  });
}
