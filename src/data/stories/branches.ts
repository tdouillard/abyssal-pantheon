// Boss branches: a strait toll (Scylla), a whale-song (Leviathan) and a brine offer (Tiamat). Each may swap a stage boss.
import { OutcomeKind as O, RunFlag, type StoryDef } from '../../core/content/story';
import { AugmentId, SpecialItemId, SpecialWaveId as SW, SpeakerId, StoryId, TraitId, WorldId } from '../ids';
import { atRound, beat, choice, flag, gold, hull, progress, swapBoss, world } from './helpers';

const STRAIT_TOLL = 5;
const STRAIT_DETOUR = 4;
const SECOND_TOLL = 4;
const SECOND_TOLL_COMPONENTS = 3;
const BRINE_PRICE = 4;

export const BRANCH_STORIES: readonly StoryDef[] = [
  {
    id: StoryId.StraitOfTeeth,
    speaker: SpeakerId.Ferryman,
    icon: '🛶',
    accent: '#7FD3C8',
    gradient: ['#0B2A33', '#2F7F86'],
    anchor: world(WorldId.KelpMaze, WorldId.SargassoGraveyard, WorldId.MirrorLagoon, WorldId.CoralNecropolis),
    beats: [
      beat(0, [
        choice('toll', [gold(-STRAIT_TOLL), progress(), flag(RunFlag.TideOath, 1)], { requires: { minGold: STRAIT_TOLL } }),
        choice('teeth', [hull(-4), progress()]),
        choice('around', [gold(STRAIT_DETOUR)], { ends: true }),
      ]),
      beat(2, [
        choice('fight', [swapBoss(SW.BossScylla, [{ kind: O.Relic, augmentId: AugmentId.TridentShard }, { kind: O.CompletedItems, amount: 1 }])], {
          requires: { picked: 'teeth' },
        }),
        choice('pay', [gold(-SECOND_TOLL), { kind: O.Components, amount: SECOND_TOLL_COMPONENTS }], { requires: { picked: 'toll', minGold: SECOND_TOLL } }),
        choice('charm', [gold(6), { kind: O.Item, itemId: SpecialItemId.SirenEmblem }], { requires: { trait: { traitId: TraitId.Siren, count: 2 } } }),
        choice('hold', [gold(3)]),
      ]),
    ],
  },
  {
    id: StoryId.LongSong,
    speaker: SpeakerId.Diver,
    icon: '🎼',
    accent: '#7DF9FF',
    gradient: ['#05202A', '#1D6E7A'],
    anchor: atRound(1, 4),
    beats: [
      beat(0, [
        choice('follow', [progress(), hull(-3)]),
        choice('cut', [gold(4)], { ends: true }),
        choice('listen', [hull(2)]),
      ]),
      beat(2, [
        choice('answer', [swapBoss(SW.BossLeviathan, [{ kind: O.Relic, augmentId: AugmentId.TritonsHorn }])], { requires: { picked: 'follow' } }),
        choice('ringYs', [gold(8), hull(4)], { requires: { flag: RunFlag.BellRung } }),
        choice('sing', [flag(RunFlag.TraitBonus, 1, undefined, TraitId.Leviathankin)], {
          requires: { trait: { traitId: TraitId.Leviathankin, count: 2 } },
        }),
        choice('hold', [hull(3)]),
      ]),
    ],
  },
  {
    id: StoryId.BrineMother,
    speaker: SpeakerId.FirstMother,
    icon: '🫧',
    accent: '#8CF5D6',
    gradient: ['#06241F', '#2E8B7A'],
    anchor: atRound(2, 1),
    beats: [
      beat(0, [
        choice('drink', [hull(-6), progress()]),
        choice('pour', [gold(-BRINE_PRICE), progress()], { requires: { minGold: BRINE_PRICE } }),
        choice('turn', [gold(3)]),
      ]),
      beat(2, [
        choice(
          'answer',
          [flag(RunFlag.FinalBossSwapped, 1), swapBoss(SW.BossTiamat, [{ kind: O.CompletedItems, amount: 1 }, { kind: O.Relic, augmentId: AugmentId.CoralCrown }])],
          { requires: { minProgress: 1, notFlag: RunFlag.FinalBossSwapped } },
        ),
        choice('oath', [hull(6), gold(4)], { requires: { flag: RunFlag.TideOath }, ends: true }),
        choice('lamp', [flag(RunFlag.RevealNextWave, 1, 2), progress()], { requires: { flag: RunFlag.WickLamp }, ends: true }),
        choice('hide', [hull(3)], { ends: true }),
      ]),
    ],
  },
];
