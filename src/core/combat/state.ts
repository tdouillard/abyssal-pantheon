// Shared queries and mutations on the combat state: lookup, occupancy, stats and statuses.
import { BOARD } from '../../config/balance';
import { hexDistance, hexKey, hexNeighbors, type Hex } from '../../utils/hex';
import { StatusKind } from '../content/effects';
import { applyMods, ModOp, StatKey, type StatMod } from '../content/stats';
import { FeatureKind, RuleKind } from '../content/world';
import { EventKind, Team, type CombatUnit, type Sim, type UnitSpec } from './types';

export function inBounds(hex: Hex): boolean {
  return hex.col >= 0 && hex.col < BOARD.cols && hex.row >= 0 && hex.row < BOARD.totalRows;
}

export function living(sim: Sim): CombatUnit[] {
  return sim.units.filter((unit) => unit.alive);
}

export function unitById(sim: Sim, id: number | null): CombatUnit | undefined {
  return id === null ? undefined : sim.units.find((unit) => unit.id === id);
}

export function unitOn(sim: Sim, hex: Hex): CombatUnit | undefined {
  return sim.units.find((unit) => unit.alive && unit.pos.col === hex.col && unit.pos.row === hex.row);
}

export function hasStatus(sim: Sim, unit: CombatUnit, status: StatusKind): boolean {
  return (unit.statuses[status] ?? 0) > sim.tick;
}

/** The side a unit currently fights for. Charm flips it for a while. */
export function sideOf(sim: Sim, unit: CombatUnit): Team {
  if (!hasStatus(sim, unit, StatusKind.Charm)) return unit.team;
  return unit.team === Team.Player ? Team.Enemy : Team.Player;
}

export function enemiesOf(sim: Sim, unit: CombatUnit): CombatUnit[] {
  const side = sideOf(sim, unit);
  return living(sim).filter((other) => other !== unit && sideOf(sim, other) !== side);
}

export function alliesOf(sim: Sim, unit: CombatUnit): CombatUnit[] {
  const side = sideOf(sim, unit);
  return living(sim).filter((other) => sideOf(sim, other) === side);
}

/** A hex a unit can stand on: in bounds, empty and not a pillar. */
export function isFree(sim: Sim, hex: Hex): boolean {
  return inBounds(hex) && sim.features.get(hexKey(hex)) !== FeatureKind.Pillar && !unitOn(sim, hex);
}

function pillarMods(sim: Sim, unit: CombatUnit): StatMod[] {
  if (sim.rule.kind !== RuleKind.Features || sim.rule.feature !== FeatureKind.Pillar) return [];
  const adjacent = hexNeighbors(unit.pos).some((hex) => sim.features.get(hexKey(hex)) === FeatureKind.Pillar);
  return adjacent ? [{ stat: StatKey.Armor, op: ModOp.Add, value: sim.rule.value }] : [];
}

/** Rebuilds a unit's live stats from its base stats, active buffs and position bonuses. */
export function recompute(sim: Sim, unit: CombatUnit): void {
  const mods = [...unit.buffs.flatMap((buff) => buff.mods), ...pillarMods(sim, unit)];
  const previousMax = unit.stats.hp;
  unit.stats = applyMods(unit.baseStats, mods);
  if (unit.stats.hp !== previousMax && previousMax > 0) {
    unit.hp = Math.max(1, Math.round((unit.hp * unit.stats.hp) / previousMax));
  }
}

export function addBuff(sim: Sim, unit: CombatUnit, mods: readonly StatMod[], durationTicks: number): void {
  unit.buffs.push({ mods, until: sim.tick + durationTicks });
  recompute(sim, unit);
}

export function addStatus(sim: Sim, unit: CombatUnit, status: StatusKind, durationTicks: number): void {
  // Boss parts cannot be turned against their own body.
  if (unit.partId && status === StatusKind.Charm) return;
  unit.statuses[status] = Math.max(unit.statuses[status] ?? 0, sim.tick + durationTicks);
  sim.events.push({ kind: EventKind.Status, id: unit.id, status, ticks: durationTicks });
}

/** Drops expired buffs and shields. */
export function expireTimed(sim: Sim, unit: CombatUnit): void {
  if (unit.buffs.some((buff) => buff.until <= sim.tick)) {
    unit.buffs = unit.buffs.filter((buff) => buff.until > sim.tick);
    recompute(sim, unit);
  }
  if (unit.shield > 0 && unit.shieldUntil <= sim.tick) unit.shield = 0;
}

/** Adds a unit to the fight. The caller must have checked the hex is free. */
export function spawn(sim: Sim, spec: UnitSpec, isSummon = false): CombatUnit {
  const unit: CombatUnit = {
    id: sim.nextId++,
    defId: spec.defId,
    team: spec.team,
    star: spec.star,
    sourceUid: spec.sourceUid,
    itemIds: spec.itemIds ?? [],
    partId: spec.partId,
    isCore: spec.isCore ?? false,
    isSummon,
    immobile: spec.immobile ?? false,
    ability: spec.ability,
    passives: spec.passives,
    baseStats: { ...spec.stats },
    stats: { ...spec.stats },
    pos: spec.pos,
    hp: spec.stats.hp,
    mana: Math.min(spec.stats.startMana, spec.stats.maxMana),
    shield: 0,
    shieldUntil: 0,
    statuses: {},
    buffs: [],
    dots: [],
    attackReadyAt: 0,
    busyUntil: 0,
    targetId: null,
    attackCount: 0,
    alive: true,
    wasHit: false,
    firedHpPassives: [],
    damageDealt: 0,
  };
  sim.units.push(unit);
  recompute(sim, unit);
  unit.hp = unit.stats.hp;
  sim.events.push({ kind: EventKind.Spawn, id: unit.id });
  return unit;
}

/** Closest free hex to a position, searched ring by ring. */
export function nearestFreeHex(sim: Sim, origin: Hex): Hex | null {
  let best: Hex | null = null;
  let bestDistance = Infinity;
  for (let row = 0; row < BOARD.totalRows; row++) {
    for (let col = 0; col < BOARD.cols; col++) {
      const hex = { col, row };
      const distance = hexDistance(origin, hex);
      if (distance < bestDistance && isFree(sim, hex)) {
        best = hex;
        bestDistance = distance;
      }
    }
  }
  return best;
}
