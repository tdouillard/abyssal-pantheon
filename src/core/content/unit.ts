// Unit definition: shop units, enemies, summons and boss parts all share this shape.
import type { AbilityDef } from './effects';
import type { BaseStats } from './stats';

export const UnitRole = { Shop: 'shop', Enemy: 'enemy', Summon: 'summon', BossPart: 'bossPart', Reward: 'reward' } as const;
export type UnitRole = (typeof UnitRole)[keyof typeof UnitRole];

export const BodyShape = { Humanoid: 'humanoid', Robed: 'robed', Beast: 'beast', Serpent: 'serpent', Construct: 'construct', Blob: 'blob' } as const;
export type BodyShape = (typeof BodyShape)[keyof typeof BodyShape];

export const Gear = { None: 'none', Shield: 'shield', Sword: 'sword', Staff: 'staff', Trident: 'trident', Bow: 'bow', Lantern: 'lantern' } as const;
export type Gear = (typeof Gear)[keyof typeof Gear];

/** Parameters for the painted-stack placeholder sprite. Final art replaces it through the asset manifest. */
export interface UnitLook {
  readonly shape: BodyShape;
  readonly gear: Gear;
  readonly primary: string;
  readonly secondary: string;
  readonly trim: string;
  readonly scale?: number;
}

export interface UnitDef {
  readonly id: string;
  readonly role: UnitRole;
  /** Shop tier 1 to 5. 0 for units that are never sold. */
  readonly cost: number;
  readonly traits: readonly string[];
  readonly stats: BaseStats;
  readonly ability?: AbilityDef;
  readonly look: UnitLook;
  /** Cannot move (boss parts, totems). */
  readonly immobile?: boolean;
  /** Hidden from the shop until this meta unlock is owned. */
  readonly unlockId?: string;
}
