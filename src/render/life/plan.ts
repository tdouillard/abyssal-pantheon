// Plans which life elements a world gets, and how many, from its motif, biome and quality (pure, no rendering).
import { AMBIENT, BUBBLES, CAUSTICS, FISH, JELLY, KELP, LIFE_DENSITY, RAYS, WHALE } from '../../config/life';
import type { Quality } from '../../config/settings';
import { type WorldDef, Motif } from '../../core/content/world';
import { BiomeId, biomeOf } from '../../data/biomes';
import { WorldId as W } from '../../data/ids';
import { hashString, paintRng } from '../color';

export const Silhouette = { Whale: 'whale', Manta: 'manta', Serpent: 'serpent' } as const;
export type Silhouette = (typeof Silhouette)[keyof typeof Silhouette];

export interface LifePlan {
  /** Fish per school; one school in most worlds, two in the shallows. */
  readonly schools: readonly number[];
  readonly silhouette: Silhouette | null;
  readonly silhouetteWidth: number;
  readonly jellies: number;
  /** Kelp strands, split between the left and right floor edges. */
  readonly kelp: number;
  readonly bubbleColumns: number;
  readonly bubblesPerColumn: number;
  readonly heatShimmer: boolean;
  readonly rays: number;
  readonly rayAlpha: number;
  readonly caustics: number;
  readonly embers: number;
  readonly snow: number;
  readonly glints: number;
  readonly rain: number;
  readonly lightning: boolean;
  readonly spores: number;
  readonly ink: number;
  readonly motes: number;
}

interface Extras {
  readonly embers: number;
  readonly snow: number;
  readonly glints: number;
  readonly rain: number;
  readonly lightning: boolean;
  readonly spores: number;
  readonly ink: number;
  readonly motes: number;
}

/** A count at a quality density: zero stays zero, anything else keeps at least one. */
function scaled(count: number, density: number): number {
  return density > 0 ? Math.max(1, Math.round(count * density)) : 0;
}

/** Fish schools for a world: none in storms, two in the shallows, one elsewhere. */
function schoolsOf(id: string, biome: BiomeId, density: number, rand: () => number): number[] {
  if (density <= 0 || id === W.StormDomain) return [];
  const count = biome === BiomeId.Shallows ? 2 : 1;
  const span = FISH.maxSchool - FISH.minSchool + 1;
  return Array.from({ length: count }, () => scaled(FISH.minSchool + Math.floor(rand() * span), density));
}

/** The distant silhouette that suits a world's motif. */
function silhouetteOf(motif: Motif): Silhouette {
  if (motif === Motif.Vents || motif === Motif.Tentacle) return Silhouette.Serpent;
  if (motif === Motif.Kelp || motif === Motif.Coral) return Silhouette.Manta;
  return Silhouette.Whale;
}

/** Per-world particle types: each named world gets its own weather or glow, the rest get slow motes. */
function extrasOf(id: string, density: number): Extras {
  const none: Extras = { embers: 0, snow: 0, glints: 0, rain: 0, lightning: false, spores: 0, ink: 0, motes: 0 };
  switch (id) {
    case W.HydrothermalForge:
    case W.BloodTide:
      return { ...none, embers: scaled(AMBIENT.embers, density) };
    case W.FrozenAbyss:
      return { ...none, snow: scaled(AMBIENT.snow, density), glints: scaled(AMBIENT.glints, density) };
    case W.StormDomain:
      return { ...none, rain: scaled(AMBIENT.rain, density), lightning: density > 0 };
    case W.BioluminescentCaverns:
      return { ...none, spores: scaled(AMBIENT.spores, density) };
    case W.InkSea:
      return { ...none, ink: scaled(AMBIENT.ink, density) };
    default:
      return { ...none, motes: scaled(AMBIENT.motes, density) };
  }
}

/** Builds the life plan for a world at a quality. Creatures (fish, jellies, silhouettes) follow the creatures flag. */
export function planLife(world: WorldDef, quality: Quality, creatures: boolean): LifePlan {
  const id = world.id;
  const biome = biomeOf(id);
  const density = LIFE_DENSITY[quality];
  const creatureDensity = creatures ? density : 0;
  const rand = paintRng(hashString(id));
  const vents = world.motif === Motif.Vents;
  const shallow = biome === BiomeId.Shallows;
  return {
    schools: schoolsOf(id, biome, creatureDensity, rand),
    silhouette: creatureDensity > 0 ? silhouetteOf(world.motif) : null,
    silhouetteWidth: WHALE.minWidth + Math.floor(rand() * (WHALE.maxWidth - WHALE.minWidth + 1)),
    jellies: world.motif === Motif.Jelly || biome === BiomeId.Abyss ? scaled(JELLY.count, creatureDensity) : 0,
    kelp: world.motif === Motif.Kelp || shallow || biome === BiomeId.Wilds ? scaled(KELP.strands, density) : 0,
    bubbleColumns: density > 0 ? (vents ? BUBBLES.ventColumns : BUBBLES.columns) : 0,
    bubblesPerColumn: scaled(vents ? BUBBLES.ventPerColumn : BUBBLES.perColumn, density),
    heatShimmer: vents && density > 0,
    rays: shallow ? RAYS.shallowCount : RAYS.otherCount,
    rayAlpha: shallow ? RAYS.shallowAlpha : RAYS.otherAlpha,
    caustics: world.depth < CAUSTICS.depthMax ? scaled(CAUSTICS.count, density) : 0,
    ...extrasOf(id, density),
  };
}

/** Sprites the plan asks for. Kept under LIFE_SPRITE_CAP by the tests. */
export function lifeSpriteCount(plan: LifePlan): number {
  const schools = plan.schools.reduce((sum, fish) => sum + fish, 0);
  const bubbles = plan.bubbleColumns * plan.bubblesPerColumn;
  const shimmer = plan.heatShimmer ? plan.bubbleColumns : 0;
  const lightning = plan.lightning ? 1 : 0;
  const silhouette = plan.silhouette ? 1 : 0;
  const fixed = plan.jellies + plan.kelp * KELP.segments + plan.rays + plan.caustics;
  const particles = plan.embers + plan.snow + plan.glints + plan.rain + plan.spores + plan.ink + plan.motes;
  return schools + silhouette + bubbles + shimmer + lightning + fixed + particles;
}
