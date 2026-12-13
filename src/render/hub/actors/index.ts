// The hub's animated people and animals: crew, cat, busker and diver, each drawn into a small sprite every frame.
import type { ActorFrame, HubMood, ReactionView } from '../types';

/** Owns actor timers (idles, blinks, the cat's wandering). */
export class HubActors {
  constructor(private readonly seed: number) {}

  /** Advances idle timers by dt seconds. */
  advance(dt: number): void {
    void dt;
  }

  /** Sprites for this frame, back to front. Each id is a CabinHotspot; its hotspot is the sprite's box. */
  frames(mood: HubMood, time: number, react: ReactionView): ActorFrame[] {
    void mood;
    void time;
    void react;
    void this.seed;
    return [];
  }
}
