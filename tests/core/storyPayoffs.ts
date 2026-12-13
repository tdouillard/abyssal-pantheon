// Payoff checks for the story path walk: what each story's text promises, as checks on the final run state.
import { RunFlag } from '../../src/core/content/story';
import type { RunState } from '../../src/core/run/state';
import { SpecialItemId, SpecialWaveId, StoryId, TraitId, UnlockId } from '../../src/data/ids';
import { WaveId } from '../../src/data/waves';

export type Payoff = readonly [label: string, test: (state: RunState) => boolean];

export const hasFlag = (state: RunState, flag: RunFlag, ref?: string): boolean =>
  Boolean(state.flags[flag]) && (ref === undefined || state.flags[flag]?.ref === ref);
export const hasOverride = (state: RunState, waveId: string): boolean => state.overrides.some((entry) => entry.waveId === waveId);
export const picked = (state: RunState, id: string): boolean => Boolean(state.stories[0]?.picks[id]);

/** Payoffs of the boss branches: each swap happens, and the memory flags they leave behind are set. */
export function branchPayoffs(): Record<string, readonly Payoff[]> {
  return {
    [StoryId.StraitOfTeeth]: [
      ['run the teeth: Scylla replaces the Kraken', (s) => hasOverride(s, SpecialWaveId.BossScylla)],
      ['paid the tithe: oath recorded', (s) => hasFlag(s, RunFlag.TideOath)],
      ['charmed Scylla with sirens', (s) => s.inventory.includes(SpecialItemId.SirenEmblem)],
    ],
    [StoryId.LongSong]: [
      ['follow the song: Leviathan replaces Jormungandr', (s) => hasOverride(s, SpecialWaveId.BossLeviathan)],
      ['sing back: Leviathankin bonus', (s) => hasFlag(s, RunFlag.TraitBonus, TraitId.Leviathankin)],
    ],
    [StoryId.BrineMother]: [
      ['answer: Tiamat replaces the storm guardian', (s) => hasOverride(s, SpecialWaveId.BossTiamat)],
      ['shell hide: no swap', (s) => !hasOverride(s, SpecialWaveId.BossTiamat) && !hasOverride(s, SpecialWaveId.BossSleeper)],
    ],
  };
}

/** Payoffs of the voyage side stories; merged into the story path table. */
export function voyagePayoffs(): Record<string, readonly Payoff[]> {
  return {
    [StoryId.PearlMerchant]: [
      ['fair trade: components', (s) => picked(s, 'bargain')],
      ['haggle: gold relic', (s) => picked(s, 'pressure')],
    ],
    [StoryId.HollowWager]: [
      ['duel fought', (s) => hasOverride(s, SpecialWaveId.Boarding)],
      ['forfeit: gold', (s) => picked(s, 'forfeit')],
    ],
    [StoryId.CoralWitch]: [
      ['blessing: Coral Guard bonus', (s) => hasFlag(s, RunFlag.TraitBonus, TraitId.CoralGuard)],
      ['curse lifted', (s) => picked(s, 'lift')],
      ['curse endured', (s) => hasFlag(s, RunFlag.EnemyAttackSpeed)],
    ],
    [StoryId.SmugglersFog]: [
      ['contraband components', (s) => picked(s, 'partsCrate')],
      ['patrol fight', (s) => hasOverride(s, SpecialWaveId.Boarding)],
      ['paid off the patrol', (s) => picked(s, 'pay')],
    ],
    [StoryId.ChoirBelow]: [
      ['Siren synergy', (s) => hasFlag(s, RunFlag.TraitBonus, TraitId.Siren)],
      ['carried the song', (s) => picked(s, 'carry')],
      ['refused: choir fight', (s) => hasOverride(s, SpecialWaveId.Choir)],
    ],
    [StoryId.ClockworkHeart]: [
      ['bought the diver', (s) => hasFlag(s, RunFlag.TraitBonus, TraitId.MechDiver)],
      ['traded for the diver', (s) => picked(s, 'trade')],
    ],
    [StoryId.LettersInIce]: [
      ['sold letters', (s) => picked(s, 'sellLetters')],
      ['lore: Ironclad unlocked', (s) => s.earnedUnlocks.includes(UnlockId.Ironclad)],
      ['answered: waves revealed', (s) => hasFlag(s, RunFlag.RevealNextWave)],
    ],
    [StoryId.CooksFeast]: [
      ['feast heals and grows interest cap', (s) => picked(s, 'feast') && s.interestCapBonus > 0],
      ['empty-handed: gold', (s) => picked(s, 'dine')],
    ],
    [StoryId.CorrasDescent]: [
      ['risky search: wreck fight', (s) => hasOverride(s, WaveId.E2Deep)],
      ['hauled the wreck', (s) => picked(s, 'wreck')],
    ],
    [StoryId.IskStarChart]: [
      ['charted waves', (s) => hasFlag(s, RunFlag.RevealNextWave)],
      ['steep road: augment', (s) => picked(s, 'skyRoad')],
      ['storm eye: components', (s) => picked(s, 'eye')],
    ],
  };
}
