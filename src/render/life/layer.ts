// The animated life layer behind the board: fish, jellies, kelp, rays, bubbles and weather, planned per world.
import { Container } from 'pixi.js';
import type { Quality } from '../../config/settings';
import type { WorldDef } from '../../core/content/world';
import { hashString, paintRng } from '../color';
import { lifeColors } from './colors';
import { scaleFor } from './geometry';
import { planLife } from './plan';
import { SpritePool } from './pool';
import { spawnLife } from './spawn';
import type { LifeActor } from './types';

/** Salt so the life layout differs from the backdrop's seeded painting of the same world. */
const LIFE_SEED_SALT = 0x51f3;

export class LifeLayer {
  /** Child of the world root, placed behind the lamps and the board; hidden on the ship deck. */
  readonly container = new Container();
  private readonly pool = new SpritePool(this.container);
  private actors: LifeActor[] = [];
  private time = 0;

  /** Rebuilds the layer for a world, native size, quality and creature toggle. Layouts are seeded, so a rebuild repeats. */
  configure(world: WorldDef, width: number, height: number, quality: Quality, creatures: boolean): void {
    this.pool.clear();
    const plan = planLife(world, quality, creatures);
    const rand = paintRng(hashString(world.id) ^ LIFE_SEED_SALT);
    const scale = scaleFor(width, height);
    this.actors = spawnLife(plan, { pool: this.pool, scale, rand, colors: lifeColors(world), width, height });
  }

  /** Advances every actor by dt seconds. */
  update(dt: number): void {
    this.time += dt;
    for (const actor of this.actors) actor.update(dt, this.time);
  }
}
