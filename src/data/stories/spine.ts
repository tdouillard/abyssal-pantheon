// The Wick spine: one narrator beat per zone at a fixed stage-round. Text lives at `story.<id>.*` in i18n.
import { AnchorKind, OutcomeKind as O, RunFlag, type Outcome, type StoryDef } from '../../core/content/story';
import { SpeakerId, StoryId, UnlockId } from '../ids';
import { LAMP_PRICE, beat, choice, flag, gold, hull } from './helpers';

const BEACON_OIL = 8;
const LAMP_SIGHT_ROUNDS = 2;
const DARK_PENALTY = 0.1;
const SHUTTER_REPAIR = 3;
const SAIL_GOLD = 4;
const LAST_BEACON_COMPONENTS = 2;
const LISTEN_GOLD = 4;

const chapter = (amount: number): Outcome => ({ kind: O.Chapter, amount });
const wickAt = (stage: number, round: number): StoryDef['anchor'] => ({ kind: AnchorKind.StageRound, stage, round });
const hasLamp = { flag: RunFlag.WickLamp } as const;

export const SPINE_STORIES: readonly StoryDef[] = [
  {
    id: StoryId.WickShallows,
    speaker: SpeakerId.Wick,
    icon: '🏮',
    accent: '#FFB347',
    gradient: ['#0E5C6B', '#1FA7A8'],
    anchor: wickAt(0, 4),
    spine: { chapter: 1 },
    beats: [
      beat(0, [
        choice('lend', [gold(-LAMP_PRICE), flag(RunFlag.WickLamp, 1), chapter(1), { kind: O.Unlock, unlockId: UnlockId.Lamplighter }], { requires: { minGold: LAMP_PRICE } }),
        choice('listen', [chapter(1)]),
        choice('wave', [flag(RunFlag.ExtraElite, 1, 1)]),
      ]),
    ],
  },
  {
    id: StoryId.WickDeep,
    speaker: SpeakerId.Wick,
    icon: '🏮',
    accent: '#FFB347',
    gradient: ['#0B2B4A', '#2C6E91'],
    anchor: wickAt(1, 2),
    spine: { chapter: 2 },
    beats: [
      beat(0, [
        choice('raise', [chapter(2), flag(RunFlag.RevealNextWave, 1, LAMP_SIGHT_ROUNDS), flag(RunFlag.EnemyAttackSpeed, DARK_PENALTY, 1)], { requires: hasLamp }),
        choice('shutter', [chapter(2), hull(SHUTTER_REPAIR)]),
        choice('sail', [gold(SAIL_GOLD)]),
      ]),
    ],
  },
  {
    id: StoryId.WickMythic,
    speaker: SpeakerId.Wick,
    icon: '🏮',
    accent: '#FFB347',
    gradient: ['#1A0F33', '#6B4FC4'],
    anchor: wickAt(2, 7),
    spine: { chapter: 3 },
    beats: [
      beat(0, [
        choice('hold', [chapter(3), { kind: O.CompletedItems, amount: 1 }], { requires: hasLamp }),
        choice('oil', [gold(-BEACON_OIL), chapter(3), { kind: O.Components, amount: LAST_BEACON_COMPONENTS }], { requires: { minGold: BEACON_OIL } }),
        choice('hear', [chapter(3), gold(LISTEN_GOLD)]),
        choice('dark', [flag(RunFlag.ExtraElite, 1, 1)]),
      ]),
    ],
  },
];
