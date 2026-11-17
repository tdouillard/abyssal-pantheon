// Target selection, range and line-of-sight checks, and pathfinding toward a target.
import { COMBAT } from '../../config/combat';
import { hexDistance, hexKey, hexLineBetween, hexNeighbors, type Hex } from '../../utils/hex';
import { TargetRule } from '../content/effects';
import { FeatureKind, RuleKind } from '../content/world';
import { alliesOf, enemiesOf, isFree, unitById } from './state';
import type { CombatUnit, Sim } from './types';

/** Attack range after world rules (the Hadal Trench caps it). */
export function effectiveRange(sim: Sim, unit: CombatUnit): number {
  const range = Math.max(COMBAT.meleeRange, Math.round(unit.stats.range));
  return sim.rule.kind === RuleKind.RangeCap ? Math.min(range, sim.rule.range) : range;
}

function losBlocked(sim: Sim, from: Hex, to: Hex): boolean {
  return hexLineBetween(from, to).some((hex) => sim.features.get(hexKey(hex)) === FeatureKind.Kelp);
}

/** True when `unit`, standing on `from`, could hit `target`. */
export function canHitFrom(sim: Sim, unit: CombatUnit, from: Hex, target: CombatUnit): boolean {
  const range = effectiveRange(sim, unit);
  if (hexDistance(from, target.pos) > range) return false;
  return range <= COMBAT.meleeRange || !losBlocked(sim, from, target.pos);
}

function nearest(unit: CombatUnit, candidates: CombatUnit[]): CombatUnit | undefined {
  let best: CombatUnit | undefined;
  let bestDistance = Infinity;
  for (const candidate of candidates) {
    const distance = hexDistance(unit.pos, candidate.pos);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}

/** Keeps the current target while it stays hittable, otherwise picks the nearest enemy. */
export function acquireTarget(sim: Sim, unit: CombatUnit): CombatUnit | undefined {
  const enemies = enemiesOf(sim, unit);
  const current = unitById(sim, unit.targetId);
  if (current?.alive && enemies.includes(current) && canHitFrom(sim, unit, unit.pos, current)) return current;
  const target = nearest(unit, enemies);
  unit.targetId = target?.id ?? null;
  return target;
}

const hpFraction = (unit: CombatUnit): number => unit.hp / unit.stats.hp;

function minBy(units: CombatUnit[], score: (unit: CombatUnit) => number): CombatUnit[] {
  let best: CombatUnit | undefined;
  let bestScore = Infinity;
  for (const unit of units) {
    const value = score(unit);
    if (value < bestScore) {
      best = unit;
      bestScore = value;
    }
  }
  return best ? [best] : [];
}

/** Resolves a target rule to concrete units, from the point of view of `unit`. */
export function resolveTargets(sim: Sim, unit: CombatUnit, rule: TargetRule): CombatUnit[] {
  const enemies = enemiesOf(sim, unit);
  const allies = alliesOf(sim, unit);
  switch (rule) {
    case TargetRule.Self:
      return [unit];
    case TargetRule.CurrentTarget: {
      const current = unitById(sim, unit.targetId);
      return current?.alive ? [current] : minBy(enemies, (enemy) => hexDistance(unit.pos, enemy.pos));
    }
    case TargetRule.LowestHpAlly:
      return minBy(allies, hpFraction);
    case TargetRule.LowestHpEnemy:
      return minBy(enemies, hpFraction);
    case TargetRule.FarthestEnemy:
      return minBy(enemies, (enemy) => -hexDistance(unit.pos, enemy.pos));
    case TargetRule.DensestEnemy:
      return minBy(enemies, (enemy) => -enemies.filter((other) => hexDistance(enemy.pos, other.pos) <= 1).length);
    case TargetRule.RandomEnemy:
      return enemies.length > 0 ? [sim.rng.pick(enemies)] : [];
    case TargetRule.AllEnemies:
      return enemies;
    case TargetRule.AllAllies:
      return allies;
  }
}

/** First hex of the shortest free path to any hex from which the target can be hit. */
export function nextStep(sim: Sim, unit: CombatUnit, target: CombatUnit): Hex | null {
  const firstStep = new Map<string, Hex>();
  const queue: Hex[] = [];
  for (const hex of hexNeighbors(unit.pos)) {
    if (!isFree(sim, hex)) continue;
    firstStep.set(hexKey(hex), hex);
    queue.push(hex);
  }
  let fallback: Hex | null = null;
  let fallbackDistance = hexDistance(unit.pos, target.pos);
  for (let head = 0; head < queue.length; head++) {
    const hex = queue[head] as Hex;
    const origin = firstStep.get(hexKey(hex)) as Hex;
    if (canHitFrom(sim, unit, hex, target)) return origin;
    const distance = hexDistance(hex, target.pos);
    if (distance < fallbackDistance) {
      fallback = origin;
      fallbackDistance = distance;
    }
    for (const next of hexNeighbors(hex)) {
      if (firstStep.has(hexKey(next)) || !isFree(sim, next)) continue;
      firstStep.set(hexKey(next), origin);
      queue.push(next);
    }
  }
  // No full path (blocked by bodies): close the gap as far as possible.
  return fallback;
}
