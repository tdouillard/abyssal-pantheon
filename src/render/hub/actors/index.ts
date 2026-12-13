// The hub's animated people and animals: crew, cat, busker and diver, each drawn into a small sprite and placed on the quay.
import type { ActorFrame, HubMood, ReactionView } from '../types';
import { type ActorDrawer, actorPhase } from './body';
import { createCat } from './cat';
import { createCook } from './cook';
import { createDiver } from './diver';
import { createFirstMate } from './firstMate';
import { createMusician } from './musician';
import { createNavigator } from './navigator';

/** Owns the crew's sprites. Animation runs from the composer's clock, so advance has no state to move. */
export class HubActors {
  private readonly crew: readonly ActorDrawer[];

  constructor(seed: number) {
    this.crew = [
      createCat(actorPhase(seed, 0)),
      createNavigator(actorPhase(seed, 1)),
      createFirstMate(actorPhase(seed, 2)),
      createCook(actorPhase(seed, 3)),
      createMusician(actorPhase(seed, 4)),
      createDiver(actorPhase(seed, 5)),
    ];
  }

  /** Advances idle timers by dt seconds (animation is derived from the composer's time). */
  advance(dt: number): void {
    void dt;
  }

  /** Sprites for this frame, back to front. Each id is a CabinHotspot; its hotspot is the sprite's box. */
  frames(mood: HubMood, time: number, react: ReactionView): ActorFrame[] {
    return this.crew.map((actor) => actor.frame(mood, time, react));
  }
}
