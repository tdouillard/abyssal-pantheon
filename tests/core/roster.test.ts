import { describe, expect, it } from 'vitest';
import { BOARD } from '../../src/config/balance';
import { mergeAll, Zone } from '../../src/core/roster';
import { ownedUnits, Phase } from '../../src/core/run/state';
import { ComponentId, UnitId } from '../../src/data/ids';
import { benchUnit, planRun } from '../helpers';

describe('bench, board and merging', () => {
  it('merges three 1-stars into a 2-star and keeps items', () => {
    const run = planRun();
    benchUnit(run, UnitId.ReefWarden, 1, [ComponentId.Plate]);
    benchUnit(run, UnitId.ReefWarden);
    benchUnit(run, UnitId.ReefWarden, 1, [ComponentId.Heart]);
    mergeAll(run.state);
    const owned = ownedUnits(run.state);
    expect(owned).toHaveLength(1);
    expect(owned[0]?.star).toBe(2);
    expect(owned[0]?.items).toEqual([ComponentId.Plate, ComponentId.Heart]);
  });

  it('chains merges up to 3 stars', () => {
    const run = planRun();
    for (let i = 0; i < 2; i++) benchUnit(run, UnitId.TideAcolyte, 2);
    for (let i = 0; i < 3; i++) benchUnit(run, UnitId.TideAcolyte, 1);
    mergeAll(run.state);
    expect(ownedUnits(run.state).map((unit) => unit.star)).toEqual([3]);
  });

  it('merges across bench and board, keeping the board position', () => {
    const run = planRun();
    const keeper = benchUnit(run, UnitId.EelWhelp);
    run.move({ zone: Zone.Bench, index: 0 }, { zone: Zone.Board, col: 2, row: 1 });
    benchUnit(run, UnitId.EelWhelp);
    benchUnit(run, UnitId.EelWhelp);
    mergeAll(run.state);
    expect(run.state.board[0]?.unit.uid).toBe(keeper.uid);
    expect(run.state.board[0]?.unit.star).toBe(2);
  });

  it('buys into a full bench when the purchase completes a merge', () => {
    const run = planRun();
    const id = run.state.shop.slots[0] ?? '';
    benchUnit(run, id);
    benchUnit(run, id);
    while (run.state.bench.includes(null)) benchUnit(run, UnitId.ReefWarden === id ? UnitId.TideAcolyte : UnitId.ReefWarden, 3);
    expect(run.buy(0).ok).toBe(true);
    expect(ownedUnits(run.state).some((unit) => unit.defId === id && unit.star === 2)).toBe(true);
  });

  it('enforces the board cap by level and swaps occupied cells', () => {
    const run = planRun();
    run.state.level = 1;
    benchUnit(run, UnitId.ReefWarden);
    benchUnit(run, UnitId.TideAcolyte);
    expect(run.move({ zone: Zone.Bench, index: 0 }, { zone: Zone.Board, col: 0, row: 0 }).ok).toBe(true);
    expect(run.move({ zone: Zone.Bench, index: 1 }, { zone: Zone.Board, col: 1, row: 0 }).ok).toBe(false);
    expect(run.move({ zone: Zone.Bench, index: 1 }, { zone: Zone.Board, col: 0, row: 0 }).ok).toBe(true);
    expect(run.state.board[0]?.unit.defId).toBe(UnitId.TideAcolyte);
    expect(run.state.bench[1]?.defId).toBe(UnitId.ReefWarden);
  });

  it('rejects cells outside the player half', () => {
    const run = planRun();
    benchUnit(run, UnitId.ReefWarden);
    expect(run.move({ zone: Zone.Bench, index: 0 }, { zone: Zone.Board, col: 0, row: BOARD.playerRows }).ok).toBe(false);
  });

  it('rearranges the bench as often as the player likes during combat', () => {
    const run = planRun();
    benchUnit(run, UnitId.ReefWarden);
    benchUnit(run, UnitId.TideAcolyte);
    run.state.phase = Phase.Combat;
    expect(run.move({ zone: Zone.Bench, index: 0 }, { zone: Zone.Bench, index: 5 }).ok).toBe(true);
    expect(run.move({ zone: Zone.Bench, index: 5 }, { zone: Zone.Bench, index: 1 }).ok).toBe(true);
    expect(run.state.bench[1]?.defId).toBe(UnitId.ReefWarden);
    expect(run.move({ zone: Zone.Bench, index: 8 }, { zone: Zone.Bench, index: 2 }).ok).toBe(false);
  });
});
