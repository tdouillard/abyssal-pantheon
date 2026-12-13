// Short builders for effect primitives and stat mods, so content tables stay readable.
import { COMBAT } from '../config/combat';
import {
  Affects,
  DamageType,
  EffectKind,
  StatusKind,
  type Effect,
  type Passive,
  type Scaled,
  type TargetRule,
  type Trigger,
} from '../core/content/effects';
import { ModOp, type StatKey, type StatMod } from '../core/content/stats';

/** Seconds to simulation ticks. */
export const sec = (seconds: number): number => Math.round(seconds * COMBAT.ticksPerSecond);

export const add = (stat: StatKey, value: number): StatMod => ({ stat, op: ModOp.Add, value });
export const mul = (stat: StatKey, value: number): StatMod => ({ stat, op: ModOp.Mul, value });

export const magic = (amount: Scaled): Effect => ({ kind: EffectKind.Damage, amount, damageType: DamageType.Magic });
export const trueDamage = (amount: Scaled): Effect => ({ kind: EffectKind.Damage, amount, damageType: DamageType.True });
export const phys = (amount: Scaled, adRatio = 0): Effect => ({
  kind: EffectKind.Damage,
  amount,
  damageType: DamageType.Physical,
  adRatio,
});
export const heal = (amount: Scaled, pctMaxHp = 0): Effect => ({ kind: EffectKind.Heal, amount, pctMaxHp });
export const shield = (amount: Scaled, seconds: number): Effect => ({
  kind: EffectKind.Shield,
  amount,
  durationTicks: sec(seconds),
});
export const stun = (seconds: number): Effect => ({
  kind: EffectKind.Status,
  status: StatusKind.Stun,
  durationTicks: sec(seconds),
});
export const blind = (seconds: number): Effect => ({
  kind: EffectKind.Status,
  status: StatusKind.Blind,
  durationTicks: sec(seconds),
});
export const healBlock = (seconds: number): Effect => ({
  kind: EffectKind.Status,
  status: StatusKind.HealBlock,
  durationTicks: sec(seconds),
});
export const buff = (mods: StatMod[], seconds: number): Effect => ({
  kind: EffectKind.Buff,
  mods,
  durationTicks: sec(seconds),
});
export const poison = (perSecond: Scaled, seconds: number): Effect => ({
  kind: EffectKind.Dot,
  amount: perSecond,
  damageType: DamageType.Magic,
  durationTicks: sec(seconds),
});
export const mana = (amount: number): Effect => ({ kind: EffectKind.Mana, amount });
export const knockback = (distance: number): Effect => ({ kind: EffectKind.Knockback, distance });
export const summon = (unitId: string, count: number): Effect => ({ kind: EffectKind.Summon, unitId, count });
export const areaEnemies = (radius: number, ...effects: Effect[]): Effect => ({
  kind: EffectKind.Area,
  radius,
  affects: Affects.Enemies,
  effects,
});
export const areaAllies = (radius: number, ...effects: Effect[]): Effect => ({
  kind: EffectKind.Area,
  radius,
  affects: Affects.Allies,
  effects,
});

export const passive = (trigger: Trigger, target: TargetRule, effects: Effect[], every?: number): Passive => ({
  trigger,
  target,
  effects,
  every,
});
export const charm = (seconds: number): Effect => ({
  kind: EffectKind.Status,
  status: StatusKind.Charm,
  durationTicks: sec(seconds),
});
