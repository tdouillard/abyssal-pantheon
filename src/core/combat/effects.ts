// Interprets effect primitives. Abilities, passives, hazards and world rules all go through here.
import { COMBAT, DEFAULT_STATS } from '../../config/combat';
import { hexDistance, hexNeighbors, type Hex } from '../../utils/hex';
import { Affects, EffectKind, scaled, type Effect, type Passive, type Trigger } from '../content/effects';
import { addShield, dealDamage, heal } from './damage';
import { addBuff, addStatus, isFree, living, nearestFreeHex, recompute, sideOf, spawn } from './state';
import { resolveTargets } from './targeting';
import type { CombatUnit, Sim, Team, UnitSpec } from './types';

/** Who is applying an effect. Hazards and world rules have no source unit. */
export interface EffectContext {
  readonly source: CombatUnit | null;
  readonly side: Team;
  readonly star: number;
}

export function contextOf(sim: Sim, unit: CombatUnit): EffectContext {
  return { source: unit, side: sideOf(sim, unit), star: unit.star };
}

/** Ability power scales every amount a unit produces. */
function power(ctx: EffectContext): number {
  return ctx.source ? ctx.source.stats.abilityPower / DEFAULT_STATS.abilityPower : 1;
}

function knockback(sim: Sim, ctx: EffectContext, target: CombatUnit, distance: number): void {
  if (target.immobile) return;
  const from = ctx.source?.pos ?? target.pos;
  for (let step = 0; step < distance; step++) {
    const options = hexNeighbors(target.pos).filter((hex) => isFree(sim, hex));
    const away = options.sort((a, b) => hexDistance(b, from) - hexDistance(a, from))[0];
    if (!away || hexDistance(away, from) <= hexDistance(target.pos, from)) return;
    target.pos = away;
  }
  recompute(sim, target);
}

function summon(sim: Sim, ctx: EffectContext, origin: Hex, unitId: string, count: number): void {
  const def = sim.content.units.get(unitId);
  for (let i = 0; i < count; i++) {
    const pos = nearestFreeHex(sim, origin);
    if (!pos) return;
    const spec: UnitSpec = {
      defId: unitId,
      team: ctx.side,
      star: ctx.star,
      pos,
      stats: { ...DEFAULT_STATS, ...def.stats, hp: def.stats.hp * ctx.star, attackDamage: def.stats.attackDamage * ctx.star },
      passives: [],
      ability: def.ability,
      immobile: def.immobile,
    };
    spawn(sim, spec, true);
  }
}

function areaTargets(sim: Sim, ctx: EffectContext, center: Hex, radius: number, affects: Affects): CombatUnit[] {
  return living(sim).filter((unit) => {
    if (hexDistance(center, unit.pos) > radius) return false;
    const sameSide = sideOf(sim, unit) === ctx.side;
    return affects === Affects.Allies ? sameSide : !sameSide;
  });
}

function applyOne(sim: Sim, ctx: EffectContext, target: CombatUnit, effect: Effect): void {
  if (!target.alive && effect.kind !== EffectKind.Area && effect.kind !== EffectKind.Summon) return;
  switch (effect.kind) {
    case EffectKind.Damage: {
      const fromAd = ctx.source ? ctx.source.stats.attackDamage * (effect.adRatio ?? 0) : 0;
      dealDamage(sim, ctx.source, target, scaled(effect.amount, ctx.star) * power(ctx) + fromAd, effect.damageType);
      return;
    }
    case EffectKind.Heal:
      heal(sim, target, scaled(effect.amount, ctx.star) * power(ctx) + target.stats.hp * (effect.pctMaxHp ?? 0));
      return;
    case EffectKind.Shield:
      addShield(sim, target, scaled(effect.amount, ctx.star) * power(ctx), effect.durationTicks);
      return;
    case EffectKind.Status:
      addStatus(sim, target, effect.status, effect.durationTicks);
      return;
    case EffectKind.Buff:
      addBuff(sim, target, effect.mods, effect.durationTicks);
      return;
    case EffectKind.Dot:
      target.dots.push({
        perTick: scaled(effect.amount, ctx.star) * power(ctx),
        damageType: effect.damageType,
        nextAt: sim.tick + COMBAT.dotTickInterval,
        until: sim.tick + effect.durationTicks,
        sourceId: ctx.source?.id ?? null,
      });
      return;
    case EffectKind.Mana:
      if (target.ability) target.mana = Math.min(target.stats.maxMana, target.mana + effect.amount);
      return;
    case EffectKind.Knockback:
      knockback(sim, ctx, target, effect.distance);
      return;
    case EffectKind.Summon:
      summon(sim, ctx, target.pos, effect.unitId, effect.count);
      return;
    case EffectKind.Area:
      for (const unit of areaTargets(sim, ctx, target.pos, effect.radius, effect.affects)) {
        applyEffects(sim, ctx, unit, effect.effects);
      }
  }
}

export function applyEffects(sim: Sim, ctx: EffectContext, target: CombatUnit, effects: readonly Effect[]): void {
  for (const effect of effects) applyOne(sim, ctx, target, effect);
}

/** Runs one passive: resolves its targets from the owner's point of view and applies its effects. */
export function runPassive(sim: Sim, owner: CombatUnit, passive: Passive): void {
  const ctx = contextOf(sim, owner);
  for (const target of resolveTargets(sim, owner, passive.target)) applyEffects(sim, ctx, target, passive.effects);
}

/** Fires every passive of a unit that matches a trigger. */
export function firePassives(sim: Sim, owner: CombatUnit, trigger: Trigger, matches?: (passive: Passive) => boolean): void {
  for (const passive of owner.passives) {
    if (passive.trigger === trigger && (!matches || matches(passive))) runPassive(sim, owner, passive);
  }
}
