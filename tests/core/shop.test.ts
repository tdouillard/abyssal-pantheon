import { describe, expect, it } from 'vitest';
import { BOARD, ECONOMY } from '../../src/config/balance';
import { rollShop, sellValue } from '../../src/core/shop';
import { Rng } from '../../src/utils/rng';
import { UnitId } from '../../src/data/ids';
import { benchUnit, content, planRun } from '../helpers';

describe('shop', () => {
  it('rolls only 1-cost units at level 1', () => {
    const run = planRun();
    run.state.level = 1;
    rollShop(run.state, content, new Rng(3));
    expect(run.state.shop.slots).toHaveLength(BOARD.shopSize);
    for (const id of run.state.shop.slots) expect(content.units.get(id ?? '').cost).toBe(1);
  });

  it('is deterministic for a seed', () => {
    const a = planRun(11);
    const b = planRun(11);
    expect(a.state.shop.slots).toEqual(b.state.shop.slots);
    a.reroll();
    b.reroll();
    expect(a.state.shop.slots).toEqual(b.state.shop.slots);
  });

  it('buys a unit onto the bench and takes it from the pool', () => {
    const run = planRun();
    const id = run.state.shop.slots[0] ?? '';
    const before = run.state.pool[id] ?? 0;
    expect(run.buy(0).ok).toBe(true);
    expect(run.state.bench[0]?.defId).toBe(id);
    expect(run.state.pool[id]).toBe(before - 1);
    expect(run.state.shop.slots[0]).toBeNull();
  });

  it('refuses purchases without gold', () => {
    const run = planRun(7, 0);
    expect(run.buy(0)).toEqual({ ok: false, reason: 'noGold' });
  });

  it('sells for the unit value and returns copies to the pool', () => {
    const run = planRun(7, 0);
    const unit = benchUnit(run, UnitId.CoralKnight, 2);
    const pool = run.state.pool[UnitId.CoralKnight] ?? 0;
    expect(run.sell(unit.uid).ok).toBe(true);
    expect(run.state.gold).toBe(sellValue(content, UnitId.CoralKnight, 2));
    expect(run.state.pool[UnitId.CoralKnight]).toBe(pool + 3);
  });

  it('charges for rerolls and keeps a locked shop between rounds', () => {
    const run = planRun(7, 10);
    run.reroll();
    expect(run.state.gold).toBe(10 - ECONOMY.rerollCost);
    run.toggleLock();
    expect(run.state.shop.locked).toBe(true);
  });
});
