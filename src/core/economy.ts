// Gold income, interest, streaks, XP and Hull damage. Pure functions over the run state.
import { ECONOMY, HULL_DAMAGE, STREAK_BONUS, XP_TO_NEXT } from '../config/balance';
import type { Content } from './content';
import { AugmentEffectKind } from './content/augment';
import { fail, FailReason, OK, Phase, type CommandResult, type RunState } from './run/state';

/** Sum of a numeric augment effect across every augment the player holds. */
export function augmentSum(state: RunState, content: Content, kind: AugmentEffectKind): number {
  let total = 0;
  for (const id of state.augments) {
    for (const effect of content.augments.get(id).effects) {
      if (effect.kind === kind && 'amount' in effect) total += effect.amount;
    }
  }
  return total;
}

export function interestCap(state: RunState, content: Content): number {
  return ECONOMY.interestCap + state.interestCapBonus + augmentSum(state, content, AugmentEffectKind.InterestCap);
}

export function interest(state: RunState, content: Content): number {
  return Math.min(interestCap(state, content), Math.floor(state.gold / ECONOMY.interestPerGold));
}

export function streakBonus(streak: number): number {
  const length = Math.abs(streak);
  let bonus = 0;
  for (const [minStreak, gold] of STREAK_BONUS) if (length >= minStreak) bonus = gold;
  return bonus;
}

export interface IncomeBreakdown {
  base: number;
  win: number;
  streak: number;
  interest: number;
  augments: number;
  total: number;
}

/** Gold earned at the end of a round. Call after the streak has been updated. */
export function roundIncome(state: RunState, content: Content, won: boolean): IncomeBreakdown {
  const breakdown = {
    base: ECONOMY.baseIncome,
    win: won ? ECONOMY.winBonus : 0,
    streak: streakBonus(state.streak),
    interest: interest(state, content),
    augments: augmentSum(state, content, AugmentEffectKind.GoldPerRound),
  };
  return { ...breakdown, total: Object.values(breakdown).reduce((sum, value) => sum + value, 0) };
}

export function updateStreak(state: RunState, won: boolean): void {
  if (won) state.streak = state.streak > 0 ? state.streak + 1 : 1;
  else state.streak = state.streak < 0 ? state.streak - 1 : -1;
}

/** XP needed for the next level, or null at max level. */
export function xpToNext(level: number): number | null {
  return level >= ECONOMY.maxLevel ? null : (XP_TO_NEXT[level] ?? null);
}

/** Adds XP and applies every level-up it pays for. */
export function addXp(state: RunState, amount: number): void {
  state.xp += amount;
  for (let need = xpToNext(state.level); need !== null && state.xp >= need; need = xpToNext(state.level)) {
    state.xp -= need;
    state.level += 1;
  }
  if (state.level >= ECONOMY.maxLevel) state.xp = 0;
}

export function buyXp(state: RunState): CommandResult {
  if (state.phase !== Phase.Plan) return fail(FailReason.WrongPhase);
  if (state.level >= ECONOMY.maxLevel) return fail(FailReason.MaxLevel);
  if (state.gold < ECONOMY.xpCost) return fail(FailReason.NoGold);
  state.gold -= ECONOMY.xpCost;
  addXp(state, ECONOMY.xpPerPurchase);
  return OK;
}

export function addGold(state: RunState, amount: number): void {
  state.gold = Math.max(0, state.gold + amount);
  if (amount > 0) state.stats.goldEarned += amount;
}

/** Hull lost for a defeat, from the stage, the surviving enemies and augments. */
export function hullDamage(
  state: RunState,
  content: Content,
  stageIndex: number,
  survivors: number,
  isBoss: boolean,
): number {
  const base = isBoss ? HULL_DAMAGE.bossBase : (HULL_DAMAGE.perStage[stageIndex] ?? 0);
  const raw = Math.min(HULL_DAMAGE.maxPerRound, base + survivors * HULL_DAMAGE.perSurvivor);
  const reduction = augmentSum(state, content, AugmentEffectKind.HullDamageReduction);
  return Math.max(1, raw - reduction);
}
