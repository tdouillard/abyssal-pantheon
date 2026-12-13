// The ten side stories (copied from the stories mockup). Text lives at `story.<id>.*` in i18n.
import { SPINE, STORY } from '../../config/balance';
import { AugmentTier } from '../../core/content/augment';
import { AnchorKind, CARRIER_REF, OutcomeKind as O, RunFlag, StoryTrigger, type StoryDef } from '../../core/content/story';
import { AugmentId, PartId, SpecialItemId, SpecialWaveId as SW, SpeakerId, StoryId, TraitId, UnitId, UnlockId, WorldId } from '../ids';
import {
  BOSS_ROUNDS_LEFT,
  CHART_GOLD,
  CHART_PIECES,
  CULT_TRIBUTE,
  LAMP_PRICE,
  acceptGift,
  atRound,
  beat,
  bloom,
  bury,
  chartBeat,
  choice,
  fight,
  flag,
  gold,
  hull,
  ignoreKeeper,
  leaveCarcass,
  lightBeacon,
  refuseGift,
  scavenge,
  swapBoss,
  world,
} from './helpers';

export const SIDE_STORIES: readonly StoryDef[] = [
  {
    id: StoryId.BellOfYs,
    speaker: SpeakerId.BellRinger,
    icon: '🔔',
    accent: '#9AD8FF',
    gradient: ['#16324F', '#2C6E91'],
    anchor: world(WorldId.SunkenRuins),
    beats: [
      beat(0),
      beat(1),
      beat(2, [
        choice('ring', [fight(SW.Choir, [{ kind: O.Relic, augmentId: AugmentId.YsBell }]), flag(RunFlag.BellRung, 1)]),
        choice('silence', [gold(12)]),
        choice('dive', [hull(-6), { kind: O.Realm, worldId: WorldId.SunkenRuins, waveId: SW.RealmYs }, { kind: O.Unlock, unlockId: UnlockId.RealmYs }, flag(RunFlag.BellRung, 1)]),
      ]),
    ],
  },
  {
    id: StoryId.Lamplighter,
    speaker: SpeakerId.Wick,
    icon: '🕯️',
    accent: '#FFB347',
    gradient: ['#0E5C6B', '#1FA7A8'],
    anchor: world(WorldId.SunlitShallows),
    beats: [
      beat(0),
      beat(1, [lightBeacon, choice('wait', []), choice('rest', [hull(3)])]),
      beat(2, [
        choice('lightAll', [gold(-LAMP_PRICE), { kind: O.Unit, unitId: UnitId.Lamplighter, star: 2 }, { kind: O.Unlock, unlockId: UnlockId.Lamplighter }], {
          requires: { minProgress: 1, minGold: LAMP_PRICE },
        }),
        choice('guide', [gold(3)]),
        ignoreKeeper,
      ]),
    ],
  },
  {
    id: StoryId.Mutiny,
    speaker: SpeakerId.FirstMate,
    icon: '⚙️',
    accent: '#F2CC6B',
    gradient: ['#141B3A', '#2B3F7A'],
    anchor: world(WorldId.TwilightZone),
    beats: [
      beat(0, [
        choice('captain', [{ kind: O.Unit, unitId: UnitId.BrassDiver, star: 2 }]),
        choice('mutineers', [{ kind: O.Components, amount: 2 }, hull(-5)]),
        choice('rob', [gold(15), flag(RunFlag.TraitCostPenalty, 1, 3, TraitId.MechDiver)], { ends: true }),
      ]),
      beat(
        1,
        [
          choice('boardCaptain', [flag(RunFlag.EnemyAttackSpeed, 0.2, 1), fight(SW.Boarding, [flag(RunFlag.TraitBonus, 1, undefined, TraitId.MechDiver)])], {
            requires: { picked: 'captain' },
          }),
          choice('boardMutineers', [fight(SW.Boarding, [gold(6)])]),
        ],
        { auto: true },
      ),
    ],
  },
  {
    id: StoryId.SirensBargain,
    speaker: SpeakerId.Siren,
    icon: '🧜‍♀️',
    accent: '#FF6F91',
    gradient: ['#12382B', '#2F7A4F'],
    anchor: world(WorldId.KelpMaze),
    beats: [
      beat(0, [
        choice('give', [{ kind: O.LoseBestItem }, { kind: O.Unit, unitId: UnitId.SirenQueen, star: 1 }, flag(RunFlag.SongOwed, 1)]),
        choice('refuse', [fight(SW.Choir, [{ kind: O.CompletedItems, amount: 1 }])]),
        choice('singBack', [{ kind: O.Item, itemId: SpecialItemId.SirenEmblem }, flag(RunFlag.SongOwed, 1)], { requires: { trait: { traitId: TraitId.Siren, count: 2 } } }),
      ]),
      beat(
        3,
        [
          choice('echoGive', [hull(-8)], { requires: { picked: 'give' } }),
          choice('echoRefuse', [{ kind: O.CompletedItems, amount: 1 }], { requires: { picked: 'refuse' } }),
          choice('echoSing', [gold(8)]),
        ],
        { auto: true },
      ),
    ],
  },
  {
    id: StoryId.PoseidonsVault,
    speaker: SpeakerId.VaultWarden,
    icon: '🔱',
    accent: '#F2CC6B',
    gradient: ['#1B2A6B', '#C9A227'],
    anchor: world(WorldId.SunkenRuins),
    triggers: [{ on: StoryTrigger.EliteFlawless, add: 1 }],
    beats: [
      beat(0),
      beat(6, [
        choice('threeKeys', [{ kind: O.RelicChoice, tier: AugmentTier.Prismatic }, { kind: O.Realm, worldId: WorldId.PoseidonsVault, waveId: SW.RealmVault }], {
          requires: { minProgress: 3 },
        }),
        choice('twoKeys', [{ kind: O.RelicChoice, tier: AugmentTier.Gold }], { requires: { minProgress: 2, maxProgress: 2 } }),
        choice('force', [{ kind: O.RelicChoice, tier: AugmentTier.Gold }, flag(RunFlag.BossHp, 0.15, 2)], { requires: { maxProgress: 1 } }),
        choice('leave', [gold(5)]),
      ]),
    ],
  },
  {
    id: StoryId.Whalefall,
    speaker: SpeakerId.BoneGatherer,
    icon: '🐋',
    accent: '#39FF9E',
    gradient: ['#05070D', '#1E3B5C'],
    anchor: world(WorldId.HadalTrench),
    beats: [
      beat(0, [scavenge, bloom, leaveCarcass]),
      beat(1, [scavenge, bloom, leaveCarcass]),
      beat(2, [scavenge, bloom, leaveCarcass]),
      beat(3, [scavenge, bloom, choice('feeder', [fight(SW.BoneEater, [{ kind: O.CompletedItems, amount: 2 }], [hull(-14)])])]),
    ],
  },
  {
    id: StoryId.Cartographer,
    speaker: SpeakerId.Cartographer,
    icon: '🗺️',
    accent: '#E8D9B5',
    gradient: ['#3A2A16', '#8A6A3A'],
    anchor: { kind: AnchorKind.Run },
    beats: [
      chartBeat(2),
      chartBeat(6),
      chartBeat(11),
      chartBeat(18),
      beat(
        20,
        [
          choice('atlantis', [{ kind: O.Unlock, unlockId: UnlockId.Atlantis }, { kind: O.Realm, worldId: WorldId.ClockworkAtlantis, waveId: SW.RealmAtlantis }], {
            requires: { minProgress: CHART_PIECES },
          }),
          choice('lost', [gold(CHART_GOLD)]),
        ],
        { auto: true },
      ),
    ],
  },
  {
    id: StoryId.ShedSkin,
    speaker: SpeakerId.SerpentPriest,
    icon: '🐍',
    accent: '#39FF9E',
    gradient: ['#0A1A12', '#1F5A3A'],
    anchor: { kind: AnchorKind.Boss, bossWaveId: SW.BossJormungandr },
    beats: [
      beat(-2, [
        choice('craft', [{ kind: O.Item, itemId: SpecialItemId.WorldSerpentScale }]),
        choice('burn', [flag(RunFlag.BossHaste, 0.2, BOSS_ROUNDS_LEFT), flag(RunFlag.BossBonusItems, 1, BOSS_ROUNDS_LEFT)]),
        choice('cult', [gold(-CULT_TRIBUTE), flag(RunFlag.BossMissingPart, 1, BOSS_ROUNDS_LEFT, PartId.LeftCoil)], { requires: { minGold: CULT_TRIBUTE } }),
      ]),
    ],
  },
  {
    id: StoryId.StormFeather,
    speaker: SpeakerId.Pilgrim,
    icon: '🪶',
    accent: '#3DF0FF',
    gradient: ['#1A0F33', '#6B4FC4'],
    anchor: world(WorldId.StormDomain),
    triggers: [{ on: StoryTrigger.CarrierDied, add: 1 }],
    beats: [
      beat(0, [], { needsCarrier: true }),
      beat(1),
      beat(
        2,
        [
          choice('intact', [{ kind: O.Item, itemId: SpecialItemId.StormEmblem }, flag(RunFlag.CarrierHaste, 0.2, undefined, CARRIER_REF)], { requires: { maxProgress: 0 } }),
          choice('cracked', [gold(10)], { requires: { maxProgress: 1 } }),
          choice('broken', [flag(RunFlag.StormCurse, 1, BOSS_ROUNDS_LEFT)], { requires: { minProgress: 2 } }),
        ],
        { auto: true },
      ),
    ],
  },
  {
    id: StoryId.SleepersDream,
    speaker: SpeakerId.Whisper,
    icon: '👁️',
    accent: '#C13CFF',
    gradient: ['#150A26', '#3D1F5C'],
    anchor: atRound(1, 3),
    beats: [
      beat(0, [acceptGift, refuseGift, bury]),
      beat(1, [acceptGift, refuseGift, bury]),
      beat(2, [acceptGift, refuseGift, bury]),
      beat(
        9,
        [
          choice(
            'wake',
            [
              flag(RunFlag.FinalBossSwapped, 1),
              swapBoss(SW.BossSleeper, [{ kind: O.Relic, augmentId: AugmentId.SleepersEye }, { kind: O.Unlock, unlockId: UnlockId.SleeperEnding }, { kind: O.Chapter, amount: SPINE.hiddenChapter }]),
            ],
            { requires: { minProgress: STORY.madnessFull, unlock: UnlockId.Lamplighter, notFlag: RunFlag.FinalBossSwapped } },
          ),
          acceptGift,
          refuseGift,
          choice('sing', [hull(6)], { requires: { flag: RunFlag.SongOwed } }),
        ],
      ),
    ],
  },
];
