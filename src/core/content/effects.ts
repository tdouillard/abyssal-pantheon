// Effect primitives. Every ability, item passive, trait bonus and hazard is a list of these.
import type { StatMod } from './stats';

export const EffectKind = {
  Damage: 'damage',
  Heal: 'heal',
  Shield: 'shield',
  Status: 'status',
  Buff: 'buff',
  Dot: 'dot',
  Mana: 'mana',
  Knockback: 'knockback',
  Summon: 'summon',
  Area: 'area',
} as const;
export type EffectKind = (typeof EffectKind)[keyof typeof EffectKind];

export const DamageType = { Physical: 'physical', Magic: 'magic', True: 'true' } as const;
export type DamageType = (typeof DamageType)[keyof typeof DamageType];

export const StatusKind = { Stun: 'stun', Blind: 'blind', HealBlock: 'healBlock', Charm: 'charm' } as const;
export type StatusKind = (typeof StatusKind)[keyof typeof StatusKind];

export const Affects = { Enemies: 'enemies', Allies: 'allies' } as const;
export type Affects = (typeof Affects)[keyof typeof Affects];

/** A flat value, or one value per star level (1, 2, 3). */
export type Scaled = number | readonly [number, number, number];

export type Effect =
  | { kind: typeof EffectKind.Damage; amount: Scaled; damageType: DamageType; adRatio?: number }
  | { kind: typeof EffectKind.Heal; amount: Scaled; pctMaxHp?: number }
  | { kind: typeof EffectKind.Shield; amount: Scaled; durationTicks: number }
  | { kind: typeof EffectKind.Status; status: StatusKind; durationTicks: number }
  | { kind: typeof EffectKind.Buff; mods: readonly StatMod[]; durationTicks: number }
  | { kind: typeof EffectKind.Dot; amount: Scaled; damageType: DamageType; durationTicks: number }
  | { kind: typeof EffectKind.Mana; amount: number }
  | { kind: typeof EffectKind.Knockback; distance: number }
  | { kind: typeof EffectKind.Summon; unitId: string; count: number }
  | { kind: typeof EffectKind.Area; radius: number; affects: Affects; effects: readonly Effect[] };

export const TargetRule = {
  Self: 'self',
  CurrentTarget: 'currentTarget',
  LowestHpAlly: 'lowestHpAlly',
  LowestHpEnemy: 'lowestHpEnemy',
  FarthestEnemy: 'farthestEnemy',
  DensestEnemy: 'densestEnemy',
  RandomEnemy: 'randomEnemy',
  AllEnemies: 'allEnemies',
  AllAllies: 'allAllies',
} as const;
export type TargetRule = (typeof TargetRule)[keyof typeof TargetRule];

/** A unit's mana ability. Its display name is the i18n key `ability.<unitId>`. */
export interface AbilityDef {
  readonly target: TargetRule;
  readonly effects: readonly Effect[];
}

export const Trigger = {
  CombatStart: 'combatStart',
  OnAttack: 'onAttack',
  OnCast: 'onCast',
  OnDeath: 'onDeath',
  OnKill: 'onKill',
  Periodic: 'periodic',
  HpBelow: 'hpBelow',
} as const;
export type Trigger = (typeof Trigger)[keyof typeof Trigger];

/** Triggered effect list. `every` is an attack count, a tick period, or an HP fraction, by trigger. */
export interface Passive {
  readonly trigger: Trigger;
  readonly every?: number;
  readonly target: TargetRule;
  readonly effects: readonly Effect[];
}

/** What any modifier source (item, trait tier, augment, world rule) can grant a unit. */
export interface ModifierBundle {
  readonly mods?: readonly StatMod[];
  readonly passives?: readonly Passive[];
}

/** Resolves a Scaled value for a star level (1-based). */
export function scaled(value: Scaled, star: number): number {
  if (typeof value === 'number') return value;
  return value[Math.min(star, value.length) - 1] ?? value[0];
}
