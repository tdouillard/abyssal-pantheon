// Builds the life actors for one world from its plan: the single list of every life element.
import { spawnAmbient } from './ambient';
import { spawnCreatures } from './creatures';
import { spawnKelp } from './plants';
import type { LifePlan } from './plan';
import { spawnSchools } from './school';
import { spawnSky } from './sky';
import type { LifeActor, SpawnContext } from './types';

/** Every life actor a plan asks for, in draw order (schools first, particles last). */
export function spawnLife(plan: LifePlan, ctx: SpawnContext): LifeActor[] {
  return [
    ...spawnSchools(plan.schools, ctx),
    ...spawnCreatures(plan, ctx),
    ...spawnKelp(plan.kelp, ctx),
    ...spawnSky(plan, ctx),
    ...spawnAmbient(plan, ctx),
  ];
}
