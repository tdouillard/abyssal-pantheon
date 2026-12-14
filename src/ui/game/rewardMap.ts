// Pure mapping for the reward vignettes: the frame class of each augment tier and the number key that picks a card. No DOM, so it is unit-tested.
import { AugmentTier } from '../../core/content/augment';
import { Cls } from '../classes';

const TIER_CLASS: Record<AugmentTier, Cls> = {
  [AugmentTier.Silver]: Cls.RewardSilver,
  [AugmentTier.Gold]: Cls.RewardGold,
  [AugmentTier.Prismatic]: Cls.RewardPrismatic,
};

const DIGIT_KEY = /^[1-9]$/;

/** Frame and glow modifier of a reward card for one augment tier. */
export function rewardTierClass(tier: AugmentTier): Cls {
  return TIER_CLASS[tier];
}

/** Index of the card a number key picks (key 1 is card 0), or null when the key is not a digit or names no card. */
export function rewardKeyIndex(key: string, count: number): number | null {
  if (!DIGIT_KEY.test(key)) return null;
  const index = Number(key) - 1;
  return index < count ? index : null;
}
