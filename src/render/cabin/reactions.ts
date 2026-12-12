// Which reaction a hotspot plays when clicked, and the clock that times running reactions.
import { CabinHotspot } from './types';

export const ReactionKind = {
  Wave: 'wave',
  Stretch: 'stretch',
  Swing: 'swing',
  Open: 'open',
  Spin: 'spin',
  Glint: 'glint',
  Pulse: 'pulse',
} as const;
export type ReactionKind = (typeof ReactionKind)[keyof typeof ReactionKind];

/** Length of each reaction in seconds. */
export const REACTION_SECONDS: Readonly<Record<ReactionKind, number>> = {
  wave: 1.6,
  stretch: 1.2,
  swing: 1.8,
  open: 2.2,
  spin: 1.2,
  glint: 0.9,
  pulse: 0.7,
};

/** The reaction a hotspot plays on react(). */
export function reactionFor(id: CabinHotspot): ReactionKind {
  switch (id) {
    case CabinHotspot.FirstMate:
    case CabinHotspot.Cook:
    case CabinHotspot.Navigator:
    case CabinHotspot.Diver:
      return ReactionKind.Wave;
    case CabinHotspot.Cat:
      return ReactionKind.Stretch;
    case CabinHotspot.Lantern:
      return ReactionKind.Swing;
    case CabinHotspot.MusicBox:
      return ReactionKind.Open;
    case CabinHotspot.Compass:
      return ReactionKind.Spin;
    case CabinHotspot.Bottle:
      return ReactionKind.Glint;
    default:
      return ReactionKind.Pulse;
  }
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
