// Side stories of the Deep and Mythic zones: frozen letters, a cook's feast, a diver's descent and a navigator's sky road.
import { AnchorKind, OutcomeKind as O, RunFlag, type StoryDef } from '../../core/content/story';
import { SpeakerId, StoryId, UnlockId, WorldId } from '../ids';
import { WaveId } from '../waves';
import { beat, choice, fight, flag, gold, hull, progress, world } from './helpers';

export const VOYAGE2_STORIES: readonly StoryDef[] = [
  {
    id: StoryId.LettersInIce,
    speaker: SpeakerId.Hermit,
    icon: '✉️',
    accent: '#BFE9FF',
    gradient: ['#0B1C2E', '#7FB8D9'],
    anchor: world(WorldId.FrozenAbyss),
    beats: [
      beat(0, [
        choice('read', [progress()]),
        choice('stamp', [gold(-3), progress()], { requires: { minGold: 3 } }),
        choice('burn', [gold(2)], { ends: true }),
      ]),
      beat(2, [
        choice('sellLetters', [gold(10)]),
        choice('lore', [{ kind: O.Unlock, unlockId: UnlockId.Ironclad }, progress()], { requires: { minProgress: 1 } }),
        choice('keep', [hull(4)]),
      ]),
      beat(4, [
        choice('answer', [flag(RunFlag.RevealNextWave, 1, 2), gold(4)], { requires: { minProgress: 1 } }),
        choice('forget', [hull(2)]),
        choice('sail', [progress(), hull(-3)]),
      ]),
    ],
  },
  {
    id: StoryId.CooksFeast,
    speaker: SpeakerId.Cook,
    icon: '🍲',
    accent: '#FFB27A',
    gradient: ['#3A1A0A', '#B5552B'],
    anchor: { kind: AnchorKind.Run },
    beats: [
      beat(1, [
        choice('hunt', [progress(), hull(-2)]),
        choice('buyGreens', [gold(-4), progress()], { requires: { minGold: 4 } }),
        choice('skip', [gold(2)]),
      ]),
      beat(
        9,
        [
          choice('cook', [hull(6), progress()], { requires: { minProgress: 1 } }),
          choice('hungry', [gold(3)]),
          choice('smoke', [{ kind: O.Components, amount: 1 }]),
        ],
        { speaker: SpeakerId.Diver },
      ),
      beat(17, [
        choice('feast', [hull(12), { kind: O.InterestCap, amount: 1 }], { requires: { minProgress: 2 } }),
        choice('light', [hull(5)], { requires: { minProgress: 1 } }),
        choice('dine', [gold(5)]),
      ]),
    ],
  },
  {
    id: StoryId.CorrasDescent,
    speaker: SpeakerId.Diver,
    icon: '🤿',
    accent: '#7DF9FF',
    gradient: ['#05202A', '#1D6E7A'],
    anchor: world(WorldId.HadalTrench),
    beats: [
      beat(0, [
        choice('dive', [hull(-5), progress()]),
        choice('fund', [gold(-6), progress()], { requires: { minGold: 6 } }),
        choice('stay', [gold(4)]),
      ]),
      beat(
        2,
        [
          choice('search', [fight(WaveId.E2Deep, [{ kind: O.CompletedItems, amount: 1 }, gold(4)], [hull(-10)])]),
          choice('wreck', [{ kind: O.Components, amount: 2 }], { requires: { minProgress: 1 } }),
          choice('recall', [hull(2)]),
        ],
        { speaker: SpeakerId.Captain },
      ),
    ],
  },
  {
    id: StoryId.IskStarChart,
    speaker: SpeakerId.Navigator,
    icon: '🧭',
    accent: '#F2E0A0',
    gradient: ['#14213D', '#3E5C8A'],
    anchor: world(WorldId.StormDomain),
    beats: [
      beat(-4, [
        choice('survey', [flag(RunFlag.RevealNextWave, 1, 2), progress()]),
        choice('tables', [gold(-4), progress()], { requires: { minGold: 4 } }),
        choice('sleep', [hull(4)]),
      ]),
      beat(
        -2,
        [
          choice('skyRoad', [{ kind: O.AugmentChoice }], { requires: { minProgress: 1 } }),
          choice('lowRoad', [gold(5)]),
          choice('midRoad', [gold(2), hull(2)]),
        ],
        { speaker: SpeakerId.FirstMate },
      ),
      beat(-1, [
        choice('eye', [{ kind: O.Components, amount: 2 }], { requires: { picked: 'survey' } }),
        choice('ride', [gold(4)]),
        choice('sketch', [progress()]),
      ]),
    ],
  },
];
