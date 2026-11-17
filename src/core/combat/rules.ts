// World board rules: feature hexes and the periodic twists each world adds to a fight.
import { BOARD } from '../../config/balance';
import { DEFAULT_STATS, FEATURES } from '../../config/combat';
import { hexKey, type Hex } from '../../utils/hex';
import { StatusKind } from '../content/effects';
import { UnitRole } from '../content/unit';
import { FeatureKind, RuleKind } from '../content/world';
import { heal } from './damage';
import { applyEffects } from './effects';
import { addHazard } from './hazards';
import { addStatus, isFree, living, recompute, spawn, unitOn } from './state';
import { Team, type CombatUnit, type Sim } from './types';

function allHexes(): Hex[] {
  return Array.from({ length: BOARD.totalRows * BOARD.cols }, (_, i) => ({
    col: i % BOARD.cols,
    row: Math.floor(i / BOARD.cols),
  }));
}

/** Scatters feature hexes on empty cells and registers the world's hazard, if any. */
export function setupRule(sim: Sim): void {
  const rule = sim.rule;
  if (rule.kind === RuleKind.Hazard) addHazard(sim, rule.hazard, false);
  if (rule.kind !== RuleKind.Features) return;
  const free = sim.rng.shuffle(allHexes().filter((hex) => isFree(sim, hex)));
  for (const hex of free.slice(0, rule.count)) sim.features.set(hexKey(hex), rule.feature);
  if (rule.feature === FeatureKind.Treasure) sim.treasureGold = rule.count * FEATURES.treasureGold;
  living(sim).forEach((unit) => recompute(sim, unit));
}

function featureHexes(sim: Sim, feature: FeatureKind): Hex[] {
  return allHexes().filter((hex) => sim.features.get(hexKey(hex)) === feature);
}

/** Gear tiles pass their riders to the next gear, like a slow carousel. */
function rotateGears(sim: Sim): void {
  const gears = featureHexes(sim, FeatureKind.Gear);
  const riders = gears.map((hex) => unitOn(sim, hex));
  riders.forEach((unit, index) => {
    const next = gears[(index + 1) % gears.length];
    if (!unit || unit.immobile || !next || riders[(index + 1) % gears.length]) return;
    unit.pos = next;
    unit.targetId = null;
  });
}

function healLowest(sim: Sim, pctMaxHp: number): void {
  for (const team of [Team.Player, Team.Enemy]) {
    const wounded = living(sim).filter((unit) => unit.team === team && unit.hp < unit.stats.hp);
    const lowest = wounded.sort((a, b) => a.hp / a.stats.hp - b.hp / b.stats.hp)[0];
    if (lowest) heal(sim, lowest, lowest.stats.hp * pctMaxHp);
  }
}

/** Runs the world's periodic rule for this tick. */
export function tickRule(sim: Sim): void {
  const rule = sim.rule;
  if (rule.kind === RuleKind.HealLowest && sim.tick % rule.everyTicks === 0) healLowest(sim, rule.pctMaxHp);
  if (rule.kind === RuleKind.Charm && sim.tick > 0 && sim.tick % rule.everyTicks === 0) {
    const candidates = living(sim).filter((unit) => !unit.partId);
    if (candidates.length > 1) addStatus(sim, sim.rng.pick(candidates), StatusKind.Charm, rule.durationTicks);
  }
  if (rule.kind !== RuleKind.Features) return;
  if (rule.feature === FeatureKind.Gear && sim.tick > 0 && sim.tick % FEATURES.gearEveryTicks === 0) rotateGears(sim);
  if (rule.feature === FeatureKind.Brine && sim.tick % FEATURES.brineRefreshTicks === 0) {
    for (const hex of featureHexes(sim, FeatureKind.Brine)) {
      const unit = unitOn(sim, hex);
      if (unit) unit.statuses[StatusKind.HealBlock] = sim.tick + FEATURES.brineRefreshTicks + 1;
    }
  }
}

/** Glow hexes feed mana to whoever steps on them. */
export function onEnterHex(sim: Sim, unit: CombatUnit): void {
  if (sim.rule.kind !== RuleKind.Features || sim.rule.feature !== FeatureKind.Glow) return;
  if (sim.features.get(hexKey(unit.pos)) !== FeatureKind.Glow || !unit.ability) return;
  unit.mana = Math.min(unit.stats.maxMana, unit.mana + sim.rule.value);
}

/** Frost and similar rules: effects applied the first time each unit is damaged. */
export function onFirstHit(sim: Sim, unit: CombatUnit): void {
  if (unit.wasHit) return;
  unit.wasHit = true;
  if (sim.rule.kind !== RuleKind.FirstHit) return;
  const side = unit.team === Team.Player ? Team.Enemy : Team.Player;
  applyEffects(sim, { source: null, side, star: 1 }, unit, sim.rule.effects);
}

/** Wreck loot and necropolis revival when a unit dies. */
export function onDeathRule(sim: Sim, unit: CombatUnit): void {
  const rule = sim.rule;
  if (rule.kind === RuleKind.Features && rule.feature === FeatureKind.Wreck) {
    if (sim.features.get(hexKey(unit.pos)) === FeatureKind.Wreck) sim.bonusGold += FEATURES.wreckGold;
  }
  if (rule.kind !== RuleKind.Revive || unit.isSummon || unit.partId) return;
  const def = sim.content.units.get(rule.unitId);
  if (def.role !== UnitRole.Summon) return;
  spawn(sim, { defId: def.id, team: unit.team, star: 1, pos: unit.pos, stats: { ...DEFAULT_STATS, ...def.stats }, passives: [] }, true);
}
