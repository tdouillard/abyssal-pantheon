// The content bundle injected into core, so core never imports from data/.
import type { Registry } from '../../utils/registry';
import type { AugmentDef } from './augment';
import type { ItemDef } from './item';
import type { SpeakerDef, StoryDef, UnlockDef } from './story';
import type { TraitDef } from './trait';
import type { UnitDef } from './unit';
import type { BossDef, StageDef, WaveDef } from './wave';
import type { WorldDef } from './world';

export interface Content {
  readonly units: Registry<UnitDef>;
  readonly traits: Registry<TraitDef>;
  readonly items: Registry<ItemDef>;
  readonly augments: Registry<AugmentDef>;
  readonly waves: Registry<WaveDef>;
  readonly bosses: Registry<BossDef>;
  readonly worlds: Registry<WorldDef>;
  readonly stories: Registry<StoryDef>;
  readonly speakers: Registry<SpeakerDef>;
  readonly unlocks: Registry<UnlockDef>;
  readonly stages: readonly StageDef[];
}

export * from './augment';
export * from './effects';
export * from './item';
export * from './stats';
export * from './story';
export * from './trait';
export * from './unit';
export * from './wave';
export * from './world';
