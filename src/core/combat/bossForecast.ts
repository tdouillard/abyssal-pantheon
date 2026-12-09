// Read-only view of a boss fight's next ability and phase progress, for the HUD. Never mutates the sim.
import type { Hex } from '../../utils/hex';
import { unitById } from './state';
import type { HazardRuntime, Sim } from './types';

export interface BossCast {
  readonly hazardId: string;
  /** Hexes about to be struck; empty until the telegraph starts (targets are not chosen yet). */
  readonly hexes: readonly Hex[];
  /** Sim ticks until the strike lands. */
  readonly ticksLeft: number;
  /** Length of the cycle that `ticksLeft` counts down in. */
  readonly totalTicks: number;
  readonly telegraphed: boolean;
}

export interface BossForecast {
  readonly phaseIndex: number;
  readonly phaseCount: number;
  /** Core HP as a fraction of its maximum (0 to 1). */
  readonly hpFraction: number;
  readonly next: BossCast | null;
}

function castOf(sim: Sim, hazard: HazardRuntime): BossCast {
  const { def } = hazard;
  const pending = hazard.pending.reduce<HazardRuntime['pending'][number] | null>((best, entry) => (best && best.at <= entry.at ? best : entry), null);
  if (pending) return { hazardId: def.id, hexes: pending.hexes, ticksLeft: pending.at - sim.tick, totalTicks: def.everyTicks, telegraphed: true };
  return { hazardId: def.id, hexes: [], ticksLeft: hazard.nextAt + def.telegraphTicks - sim.tick, totalTicks: def.everyTicks, telegraphed: false };
}

/** The boss ability that will strike soonest, or null when the sim has no boss. */
export function bossForecast(sim: Sim): BossForecast | null {
  const boss = sim.boss;
  const core = unitById(sim, boss?.coreId ?? null);
  if (!boss || !core) return null;
  const casts = sim.hazards.filter((hazard) => hazard.fromBoss).map((hazard) => castOf(sim, hazard));
  const next = casts.reduce<BossCast | null>((best, cast) => (best && best.ticksLeft <= cast.ticksLeft ? best : cast), null);
  return { phaseIndex: boss.phaseIndex, phaseCount: boss.def.phases.length, hpFraction: Math.max(0, core.hp / core.stats.hp), next };
}
