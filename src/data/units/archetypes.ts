// Stat archetypes and the builder that turns a short unit row into a full UnitDef.
import type { AbilityDef } from '../../core/content/effects';
import type { BaseStats } from '../../core/content/stats';
import { AttackStyle, BodyPlan, Extra, HeadPart, UnitRole, WeaponPart, type RigLook, type RigMaterials, type UnitDef } from '../../core/content/unit';
import { shadeHex } from '../../utils/color';
import { TraitId } from '../ids';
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

/** Body, weapon and attack style each archetype starts from. */
const ARCH_RIG: Record<Arch, Pick<RigLook, 'body' | 'weapon' | 'style' | 'extras'>> = {
  [Arch.Tank]: { body: BodyPlan.Brute, weapon: WeaponPart.Anchor, style: AttackStyle.Melee, extras: [Extra.Shield, Extra.Pauldrons] },
  [Arch.Bruiser]: { body: BodyPlan.Brute, weapon: WeaponPart.Trident, style: AttackStyle.Melee, extras: [Extra.Pauldrons] },
  [Arch.Fighter]: { body: BodyPlan.Humanoid, weapon: WeaponPart.Cutlass, style: AttackStyle.Melee, extras: [Extra.Cape] },
  [Arch.Marksman]: { body: BodyPlan.Humanoid, weapon: WeaponPart.Harpoon, style: AttackStyle.Shoot, extras: [] },
  [Arch.Mage]: { body: BodyPlan.Robed, weapon: WeaponPart.Staff, style: AttackStyle.Cast, extras: [] },
  [Arch.Support]: { body: BodyPlan.Robed, weapon: WeaponPart.Lantern, style: AttackStyle.Cast, extras: [] },
};

/** Default head for a unit's first trait, so every unit of an origin shares a silhouette family. */
const TRAIT_HEAD: Record<string, HeadPart> = {
  [TraitId.Tidecaller]: HeadPart.Fish,
  [TraitId.Abyssal]: HeadPart.Angler,
  [TraitId.CoralGuard]: HeadPart.Crab,
  [TraitId.Storm]: HeadPart.Hood,
  [TraitId.Spirit]: HeadPart.Jelly,
  [TraitId.MechDiver]: HeadPart.Helm,
  [TraitId.Leviathankin]: HeadPart.Shark,
  [TraitId.Siren]: HeadPart.Siren,
  [TraitId.DrownedKnight]: HeadPart.Skull,
  [TraitId.AncientSerpent]: HeadPart.Eel,
};

const FALLBACK_COLOR = '#8FA3B8';
const IRON = '#7A868C';
const BRASS = '#C49A45';
/** Skin and cloth are toned down from the bright trait colours so accents still pop. */
const SKIN_SHADE = -0.12;
const TRIM_SHADE = 0.35;
const CLOTH_SHADE = -0.5;
const GLOW_SHADE = 0.45;

function traitColor(traitId: string | undefined): string {
  return TRAITS.find((trait) => trait.id === traitId)?.color ?? FALLBACK_COLOR;
}

/** Materials derived from two colours: the unit's look follows its traits. */
export function materialsFrom(primary: string, secondary: string, metal = IRON): RigMaterials {
  return {
    main: shadeHex(primary, SKIN_SHADE),
    trim: shadeHex(primary, TRIM_SHADE),
    cloth: shadeHex(secondary, CLOTH_SHADE),
    metal,
    glow: shadeHex(secondary, GLOW_SHADE),
  };
}

/** Look override for one unit: any field, with materials merged rather than replaced. */
export type LookOverride = Partial<Omit<RigLook, 'materials'>> & { materials?: Partial<RigMaterials> };

/** Default look from archetype and traits, with an optional override. */
export function rigLook(arch: Arch, traits: readonly string[], override: LookOverride = {}): RigLook {
  const primary = traitColor(traits[0]);
  const secondary = traitColor(traits[1] ?? traits[0]);
  const metal = traits.includes(TraitId.MechDiver) ? BRASS : IRON;
  const base: RigLook = {
    ...ARCH_RIG[arch],
    head: TRAIT_HEAD[traits[0] ?? ''] ?? HeadPart.Fish,
    materials: materialsFrom(primary, secondary, metal),
    accent: primary,
  };
  return { ...base, ...override, materials: { ...base.materials, ...override.materials } };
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
  look?: LookOverride;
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
    archetype: arch,
    cost,
    traits,
    stats: { ...archStats(arch, cost), ...options.stats },
    ability,
    look: rigLook(arch, traits, options.look),
    unlockId: options.unlockId,
  };
}
