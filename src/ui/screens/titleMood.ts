// The title's hub mood: the deepest chapter reached in any run decides the stage (chapter n lands in stage n - 1).
import type { HubMood } from '../../render/hub/types';
import { hubMoodOf } from '../game/cabinMood';

/** Dusk for a new player; otherwise the mood of the deepest stage reached, with the lit beacons. */
export function titleMoodOf(chapter: number): HubMood {
  return hubMoodOf({ stage: Math.max(0, chapter - 1), beacons: chapter, relics: 0, hull: 1 });
}
