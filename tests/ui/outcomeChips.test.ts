// Outcome chips: each story consequence maps to one icon, a short label and a tone, with stub names so no content is needed.
import { describe, expect, it } from 'vitest';
import { OutcomeKind, RunFlag, type Outcome } from '../../src/core/content/story';
import { ChipTone, CHIP_ICON, outcomeChips, signed, type ChipNames } from '../../src/ui/game/outcomeChips';

const names: ChipNames = {
  unit: (id) => `Unit ${id}`,
  item: (id) => `Item ${id}`,
  itemIcon: () => '🧰',
  augment: (id) => `Augment ${id}`,
  world: (id) => `World ${id}`,
  trait: (id) => `Trait ${id}`,
  unlock: (id) => `Unlock ${id}`,
  waveBoss: (id) => (id === 'boss' ? 'Jormungandr' : undefined),
};

const labels = (outcomes: readonly Outcome[]): string[] => outcomeChips(outcomes, names).map((chip) => chip.label);

describe('outcome chips', () => {
  it('signs amounts and tones gains good and losses bad', () => {
    expect(outcomeChips([{ kind: OutcomeKind.Gold, amount: 4 }], names)).toEqual([{ icon: CHIP_ICON.coin, label: '+4 gold', tone: ChipTone.Good }]);
    expect(outcomeChips([{ kind: OutcomeKind.Gold, amount: -4 }], names)).toEqual([{ icon: CHIP_ICON.coin, label: '−4 gold', tone: ChipTone.Bad }]);
    expect(labels([{ kind: OutcomeKind.Hull, amount: -6 }, { kind: OutcomeKind.MaxHull, amount: 2 }])).toEqual(['−6 hull', '+2 max hull']);
  });

  it('names units with their stars and items with their icon', () => {
    expect(labels([{ kind: OutcomeKind.Unit, unitId: 'u1', star: 2 }])).toEqual(['Unit u1 ★★']);
    expect(outcomeChips([{ kind: OutcomeKind.Item, itemId: 'i1' }], names)[0]?.icon).toBe('🧰');
  });

  it('shows a fight with its win and lose summaries, and skips an empty side', () => {
    const chips = outcomeChips(
      [{ kind: OutcomeKind.Fight, waveId: 'boss', win: [{ kind: OutcomeKind.Gold, amount: 2 }, { kind: OutcomeKind.Components, amount: 1 }], lose: [] }],
      names,
    );
    expect(chips.map((chip) => chip.label)).toEqual(['Fight Jormungandr', 'Win: +2 gold · +1 components']);
    expect(chips.map((chip) => chip.tone)).toEqual([ChipTone.Neutral, ChipTone.Good]);
    expect(labels([{ kind: OutcomeKind.Fight, waveId: 'wave', win: [], lose: [{ kind: OutcomeKind.Hull, amount: -3 }] }])).toEqual(['Fight', 'Lose: −3 hull']);
  });

  it('turns enemy speed fractions into percentages and names trait flags', () => {
    expect(outcomeChips([{ kind: OutcomeKind.Flag, flag: RunFlag.EnemyAttackSpeed, value: 0.1 }], names)).toEqual([
      { icon: CHIP_ICON.flag, label: 'Enemy attack speed +10%', tone: ChipTone.Bad },
    ]);
    expect(labels([{ kind: OutcomeKind.Flag, flag: RunFlag.TraitBonus, value: 1, ref: 't1' }])).toEqual(['Trait bonus: Trait t1']);
    expect(labels([{ kind: OutcomeKind.Flag, flag: RunFlag.RevealNextWave, value: 1, rounds: 2 }])).toEqual(['Next waves revealed for 2 rounds']);
  });

  it('says which boss a swap faces, or that a boss was replaced when its name is unknown', () => {
    expect(labels([{ kind: OutcomeKind.ReplaceBoss, waveId: 'boss', win: [] }])).toEqual(['Faces Jormungandr instead']);
    expect(labels([{ kind: OutcomeKind.ReplaceBoss, waveId: 'other', win: [] }])).toEqual(['Boss replaced']);
  });

  it('marks chapters without an amount and names unlocks, realms and relics', () => {
    expect(labels([{ kind: OutcomeKind.Chapter, amount: 2 }])).toEqual(['Chapter recorded']);
    expect(labels([{ kind: OutcomeKind.Unlock, unlockId: 'u' }])).toEqual(['Unlocks Unlock u']);
    expect(labels([{ kind: OutcomeKind.Realm, worldId: 'ys', waveId: 'w' }])).toEqual(['Realm: World ys']);
    expect(labels([{ kind: OutcomeKind.Relic, augmentId: 'a' }])).toEqual(['Relic: Augment a']);
  });

  it('returns no chips for a choice with no outcomes', () => {
    expect(outcomeChips([], names)).toEqual([]);
  });

  it('signs whole numbers', () => {
    expect(signed(0)).toBe('+0');
    expect(signed(-3)).toBe('−3');
  });
});
