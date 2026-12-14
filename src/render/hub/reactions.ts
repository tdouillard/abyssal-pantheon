// Which reaction a hub hotspot plays when clicked, and the clock that times running reactions.
import { CabinHotspot } from './types';

export const ReactionKind = {
  Wave: 'wave',
  Stretch: 'stretch',
  Flare: 'flare',
  Open: 'open',
  Spin: 'spin',
  Glint: 'glint',
  Pulse: 'pulse',
  Ring: 'ring',
  Burst: 'burst',
} as const;
export type ReactionKind = (typeof ReactionKind)[keyof typeof ReactionKind];

/** Length of each reaction in seconds. */
export const REACTION_SECONDS: Readonly<Record<ReactionKind, number>> = {
  wave: 1.6,
  stretch: 1.2,
  flare: 1.8,
  open: 3,
  spin: 1.2,
  glint: 0.9,
  pulse: 0.7,
  ring: 1.2,
  burst: 1,
};

const BY_ID: Partial<Record<CabinHotspot, ReactionKind>> = {
  [CabinHotspot.FirstMate]: ReactionKind.Wave,
  [CabinHotspot.Cook]: ReactionKind.Wave,
  [CabinHotspot.Navigator]: ReactionKind.Wave,
  [CabinHotspot.Diver]: ReactionKind.Wave,
  [CabinHotspot.MusicBox]: ReactionKind.Wave,
  [CabinHotspot.Visitor]: ReactionKind.Wave,
  [CabinHotspot.Cat]: ReactionKind.Stretch,
  [CabinHotspot.Lantern]: ReactionKind.Flare,
  [CabinHotspot.StatueKing]: ReactionKind.Flare,
  [CabinHotspot.StatueSiren]: ReactionKind.Flare,
  [CabinHotspot.Serpent]: ReactionKind.Flare,
  [CabinHotspot.Titan]: ReactionKind.Open,
  [CabinHotspot.Compass]: ReactionKind.Spin,
  [CabinHotspot.Bottle]: ReactionKind.Glint,
  [CabinHotspot.Bell]: ReactionKind.Ring,
  [CabinHotspot.Campfire]: ReactionKind.Burst,
};

/** The reaction a hotspot plays on react(). */
export function reactionFor(id: CabinHotspot): ReactionKind {
  return BY_ID[id] ?? ReactionKind.Pulse;
}

/** Runs one reaction per hotspot at a time, restarting it when triggered again. */
export class ReactionClock {
  private readonly elapsed = new Map<CabinHotspot, number>();

  /** Starts (or restarts) the reaction for a hotspot. */
  start(id: CabinHotspot): void {
    this.elapsed.set(id, 0);
  }

  /** Advances all running reactions and drops the finished ones. */
  tick(dt: number): void {
    for (const [id, time] of this.elapsed) {
      const next = time + dt;
      if (next >= REACTION_SECONDS[reactionFor(id)]) this.elapsed.delete(id);
      else this.elapsed.set(id, next);
    }
  }

  /** 0..1 progress of the reaction on a hotspot, or null when none is running. */
  progress(id: CabinHotspot): number | null {
    const time = this.elapsed.get(id);
    if (time === undefined) return null;
    return Math.min(1, time / REACTION_SECONDS[reactionFor(id)]);
  }
}
