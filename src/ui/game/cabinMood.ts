// Turns the run snapshot the cabin opens with into the hub's mood: the stage picks the look, the rest decorate it.
import { CABIN_HUB } from '../../config/cabin';
import { HUB_PALETTES, moodForStage } from '../../render/hub/palette';
import type { HubMood } from '../../render/hub/types';
import { clamp } from '../../utils/math';

/** The run facts the hub draws: stage (0 shallows, 1 deep, 2 mythic), beacons, relics and augments, hull fraction. */
export interface HubSnapshot {
  readonly stage: number;
  readonly beacons: number;
  readonly relics: number;
  readonly hull: number;
}

/** The hub's mood for a run snapshot; counts are clamped to what the art can show. */
export function hubMoodOf(snapshot: HubSnapshot): HubMood {
  const id = moodForStage(snapshot.stage);
  return {
    id,
    palette: HUB_PALETTES[id],
    beacons: clamp(Math.floor(snapshot.beacons), 0, CABIN_HUB.beacons),
    relics: clamp(Math.floor(snapshot.relics), 0, CABIN_HUB.relicNiches),
    hull: clamp(snapshot.hull, 0, 1),
  };
}
