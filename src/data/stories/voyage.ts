// Side stories of the Shallows, Deep and Mythic zones: a merchant, a ghost, a witch, smugglers, a choir and a clockwork heart.
import { AugmentTier } from '../../core/content/augment';
import { OutcomeKind as O, RunFlag, type StoryDef } from '../../core/content/story';
import { SpeakerId, SpecialWaveId as SW, StoryId, TraitId, UnitId, WorldId } from '../ids';
import { beat, choice, fight, flag, gold, hull, progress, world } from './helpers';

export const VOYAGE_STORIES: readonly StoryDef[] = [
  {
    id: StoryId.PearlMerchant,
    speaker: SpeakerId.PearlMerchant,
    icon: '🦪',
    accent: '#F5D0FE',
    gradient: ['#2A1B3D', '#8E5BB5'],
    anchor: world(WorldId.SunlitShallows),
    beats: [
      beat(3, [
        choice('fairPrice', [gold(-6), { kind: O.Components, amount: 2 }, progress()], { requires: { minGold: 6 } }),
        choice('sellItem', [{ kind: O.LoseBestItem }, gold(12)]),
        choice('relic', [{ kind: O.RelicChoice, tier: AugmentTier.Silver }, hull(-3)]),
        choice('walk', [], { ends: true }),
      ]),
      beat(6, [
        choice('bargain', [{ kind: O.Components, amount: 3 }], { requires: { picked: 'fairPrice' } }),
        choice('pressure', [gold(-4), { kind: O.RelicChoice, tier: AugmentTier.Gold }], { requires: { minGold: 4 } }),
        choice('shrug', [gold(3)]),
      ]),
    ],
  },
  {
    id: StoryId.HollowWager,
    speaker: SpeakerId.GhostCaptain,
    icon: '☠️',
    accent: '#B8C4FF',
    gradient: ['#0D1426', '#3C4F7A'],
    anchor: world(WorldId.SargassoGraveyard),
    beats: [
      beat(0, [
        choice('wager', [gold(-5), progress()], { requires: { minGold: 5 } }),
        choice('takeTreasure', [{ kind: O.Components, amount: 2 }, hull(-4)]),
        choice('sail', [], { ends: true }),
      ]),
      beat(2, [
        choice('duel', [fight(SW.Boarding, [{ kind: O.CompletedItems, amount: 1 }, gold(10)], [hull(-8)])], { requires: { picked: 'wager' } }),
        choice('forfeit', [gold(2)]),
        choice('breakOff', [{ kind: O.Components, amount: 1 }, hull(-2)]),
      ]),
    ],
  },
  {
    id: StoryId.CoralWitch,
    speaker: SpeakerId.CoralWitch,
    icon: '🪸',
    accent: '#FF9BD2',
    gradient: ['#2B0F24', '#A3427A'],
    anchor: world(WorldId.CoralNecropolis),
    beats: [
      beat(0, [
        choice('bless', [hull(-6), flag(RunFlag.TraitBonus, 1, undefined, TraitId.CoralGuard)]),
        choice('bargain', [gold(-3), progress()], { requires: { minGold: 3 } }),
        choice('refuse', [gold(4)]),
      ]),
      beat(3, [
        choice('lift', [gold(-8), hull(6)], { requires: { picked: 'bless', minGold: 8 } }),
        choice('endure', [flag(RunFlag.EnemyAttackSpeed, 0.1, 2)], { requires: { picked: 'bless' } }),
        choice('spared', [hull(4)], { requires: { minProgress: 1 } }),
        choice('pass', [gold(2)]),
      ]),
    ],
  },
  {
    id: StoryId.SmugglersFog,
    speaker: SpeakerId.Smuggler,
    icon: '🌫️',
    accent: '#9FB3C8',
    gradient: ['#1A1F24', '#4B5D6B'],
    anchor: world(WorldId.MirrorLagoon),
    beats: [
      beat(0, [
        choice('partsCrate', [gold(-4), { kind: O.Components, amount: 2 }], { requires: { minGold: 4 } }),
        choice('itemCrate', [gold(-10), { kind: O.CompletedItems, amount: 1 }], { requires: { minGold: 10 } }),
        choice('decline', [gold(2)], { ends: true }),
      ]),
      beat(2, [
        choice('fightPatrol', [fight(SW.Boarding, [gold(8)], [hull(-6)])]),
        choice('pay', [gold(-5)], { requires: { picked: 'partsCrate', minGold: 5 } }),
        choice('dump', [hull(-2)]),
      ]),
    ],
  },
  {
    id: StoryId.ChoirBelow,
    speaker: SpeakerId.ChoirMother,
    icon: '🎵',
    accent: '#E0B0FF',
    gradient: ['#1B1030', '#5B2F7A'],
    anchor: world(WorldId.TwilightZone, WorldId.DrownedCity),
    beats: [
      beat(0, [
        choice('sing', [flag(RunFlag.TraitBonus, 1, undefined, TraitId.Siren)], { requires: { trait: { traitId: TraitId.Siren, count: 2 } } }),
        choice('carry', [gold(3), progress()]),
        choice('refuse', [fight(SW.Choir, [gold(6)], [hull(-4)])]),
      ]),
      beat(2, [
        choice('hymn', [{ kind: O.Components, amount: 2 }], { requires: { picked: 'carry' } }),
        choice('hush', [hull(3)], { requires: { picked: 'refuse' } }),
        choice('answerDebt', [hull(5), gold(3)], { requires: { flag: RunFlag.SongOwed } }),
        choice('mute', [gold(2)]),
      ]),
    ],
  },
  {
    id: StoryId.ClockworkHeart,
    speaker: SpeakerId.Tinkerer,
    icon: '🛠️',
    accent: '#F2CC6B',
    gradient: ['#2A2110', '#8A6A2A'],
    anchor: world(WorldId.SunkenRuins, WorldId.DrownedCity),
    beats: [
      beat(0, [
        choice('buyParts', [gold(-6), progress()], { requires: { minGold: 6 } }),
        choice('trade', [{ kind: O.LoseBestItem }, { kind: O.Unit, unitId: UnitId.BrassDiver, star: 1 }]),
        choice('pass', [gold(2)]),
      ]),
      beat(2, [
        choice('wind', [{ kind: O.Unit, unitId: UnitId.BrassDiver, star: 1 }, flag(RunFlag.TraitBonus, 1, undefined, TraitId.MechDiver)], {
          requires: { picked: 'buyParts' },
        }),
        choice('cheer', [gold(4)]),
        choice('strip', [{ kind: O.Components, amount: 2 }]),
      ]),
    ],
  },
];
