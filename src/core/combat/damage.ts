// Damage, healing, shields and death. The lowest combat layer: it only talks upward through hooks.
import { COMBAT } from '../../config/combat';
import { DamageType, StatusKind } from '../content/effects';
import { hasStatus } from './state';
import { EventKind, type CombatUnit, type Sim } from './types';

/** Fraction of damage that gets through a defensive stat. Negative armor amplifies. */
function mitigation(defense: number): number {
  const k = COMBAT.armorConstant;
  return defense >= 0 ? k / (k + defense) : 2 - k / (k - defense);
}

function defenseFor(unit: CombatUnit, damageType: DamageType): number {
  if (damageType === DamageType.Physical) return unit.stats.armor;
  if (damageType === DamageType.Magic) return unit.stats.resist;
  return 0;
}

function gainManaFromHit(unit: CombatUnit, dealt: number): void {
  if (!unit.ability) return;
  const fromPct = (dealt / unit.stats.hp) * COMBAT.manaPerPctHpLost;
  unit.mana = Math.min(unit.stats.maxMana, unit.mana + Math.min(COMBAT.maxManaFromHit, COMBAT.manaPerHitTaken + fromPct));
}

export function heal(sim: Sim, unit: CombatUnit, amount: number): void {
  if (!unit.alive || amount <= 0 || hasStatus(sim, unit, StatusKind.HealBlock)) return;
  const healed = Math.min(unit.stats.hp - unit.hp, Math.round(amount));
  if (healed <= 0) return;
  unit.hp += healed;
  sim.events.push({ kind: EventKind.Heal, id: unit.id, amount: healed });
}

export function addShield(sim: Sim, unit: CombatUnit, amount: number, durationTicks: number): void {
  unit.shield += Math.round(amount);
  unit.shieldUntil = Math.max(unit.shieldUntil, sim.tick + durationTicks);
  sim.events.push({ kind: EventKind.Shield, id: unit.id, amount: Math.round(amount) });
}

export function kill(sim: Sim, unit: CombatUnit, killer: CombatUnit | null): void {
  if (!unit.alive) return;
  unit.alive = false;
  unit.hp = 0;
  sim.events.push({ kind: EventKind.Death, id: unit.id });
  sim.hooks.onDeath(unit, killer);
}

/** Applies damage after amplification, mitigation and shields. Returns the HP actually removed. */
export function dealDamage(
  sim: Sim,
  source: CombatUnit | null,
  target: CombatUnit,
  rawAmount: number,
  damageType: DamageType,
  crit = false,
): number {
  if (!target.alive || rawAmount <= 0) return 0;
  const amp = source ? 1 + source.stats.damageAmp / 100 : 1;
  let amount = Math.max(1, Math.round(rawAmount * amp * mitigation(defenseFor(target, damageType))));
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  amount -= absorbed;
  const dealt = Math.min(target.hp, amount);
  target.hp -= dealt;
  sim.events.push({ kind: EventKind.Damage, id: target.id, amount: dealt + absorbed, damageType, crit });
  if (source) {
    source.damageDealt += dealt;
    if (source.alive && source.stats.omnivamp > 0) heal(sim, source, (dealt * source.stats.omnivamp) / 100);
  }
  if (target.hp <= 0) kill(sim, target, source);
  else {
    gainManaFromHit(target, dealt);
    sim.hooks.onDamaged(target);
  }
  return dealt;
}
