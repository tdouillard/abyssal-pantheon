// Board-wide combat events: hazards, boss telegraphs and phases, and Tide Power visuals.
import { FEEL } from '../config/feel';
import type { CombatSim } from '../core/combat/sim';
import { EventKind, type CombatEvent } from '../core/combat/types';
import { toNumber } from './color';
import type { BoardView } from './boardView';
import { dangerTint, DEFAULT_HAZARD, HAZARD_TINT } from './fxPalette';
import type { Feel } from './feel';
import type { Fx } from './fx';
import { hexToScreen, type Point } from './layout';
import type { Scene } from './scene';
import { TEAM_COLOR } from './unitArt';

/** What board-wide events need from the battle view. */
export interface ArenaTarget {
  readonly board: BoardView;
  readonly fx: Fx;
  readonly feel: Feel;
  readonly scene: Scene;
  pointOf(id: number): Point;
}

/** Plays one board-wide event. Unit events are handled by the battle view itself. */
export function handleArenaEvent(target: ArenaTarget, event: CombatEvent, sim: CombatSim, seconds: (ticks: number) => number): void {
  const { board, fx, feel, scene } = target;
  switch (event.kind) {
    case EventKind.Telegraph:
      board.addTelegraph(event.hexes, seconds(event.ticks), sim.sim.boss ? dangerTint() : (HAZARD_TINT[event.hazardId] ?? DEFAULT_HAZARD));
      if (sim.sim.boss) scene.pulseBoss();
      return;
    case EventKind.Hazard:
      for (const hex of event.hexes) fx.burst(hexToScreen(scene.layout, hex), HAZARD_TINT[event.hazardId] ?? DEFAULT_HAZARD, 1.1);
      feel.addTrauma(sim.sim.boss ? FEEL.shake.traumaPerBossSlam : FEEL.shake.traumaPerHit);
      return;
    case EventKind.Phase:
      scene.pulseBoss();
      feel.addTrauma(FEEL.shake.traumaPerBossSlam);
      return;
    case EventKind.TidePower:
      for (const unit of sim.units.filter((entry) => entry.alive)) fx.burst(target.pointOf(unit.id), toNumber(TEAM_COLOR.player), 1.6);
      feel.addTrauma(FEEL.shake.traumaPerHit);
      return;
    default:
      return;
  }
}
