// Unit definition: shop units, enemies, summons and boss parts all share this shape.
import type { AbilityDef } from './effects';
import type { BaseStats } from './stats';

export const UnitRole = { Shop: 'shop', Enemy: 'enemy', Summon: 'summon', BossPart: 'bossPart', Reward: 'reward' } as const;
export type UnitRole = (typeof UnitRole)[keyof typeof UnitRole];

/** Which model builder assembles the unit's pixel rig. */
export const BodyPlan = {
  Humanoid: 'humanoid',
  Brute: 'brute',
  Robed: 'robed',
  Serpent: 'serpent',
  Fish: 'fish',
  Crab: 'crab',
  Blob: 'blob',
} as const;
export type BodyPlan = (typeof BodyPlan)[keyof typeof BodyPlan];

export const HeadPart = {
  Crab: 'crab',
  Fish: 'fish',
  Shark: 'shark',
  Skull: 'skull',
  Jelly: 'jelly',
  Helm: 'helm',
  Knight: 'knight',
  Hood: 'hood',
  Eel: 'eel',
  Angler: 'angler',
  Siren: 'siren',
} as const;
export type HeadPart = (typeof HeadPart)[keyof typeof HeadPart];

export const WeaponPart = {
  None: 'none',
  Anchor: 'anchor',
  Cutlass: 'cutlass',
  Trident: 'trident',
  Staff: 'staff',
  Harpoon: 'harpoon',
  Lantern: 'lantern',
  Claws: 'claws',
} as const;
export type WeaponPart = (typeof WeaponPart)[keyof typeof WeaponPart];

export const AttackStyle = { Melee: 'melee', Shoot: 'shoot', Cast: 'cast' } as const;
export type AttackStyle = (typeof AttackStyle)[keyof typeof AttackStyle];

/** Optional parts layered onto a body plan. */
export const Extra = {
  Carapace: 'carapace',
  Pauldrons: 'pauldrons',
  ClawOffhand: 'clawOffhand',
  Shield: 'shield',
  Tanks: 'tanks',
  Kelp: 'kelp',
  Cape: 'cape',
  Crest: 'crest',
  Fins: 'fins',
  Spikes: 'spikes',
} as const;
export type Extra = (typeof Extra)[keyof typeof Extra];

/** Base colours (#rrggbb) the rig turns into hue-shifted ramps. */
export interface RigMaterials {
  /** Skin, scales or shell. */
  readonly main: string;
  /** Lighter secondary surface (belly, chitin edges, bone). */
  readonly trim: string;
  readonly cloth: string;
  readonly metal: string;
  /** Emissive eyes, orbs and lanterns. */
  readonly glow: string;
}

/** Parameters for the generated pixel rig. Final sprite sheets replace it through the asset manifest. */
export interface RigLook {
  readonly body: BodyPlan;
  readonly head: HeadPart;
  readonly weapon: WeaponPart;
  readonly style: AttackStyle;
  readonly materials: RigMaterials;
  readonly extras?: readonly Extra[];
  /** Colour of slash smears, muzzle flashes and cast rings. */
  readonly accent: string;
  readonly scale?: number;
}

/** Stat archetype of a shop unit. Sets its default row in the team planner. */
export const Archetype = {
  Tank: 'tank',
  Bruiser: 'bruiser',
  Fighter: 'fighter',
  Marksman: 'marksman',
  Mage: 'mage',
  Support: 'support',
} as const;
export type Archetype = (typeof Archetype)[keyof typeof Archetype];

export interface UnitDef {
  readonly id: string;
  readonly role: UnitRole;
  /** Only shop units have one; enemies and summons leave it unset. */
  readonly archetype?: Archetype;
  /** Shop tier 1 to 5. 0 for units that are never sold. */
  readonly cost: number;
  readonly traits: readonly string[];
  readonly stats: BaseStats;
  readonly ability?: AbilityDef;
  readonly look: RigLook;
  /** Cannot move (boss parts, totems). */
  readonly immobile?: boolean;
  /** Hidden from the shop until this meta unlock is owned. */
  readonly unlockId?: string;
}
