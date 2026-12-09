// Combat speed toggle and the one Tide Power per run, driven from the game screen.
import { Sfx } from '../../audio/sounds';
import { PACING } from '../../config/settings';
import type { CombatSim } from '../../core/combat/sim';
import { EventKind } from '../../core/combat/types';
import type { Run } from '../../core/run/run';
import type { AppContext } from '../context';
import type { Hud } from './hud';

const DEFAULT_SPEED = 1;

export class CombatControls {
  private speedIndex = 0;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly hud: Hud,
    private readonly activeCombat: () => CombatSim | null,
  ) {}

  /** The current combat speed multiplier (1x, 2x or 4x). */
  get speed(): number {
    return PACING.speeds[this.speedIndex] ?? DEFAULT_SPEED;
  }

  cycleSpeed(): void {
    this.speedIndex = (this.speedIndex + 1) % PACING.speeds.length;
    this.hud.setSpeed(this.speed);
  }

  /** Fires Tide Power during a fight; it can only be used once per run. */
  tidePower(): void {
    const combat = this.activeCombat();
    if (combat && this.run.useTidePower(combat)) {
      this.ctx.battle.playEvents([{ kind: EventKind.TidePower }], this.speed);
      this.ctx.audio.play(Sfx.Tide);
      this.hud.render();
    }
  }
}
