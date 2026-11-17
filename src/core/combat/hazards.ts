// Telegraphed hazards: world vents, jellyfish, lightning and every boss phase attack.
import { BOARD } from '../../config/balance';
import { hexDistance, hexNeighbors, type Hex } from '../../utils/hex';
import { HazardPattern, HazardSide, type HazardDef } from '../content/world';
import { applyEffects } from './effects';
import { inBounds, living, unitOn } from './state';
import { EventKind, Team, type CombatUnit, type HazardRuntime, type Sim } from './types';

function sideRows(side: HazardSide): number[] {
  const first = side === HazardSide.Player ? BOARD.playerRows : 0;
  return Array.from({ length: BOARD.totalRows - first }, (_, i) => first + i);
}

function sideHexes(side: HazardSide): Hex[] {
  return sideRows(side).flatMap((row) => Array.from({ length: BOARD.cols }, (_, col) => ({ col, row })));
}

function affected(def: HazardDef, unit: CombatUnit): boolean {
  return def.side === HazardSide.Both || unit.team === Team.Player;
}

function densestHexes(sim: Sim, def: HazardDef): Hex[] {
  const candidates = living(sim).filter((unit) => affected(def, unit));
  let best: CombatUnit | undefined;
  let bestCount = -1;
  for (const unit of candidates) {
    const count = living(sim).filter((other) => hexDistance(unit.pos, other.pos) === 1).length;
    if (count > bestCount) {
      best = unit;
      bestCount = count;
    }
  }
  if (!best) return [];
  return def.count > 1 ? [best.pos, ...hexNeighbors(best.pos).filter(inBounds)] : [best.pos];
}

function pickHexes(sim: Sim, hazard: HazardRuntime): Hex[] {
  const { def } = hazard;
  switch (def.pattern) {
    case HazardPattern.Marked:
      return hazard.marked;
    case HazardPattern.Random:
      return sim.rng.shuffle(sideHexes(def.side)).slice(0, def.count);
    case HazardPattern.Row: {
      const rows = sim.rng.shuffle(sideRows(def.side)).slice(0, def.count);
      return sideHexes(def.side).filter((hex) => rows.includes(hex.row));
    }
    case HazardPattern.Column: {
      const cols = sim.rng.shuffle(Array.from({ length: BOARD.cols }, (_, col) => col)).slice(0, def.count);
      return sideHexes(def.side).filter((hex) => cols.includes(hex.col));
    }
    case HazardPattern.Densest:
      return densestHexes(sim, def);
  }
}

/** Registers a hazard. `rate` below 1 makes it fire more often. */
export function addHazard(sim: Sim, def: HazardDef, fromBoss: boolean, rate = 1): void {
  const scaledDef = rate === 1 ? def : { ...def, everyTicks: Math.max(1, Math.round(def.everyTicks * rate)) };
  const marked = def.pattern === HazardPattern.Marked ? sim.rng.shuffle(sideHexes(def.side)).slice(0, def.count) : [];
  sim.hazards.push({ def: scaledDef, nextAt: sim.tick + scaledDef.everyTicks, marked, pending: [], fromBoss });
}

export function clearBossHazards(sim: Sim): void {
  sim.hazards = sim.hazards.filter((hazard) => !hazard.fromBoss);
}

function resolve(sim: Sim, hazard: HazardRuntime, hexes: Hex[]): void {
  sim.events.push({ kind: EventKind.Hazard, hazardId: hazard.def.id, hexes });
  for (const hex of hexes) {
    const unit = unitOn(sim, hex);
    if (!unit || !affected(hazard.def, unit)) continue;
    const side = unit.team === Team.Player ? Team.Enemy : Team.Player;
    applyEffects(sim, { source: null, side, star: 1 }, unit, hazard.def.effects);
  }
}

/** Announces due hazards and resolves the ones whose telegraph has run out. */
export function tickHazards(sim: Sim): void {
  for (const hazard of [...sim.hazards]) {
    if (sim.tick >= hazard.nextAt) {
      hazard.nextAt = sim.tick + hazard.def.everyTicks;
      const hexes = pickHexes(sim, hazard);
      if (hexes.length > 0) {
        hazard.pending.push({ at: sim.tick + hazard.def.telegraphTicks, hexes });
        sim.events.push({ kind: EventKind.Telegraph, hazardId: hazard.def.id, hexes, ticks: hazard.def.telegraphTicks });
      }
    }
    const due = hazard.pending.filter((entry) => entry.at <= sim.tick);
    hazard.pending = hazard.pending.filter((entry) => entry.at > sim.tick);
    for (const entry of due) resolve(sim, hazard, entry.hexes);
  }
}
