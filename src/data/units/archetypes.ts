// Stat archetypes and the builder that turns a short unit row into a full UnitDef.
import type { AbilityDef } from '../../core/content/effects';
import type { BaseStats } from '../../core/content/stats';
import { BodyShape, Gear, UnitRole, type UnitDef, type UnitLook } from '../../core/content/unit';
import { TRAITS } from '../traits';

export const Arch = {
  Tank: 'tank',
  Bruiser: 'bruiser',
  Fighter: 'fighter',
  Marksman: 'marksman',
  Mage: 'mage',
  Support: 'support',
} as const;
export type Arch = (typeof Arch)[keyof typeof Arch];

/** Stats of a 1-cost unit of each archetype. Higher costs scale HP and attack damage. */
const BASE: Record<Arch, BaseStats> = {
  [Arch.Tank]: { hp: 700, attackDamage: 45, attackSpeed: 0.6, range: 1, armor: 40, resist: 30, maxMana: 90, startMana: 40 },
  [Arch.Bruiser]: { hp: 650, attackDamage: 55, attackSpeed: 0.7, range: 1, armor: 30, resist: 25, maxMana: 80, startMana: 20 },
  [Arch.Fighter]: { hp: 550, attackDamage: 60, attackSpeed: 0.8, range: 1, armor: 25, resist: 20, maxMana: 60, startMana: 0 },
  [Arch.Marksman]: { hp: 450, attackDamage: 52, attackSpeed: 0.75, range: 4, armor: 15, resist: 15, maxMana: 70, startMana: 10 },
  [Arch.Mage]: { hp: 450, attackDamage: 38, attackSpeed: 0.7, range: 4, armor: 15, resist: 20, maxMana: 70, startMana: 20 },
  [Arch.Support]: { hp: 500, attackDamage: 35, attackSpeed: 0.65, range: 3, armor: 20, resist: 25, maxMana: 80, startMana: 30 },
};

const HP_BY_COST = [1, 1, 1.15, 1.35, 1.6, 1.9];
const AD_BY_COST = [1, 1, 1.1, 1.25, 1.45, 1.7];
const DEFENSE_PER_COST = 4;

const SHAPE: Record<Arch, BodyShape> = {
  [Arch.Tank]: BodyShape.Humanoid,
  [Arch.Bruiser]: BodyShape.Humanoid,
  [Arch.Fighter]: BodyShape.Humanoid,
  [Arch.Marksman]: BodyShape.Humanoid,
  [Arch.Mage]: BodyShape.Robed,
  [Arch.Support]: BodyShape.Robed,
};

const GEAR: Record<Arch, Gear> = {
  [Arch.Tank]: Gear.Shield,
  [Arch.Bruiser]: Gear.Trident,
  [Arch.Fighter]: Gear.Sword,
  [Arch.Marksman]: Gear.Bow,
  [Arch.Mage]: Gear.Staff,
  [Arch.Support]: Gear.Lantern,
};

const FALLBACK_COLOR = '#8FA3B8';
const TRIM_COLOR = '#F2CC6B';

function traitColor(traitId: string | undefined): string {
  return TRAITS.find((trait) => trait.id === traitId)?.color ?? FALLBACK_COLOR;
}

export function archStats(arch: Arch, cost: number): BaseStats {
  const base = BASE[arch];
  const bonus = (cost - 1) * DEFENSE_PER_COST;
  return {
    ...base,
    hp: Math.round(base.hp * (HP_BY_COST[cost] ?? 1)),
    attackDamage: Math.round(base.attackDamage * (AD_BY_COST[cost] ?? 1)),
    armor: base.armor + bonus,
    resist: base.resist + bonus,
  };
}

interface ShopUnitOptions {
  look?: Partial<UnitLook>;
  unlockId?: string;
  stats?: Partial<BaseStats>;
}

/** A purchasable unit: stats from its archetype and cost, colours from its two traits. */
export function shopUnit(
  id: string,
  cost: number,
  traits: readonly string[],
  arch: Arch,
  ability: AbilityDef,
  options: ShopUnitOptions = {},
): UnitDef {
  return {
    id,
    role: UnitRole.Shop,
    cost,
    traits,
    stats: { ...archStats(arch, cost), ...options.stats },
    ability,
    look: {
      shape: SHAPE[arch],
      gear: GEAR[arch],
      primary: traitColor(traits[0]),
      secondary: traitColor(traits[1]),
      trim: TRIM_COLOR,
      ...options.look,
    },
    unlockId: options.unlockId,
  };
}
