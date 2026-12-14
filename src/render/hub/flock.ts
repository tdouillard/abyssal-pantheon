// The seagulls on the harbour yards: a clicked gull flies off into the sky and comes back to its perch later.
import { Rng } from '../../utils/rng';
import type { GullPose } from './types';

/** Where a gull sits: the feet position on the harbour. */
export interface Perch {
  readonly x: number;
  readonly y: number;
}

export const FLOCK = {
  /** Seconds to climb out of the harbour (and the same again to come back). */
  flySeconds: 2.2,
  /** Seconds away, drawn uniformly from this range. */
  awayMin: 7,
  awayMax: 12,
  /** Where a gull flies to: right and up, out of the picture. */
  escapeDx: 220,
  escapeDy: -130,
} as const;

type Phase = { readonly kind: 'perched' } | { readonly kind: 'away'; readonly leftAt: number; readonly backAt: number };

/** Gull state machine. `take` sends one off; `poses` says where every gull is at a given time. Pure. */
export class GullFlock {
  private readonly rng: Rng;
  private readonly phases: Phase[];

  constructor(
    private readonly perches: readonly Perch[],
    seed: number,
  ) {
    this.rng = new Rng(seed);
    this.phases = perches.map(() => ({ kind: 'perched' }));
  }

  /** Starts a flight for a perched gull; ignored while it is already away. */
  take(index: number, time: number): void {
    const phase = this.phases[index];
    if (!phase || phase.kind !== 'perched') return;
    const away = FLOCK.awayMin + (FLOCK.awayMax - FLOCK.awayMin) * this.rng.next();
    this.phases[index] = { kind: 'away', leftAt: time, backAt: time + FLOCK.flySeconds + away };
  }

  /** The visible gulls at `time`: perched ones, gulls flying out or back, in index order. */
  poses(time: number): GullPose[] {
    const out: GullPose[] = [];
    this.phases.forEach((phase, index) => {
      const perch = this.perches[index];
      if (!perch) return;
      if (phase.kind === 'perched') {
        out.push({ index, x: perch.x, y: perch.y, airborne: false });
        return;
      }
      const pose = this.flightPose(index, perch, phase, time);
      if (pose) out.push(pose);
    });
    return out;
  }

  /** Whether the gull at `index` sits on its perch (only then can it be clicked). */
  perched(index: number): boolean {
    return this.phases[index]?.kind === 'perched';
  }

  private flightPose(index: number, perch: Perch, phase: { readonly leftAt: number; readonly backAt: number }, time: number): GullPose | null {
    const out = time - phase.leftAt;
    if (out < FLOCK.flySeconds) {
      const t = out / FLOCK.flySeconds;
      return { index, x: perch.x + FLOCK.escapeDx * t * t, y: perch.y + FLOCK.escapeDy * t, airborne: true };
    }
    if (time < phase.backAt) return null;
    const back = Math.min(1, (time - phase.backAt) / FLOCK.flySeconds);
    if (back >= 1) {
      this.phases[index] = { kind: 'perched' };
      return { index, x: perch.x, y: perch.y, airborne: false };
    }
    const u = 1 - back;
    return { index, x: perch.x + FLOCK.escapeDx * u * u, y: perch.y + FLOCK.escapeDy * u, airborne: true };
  }
}
