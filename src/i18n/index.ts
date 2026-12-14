// i18n entry: typed UI keys via t(), and content-text helpers keyed by content ids.
import { CHAPTER_TEXT, CHAPTERS_LABEL } from './en/chapters';
import { CREW_TEXT, CREW_UI, type CrewUiKey } from './en/crew';
import { AUGMENT_TEXT, ITEM_NAMES, TRAIT_TEXT } from './en/gear';
import { MUSIC_TITLES } from './en/music';
import { SPEAKER_NAMES, STORY_TEXT, type StoryText } from './en/stories';
import { STORY_FLAG_NAMES } from './en/stories4';
import { UI, type UiKey } from './en/ui';
import { UNIT_NAMES } from './en/units';
import { BOSS_TEXT, HAZARD_TEXT, WORLD_TEXT } from './en/worlds';
import { BOSS_INTRO_TEXT, type BossIntroText } from './en/bossIntro';

export type { UiKey };
export type Params = Record<string, string | number>;

const MISSING = '???';

/** Fills `{name}` placeholders. Unknown placeholders are left visible so they get noticed. */
export function format(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in params ? String(params[key]) : match));
}

/** Interface text by typed key. */
export function t(key: UiKey, params?: Params): string {
  return format(UI[key], params);
}

export const text = {
  unit: (id: string): string => UNIT_NAMES[id]?.[0] ?? MISSING,
  ability: (id: string): string => UNIT_NAMES[id]?.[1] ?? MISSING,
  trait: (id: string): string => TRAIT_TEXT[id]?.[0] ?? MISSING,
  traitDesc: (id: string): string => TRAIT_TEXT[id]?.[1] ?? MISSING,
  item: (id: string): string => ITEM_NAMES[id] ?? MISSING,
  augment: (id: string): string => AUGMENT_TEXT[id]?.[0] ?? MISSING,
  augmentDesc: (id: string): string => AUGMENT_TEXT[id]?.[1] ?? MISSING,
  worldName: (id: string): string => WORLD_TEXT[id]?.[0] ?? MISSING,
  worldStyle: (id: string): string => WORLD_TEXT[id]?.[1] ?? MISSING,
  worldMood: (id: string): string => WORLD_TEXT[id]?.[2] ?? MISSING,
  worldRule: (id: string): string => WORLD_TEXT[id]?.[3] ?? MISSING,
  boss: (id: string): string => BOSS_TEXT[id]?.name ?? MISSING,
  bossLore: (id: string): string => BOSS_TEXT[id]?.lore ?? '',
  bossPhase: (id: string, index: number): string => BOSS_TEXT[id]?.phases[index] ?? MISSING,
  bossIntro: (id: string): BossIntroText => BOSS_INTRO_TEXT[id] ?? { name: MISSING, title: MISSING, whisper: MISSING },
  hazard: (id: string): string => HAZARD_TEXT[id] ?? MISSING,
  bossPart: (id: string, partId: string): string => BOSS_TEXT[id]?.parts[partId] ?? MISSING,
  story: (id: string): StoryText | undefined => STORY_TEXT[id],
  speaker: (id: string): string | undefined => SPEAKER_NAMES[id],
  flagName: (flag: string): string | undefined => STORY_FLAG_NAMES[flag],
  chapterTitle: (key: string): string => CHAPTER_TEXT[key]?.[0] ?? MISSING,
  chapterBody: (key: string): string => CHAPTER_TEXT[key]?.[1] ?? MISSING,
  chaptersLabel: CHAPTERS_LABEL,
  crew: (id: string): string => CREW_TEXT[id] ?? MISSING,
  crewUi: (key: CrewUiKey, params?: Params): string => format(CREW_UI[key], params),
  music: (id: string): string => MUSIC_TITLES[id] ?? MISSING,
} as const;

/** True when a lookup produced the missing marker (used by the completeness test). */
export function isMissing(value: string | undefined): boolean {
  return value === undefined || value === MISSING;
}
