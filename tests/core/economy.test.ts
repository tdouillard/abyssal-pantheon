import { describe, expect, it } from 'vitest';
import { ECONOMY, XP_TO_NEXT } from '../../src/config/balance';
import { addXp, interest, roundIncome, streakBonus, updateStreak } from '../../src/core/economy';
import { content, planRun } from '../helpers';

describe('economy', () => {
  it('pays 1 interest per 10 gold, capped', () => {
    const run = planRun(1, 37);
    expect(interest(run.state, content)).toBe(3);
    run.state.gold = 500;
    expect(interest(run.state, content)).toBe(ECONOMY.interestCap);
  });

  it('tracks win and loss streaks', () => {
    const run = planRun();
    run.state.streak = 0;
    updateStreak(run.state, true);
    updateStreak(run.state, true);
    expect(run.state.streak).toBe(2);
    updateStreak(run.state, false);
    expect(run.state.streak).toBe(-1);
    expect(streakBonus(0)).toBe(0);
    expect(streakBonus(-6)).toBeGreaterThan(streakBonus(2));
  });

  it('adds base, win, streak and interest into round income', () => {
    const run = planRun(1, 20);
    run.state.streak = 2;
    const income = roundIncome(run.state, content, true);
    expect(income.total).toBe(ECONOMY.baseIncome + ECONOMY.winBonus + streakBonus(2) + 2);
  });

  it('levels up through several thresholds at once', () => {
    const run = planRun();
    run.state.level = 1;
    run.state.xp = 0;
    addXp(run.state, (XP_TO_NEXT[1] ?? 0) + (XP_TO_NEXT[2] ?? 0) + 1);
    expect(run.state.level).toBe(3);
    expect(run.state.xp).toBe(1);
  });

  it('buys XP for gold', () => {
    const run = planRun(1, ECONOMY.xpCost);
    run.state.level = 3;
    run.state.xp = 0;
    expect(run.buyXp().ok).toBe(true);
    expect(run.state.gold).toBe(0);
    expect(run.buyXp().ok).toBe(false);
  });
});
