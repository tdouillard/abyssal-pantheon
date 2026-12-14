import { describe, expect, it } from 'vitest';
import { AugmentTier } from '../../src/core/content/augment';
import { Cls } from '../../src/ui/classes';
import { rewardKeyIndex, rewardTierClass } from '../../src/ui/game/rewardMap';

describe('rewardTierClass', () => {
  it('gives each augment tier its own frame class', () => {
    expect(rewardTierClass(AugmentTier.Silver)).toBe(Cls.RewardSilver);
    expect(rewardTierClass(AugmentTier.Gold)).toBe(Cls.RewardGold);
    expect(rewardTierClass(AugmentTier.Prismatic)).toBe(Cls.RewardPrismatic);
  });
});

describe('rewardKeyIndex', () => {
  it('maps digit 1 to the first card and so on', () => {
    expect(rewardKeyIndex('1', 3)).toBe(0);
    expect(rewardKeyIndex('3', 3)).toBe(2);
  });

  it('ignores digits that name no card', () => {
    expect(rewardKeyIndex('4', 3)).toBeNull();
    expect(rewardKeyIndex('2', 0)).toBeNull();
  });

  it('ignores zero and anything that is not a single digit', () => {
    expect(rewardKeyIndex('0', 3)).toBeNull();
    expect(rewardKeyIndex('a', 3)).toBeNull();
    expect(rewardKeyIndex('Enter', 3)).toBeNull();
  });
});
