// Tests for taking items off units and moving them between units.
import { describe, expect, it } from 'vitest';
import { findRecipe } from '../../src/core/items';
import { ComponentId, SpecialItemId, UnitId } from '../../src/data/ids';
import { benchUnit, content, planRun } from '../helpers';

describe('managing items on units', () => {
  it('unequips an item back into the inventory', () => {
    const run = planRun();
    const unit = benchUnit(run, UnitId.ReefWarden, 1, [ComponentId.Plate, ComponentId.Heart]);
    expect(run.unequip(unit.uid, 0).ok).toBe(true);
    expect(unit.items).toEqual([ComponentId.Heart]);
    expect(run.state.inventory).toEqual([ComponentId.Plate]);
  });

  it('moves an item to a unit with a free slot', () => {
    const run = planRun();
    const from = benchUnit(run, UnitId.ReefWarden, 1, [SpecialItemId.StormEmblem, ComponentId.Fin]);
    const to = benchUnit(run, UnitId.ReefWarden, 1, []);
    expect(run.moveItem(from.uid, 0, to.uid).ok).toBe(true);
    expect(from.items).toEqual([ComponentId.Fin]);
    expect(to.items).toEqual([SpecialItemId.StormEmblem]);
    expect(run.state.inventory).toEqual([]);
  });

  it('combines a moved component with a matching component on the target', () => {
    const run = planRun();
    const from = benchUnit(run, UnitId.ReefWarden, 1, [ComponentId.Plate]);
    const to = benchUnit(run, UnitId.ReefWarden, 1, [ComponentId.Heart]);
    expect(run.moveItem(from.uid, 0, to.uid).ok).toBe(true);
    expect(from.items).toEqual([]);
    expect(to.items).toEqual([findRecipe(content, ComponentId.Plate, ComponentId.Heart)?.id]);
  });

  it('rejects a move onto a full unit and leaves the item where it was', () => {
    const run = planRun();
    const full = ['kingsCutlass', 'bloodPearl', 'deepMantle'];
    const from = benchUnit(run, UnitId.ReefWarden, 1, [SpecialItemId.StormEmblem]);
    const to = benchUnit(run, UnitId.ReefWarden, 1, full);
    expect(run.moveItem(from.uid, 0, to.uid)).toEqual({ ok: false, reason: 'itemsFull' });
    expect(from.items).toEqual([SpecialItemId.StormEmblem]);
    expect(to.items).toEqual(full);
    expect(run.state.inventory).toEqual([]);
  });

  it('rejects an invalid slot, an unknown unit, and a move onto the same unit', () => {
    const run = planRun();
    const unit = benchUnit(run, UnitId.ReefWarden, 1, [ComponentId.Plate]);
    const other = benchUnit(run, UnitId.ReefWarden, 1, []);
    expect(run.unequip(unit.uid, 1)).toEqual({ ok: false, reason: 'invalid' });
    expect(run.unequip(unit.uid, -1)).toEqual({ ok: false, reason: 'invalid' });
    expect(run.unequip(9999, 0)).toEqual({ ok: false, reason: 'invalid' });
    expect(run.moveItem(unit.uid, 3, other.uid)).toEqual({ ok: false, reason: 'invalid' });
    expect(run.moveItem(unit.uid, 0, 9999)).toEqual({ ok: false, reason: 'invalid' });
    expect(run.moveItem(unit.uid, 0, unit.uid)).toEqual({ ok: false, reason: 'invalid' });
    expect(unit.items).toEqual([ComponentId.Plate]);
  });
});
