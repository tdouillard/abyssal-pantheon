// Seeded timeline of the hub's ambient events: which one starts next, and when. At most one big event runs at a time.
import { Rng } from '../../utils/rng';
import { AmbientKind, HubMoodId, type AmbientEvent } from './types';

interface KindSpec {
  readonly seconds: number;
  readonly big: boolean;
}

export const AMBIENT_SPEC: Readonly<Record<AmbientKind, KindSpec>> = {
  [AmbientKind.Whale]: { seconds: 5, big: true },
  [AmbientKind.GhostShip]: { seconds: 10, big: true },
  [AmbientKind.ShootingStar]: { seconds: 1.4, big: false },
  [AmbientKind.JellyBurst]: { seconds: 5, big: false },
  [AmbientKind.StormGiant]: { seconds: 4.5, big: true },
  [AmbientKind.Serpent]: { seconds: 7, big: true },
  [AmbientKind.FlyingFish]: { seconds: 3.5, big: false },
};

/** Which events each mood can show. Serpents and flying fish fit every mood. */
export const AMBIENT_POOL: Readonly<Record<HubMoodId, readonly AmbientKind[]>> = {
  [HubMoodId.Dusk]: [AmbientKind.Whale, AmbientKind.ShootingStar, AmbientKind.Serpent, AmbientKind.FlyingFish],
  [HubMoodId.Abyss]: [AmbientKind.GhostShip, AmbientKind.JellyBurst, AmbientKind.Serpent, AmbientKind.FlyingFish],
  [HubMoodId.Storm]: [AmbientKind.StormGiant, AmbientKind.Serpent, AmbientKind.FlyingFish],
};

export const AMBIENT_TIMING = {
  /** Seconds between two events, drawn uniformly from this range. */
  gapMin: 6,
  gapMax: 14,
  /** Reduced motion waits this many times longer between events. */
  calmGapScale: 3,
  /** When a big event is still running, the next try waits this long. */
  retry: 1.5,
} as const;

interface Spawn {
  readonly kind: AmbientKind;
  readonly start: number;
  readonly seed: number;
}

/** Decides which ambient event starts when. Pure: the same seed and the same clock give the same events. */
export class AmbientScheduler {
  private readonly rng: Rng;
  private readonly spawns: Spawn[] = [];
  private next: number;

  constructor(
    seed: number,
    private readonly pool: readonly AmbientKind[],
    private readonly calm: boolean,
    now: number,
  ) {
    this.rng = new Rng(seed);
    this.next = now + this.gap();
  }

  /** Starts the events that are due, drops the finished ones, and returns the running events with their progress. */
  update(now: number): readonly AmbientEvent[] {
    while (now >= this.next) this.trySpawn();
    this.prune(now);
    return this.spawns.filter((spawn) => spawn.start <= now).map((spawn) => this.viewOf(spawn, now));
  }

  private trySpawn(): void {
    const kind = this.pool[this.rng.int(this.pool.length)];
    if (kind === undefined) return;
    const seed = this.rng.next();
    if (AMBIENT_SPEC[kind].big && this.bigRunningAt(this.next)) {
      this.next += AMBIENT_TIMING.retry;
      return;
    }
    this.spawns.push({ kind, start: this.next, seed });
    this.next += this.gap();
  }

  private bigRunningAt(time: number): boolean {
    return this.spawns.some((spawn) => AMBIENT_SPEC[spawn.kind].big && time < spawn.start + AMBIENT_SPEC[spawn.kind].seconds);
  }

  private gap(): number {
    const base = AMBIENT_TIMING.gapMin + (AMBIENT_TIMING.gapMax - AMBIENT_TIMING.gapMin) * this.rng.next();
    return this.calm ? base * AMBIENT_TIMING.calmGapScale : base;
  }

  private prune(now: number): void {
    for (let i = this.spawns.length - 1; i >= 0; i--) {
      const spawn = this.spawns[i];
      if (spawn && now >= spawn.start + AMBIENT_SPEC[spawn.kind].seconds) this.spawns.splice(i, 1);
    }
  }

  private viewOf(spawn: Spawn, now: number): AmbientEvent {
    const progress = (now - spawn.start) / AMBIENT_SPEC[spawn.kind].seconds;
    return { kind: spawn.kind, progress: Math.min(1, Math.max(0, progress)), seed: spawn.seed };
  }
}
