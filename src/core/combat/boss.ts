// Boss runtime: phase changes on core HP, part breaks, and death of the whole body with the core.
import { BOSS } from '../../config/combat';
import { DamageType, StatusKind } from '../content/effects';
import type { BossDef } from '../content/wave';
import { dealDamage, kill } from './damage';
import { applyEffects, contextOf } from './effects';
import { addHazard, clearBossHazards } from './hazards';
import { addBuff, addStatus, living, unitById } from './state';
import { resolveTargets } from './targeting';
import { EventKind, type CombatUnit, type Sim } from './types';

function enterPhase(sim: Sim, index: number): void {
  const boss = sim.boss;
  const core = unitById(sim, boss?.coreId ?? null);
  const phase = boss?.def.phases[index];
  if (!boss || !core || !phase) return;
  boss.phaseIndex = index;
  sim.events.push({ kind: EventKind.Phase, index });
  clearBossHazards(sim);
  phase.hazards.forEach((hazard) => addHazard(sim, hazard, true, boss.hazardRate));
  if (phase.partMods) {
    for (const part of living(sim).filter((unit) => unit.partId)) addBuff(sim, part, phase.partMods, Infinity);
  }
  for (const cast of phase.onEnter) {
    for (const target of resolveTargets(sim, core, cast.target)) applyEffects(sim, contextOf(sim, core), target, cast.effects);
  }
}

/** Starts the boss fight. Call after its parts have been spawned. */
export function setupBoss(sim: Sim, def: BossDef, hazardRate: number): void {
  const core = sim.units.find((unit) => unit.isCore);
  if (!core) return;
  sim.boss = { def, coreId: core.id, phaseIndex: -1, hazardRate };
  enterPhase(sim, 0);
}

/** Advances to the next phase once the core's HP has dropped far enough. */
export function tickBoss(sim: Sim): void {
  const boss = sim.boss;
  const core = unitById(sim, boss?.coreId ?? null);
  if (!boss || !core?.alive) return;
  // A burst of damage can skip several thresholds at once; every skipped phase still triggers.
  for (let next = boss.def.phases[boss.phaseIndex + 1]; next && core.hp / core.stats.hp <= next.hpBelow; next = boss.def.phases[boss.phaseIndex + 1]) {
    enterPhase(sim, boss.phaseIndex + 1);
  }
}

/** A broken limb wounds and staggers the core; a dead core takes the rest of the body with it. */
export function onBossDeath(sim: Sim, unit: CombatUnit): void {
  const boss = sim.boss;
  if (!boss || !unit.partId) return;
  if (unit.isCore) {
    clearBossHazards(sim);
    living(sim)
      .filter((part) => part.partId)
      .forEach((part) => kill(sim, part, null));
    return;
  }
  const core = unitById(sim, boss.coreId);
  if (!core?.alive) return;
  addStatus(sim, core, StatusKind.Stun, BOSS.partBreakStunTicks);
  dealDamage(sim, null, core, core.stats.hp * boss.def.partBreakDamage, DamageType.True);
}
