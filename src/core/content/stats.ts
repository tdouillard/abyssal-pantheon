// Stat keys and stat modifiers shared by units, items, traits, augments and world rules.

export const StatKey = {
  Hp: 'hp',
  AttackDamage: 'attackDamage',
  AttackSpeed: 'attackSpeed',
  Range: 'range',
  Armor: 'armor',
  Resist: 'resist',
  MaxMana: 'maxMana',
  StartMana: 'startMana',
  AbilityPower: 'abilityPower',
  CritChance: 'critChance',
  Omnivamp: 'omnivamp',
  DamageAmp: 'damageAmp',
  MoveSpeed: 'moveSpeed',
} as const;
export type StatKey = (typeof StatKey)[keyof typeof StatKey];

export type Stats = Record<StatKey, number>;

export const ModOp = { Add: 'add', Mul: 'mul' } as const;
export type ModOp = (typeof ModOp)[keyof typeof ModOp];

/** One stat change. `mul` values are fractions: 0.2 means +20%. */
export interface StatMod {
  readonly stat: StatKey;
  readonly op: ModOp;
  readonly value: number;
}

/** Stats authored on a unit definition. The rest come from config defaults. */
export interface BaseStats {
  readonly hp: number;
  readonly attackDamage: number;
  readonly attackSpeed: number;
  readonly range: number;
  readonly armor: number;
  readonly resist: number;
  readonly maxMana: number;
  readonly startMana: number;
}

/** Applies additive mods first, then multiplicative ones, so order of sources never matters. */
export function applyMods(base: Stats, mods: readonly StatMod[]): Stats {
  const out: Stats = { ...base };
  for (const mod of mods) if (mod.op === ModOp.Add) out[mod.stat] += mod.value;
  const factors: Partial<Record<StatKey, number>> = {};
  for (const mod of mods) if (mod.op === ModOp.Mul) factors[mod.stat] = (factors[mod.stat] ?? 0) + mod.value;
  for (const [stat, factor] of Object.entries(factors) as Array<[StatKey, number]>) {
    out[stat] *= Math.max(0, 1 + factor);
  }
  return out;
}
