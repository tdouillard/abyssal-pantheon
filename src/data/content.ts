// Assembles every data table into the Content bundle that core receives.
import type { Content } from '../core/content';
import { Registry } from '../utils/registry';
import { AUGMENTS } from './augments';
import { BOSSES } from './bosses';
import { ITEMS } from './items';
import { SPEAKERS } from './speakers';
import { STAGES } from './stages';
import { STORIES } from './stories';
import { TRAITS } from './traits';
import { OTHER_UNITS } from './units/others';
import { SHOP_UNITS_HIGH } from './units/shopHigh';
import { SHOP_UNITS_LOW } from './units/shopLow';
import { UNLOCKS } from './unlocks';
import { validateContent } from './validate';
import { WAVES } from './waves';
import { WORLDS } from './worlds';

/** Builds a fresh bundle. Throws if any table refers to something that does not exist. */
export function createContent(): Content {
  const content: Content = {
    units: new Registry('unit', [...SHOP_UNITS_LOW, ...SHOP_UNITS_HIGH, ...OTHER_UNITS]),
    traits: new Registry('trait', TRAITS),
    items: new Registry('item', ITEMS),
    augments: new Registry('augment', AUGMENTS),
    waves: new Registry('wave', WAVES),
    bosses: new Registry('boss', BOSSES),
    worlds: new Registry('world', WORLDS),
    stories: new Registry('story', STORIES),
    speakers: new Registry('speaker', SPEAKERS),
    unlocks: new Registry('unlock', UNLOCKS),
    stages: STAGES,
  };
  const problems = validateContent(content);
  if (problems.length > 0) throw new Error(`Invalid content:\n${problems.join('\n')}`);
  return content;
}

let cached: Content | null = null;

/** Shared bundle for the app. Tests may call createContent() for isolation. */
export function getContent(): Content {
  cached ??= createContent();
  return cached;
}
