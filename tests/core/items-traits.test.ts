import { describe, expect, it } from 'vitest';
import { completedItems, components, findRecipe, ForgeKind, previewCombine, previewEquip } from '../../src/core/items';
import { Zone } from '../../src/core/roster';
import { traitStatuses } from '../../src/core/traits';
import { ComponentId, SpecialItemId, TraitId, UnitId } from '../../src/data/ids';
import { benchUnit, content, planRun } from '../helpers';

describe('items', () => {
  it('has a unique completed item for every pair of components', () => {
    const ids = components(content).map((item) => item.id);
    expect(ids).toHaveLength(8);
    const seen = new Set<string>();
    for (const [i, a] of ids.entries()) {
      for (const b of ids.slice(i)) {
        const recipe = findRecipe(content, a, b);
        expect(recipe, `${a}+${b}`).toBeDefined();
        seen.add(recipe?.id ?? '');
      }
    }
    expect(seen.size).toBe(completedItems(content).length);
  });

  it('combines a component onto a unit holding another component', () => {
    const run = planRun();
    const unit = benchUnit(run, UnitId.ReefWarden, 1, [ComponentId.Plate]);
    run.state.inventory = [ComponentId.Heart];
    expect(run.equip(0, unit.uid).ok).toBe(true);
    expect(unit.items).toEqual([findRecipe(content, ComponentId.Plate, ComponentId.Heart)?.id]);
    expect(run.state.inventory).toEqual([]);
  });

  it('caps a unit at three items', () => {
    const run = planRun();
    const unit = benchUnit(run, UnitId.ReefWarden, 1, ['kingsCutlass', 'bloodPearl', 'deepMantle']);
    run.state.inventory = [SpecialItemId.StormEmblem];
    expect(run.equip(0, unit.uid)).toEqual({ ok: false, reason: 'itemsFull' });
  });

  it('still combines into a full unit that holds a component', () => {
    const run = planRun();
    const unit = benchUnit(run, UnitId.ReefWarden, 1, ['kingsCutlass', 'deepMantle', ComponentId.Heart]);
    run.state.inventory = [ComponentId.Cutlass];
    const preview = previewEquip(run.state, content, 0, unit.uid);
    expect(preview).toMatchObject({ ok: true, kind: ForgeKind.Combine, result: 'leviathanCleaver', slot: 2 });
    expect(run.equip(0, unit.uid).ok).toBe(true);
    expect(unit.items).toEqual(['kingsCutlass', 'deepMantle', 'leviathanCleaver']);
  });

  it('combines two components in the inventory, keeping the result at the earlier slot', () => {
    const run = planRun();
    run.state.inventory = [ComponentId.Fin, ComponentId.Cutlass, ComponentId.Plate, ComponentId.Cutlass];
    expect(previewCombine(run.state, content, 3, 1)).toMatchObject({ ok: true, result: 'kingsCutlass', slot: 1 });
    expect(run.combine(3, 1).ok).toBe(true);
    expect(run.state.inventory).toEqual([ComponentId.Fin, 'kingsCutlass', ComponentId.Plate]);
  });

  it('refuses to combine completed items or the same slot', () => {
    const run = planRun();
    run.state.inventory = ['kingsCutlass', ComponentId.Fin];
    expect(run.combine(0, 1)).toEqual({ ok: false, reason: 'noRecipe' });
    expect(run.combine(1, 1)).toEqual({ ok: false, reason: 'invalid' });
    expect(run.state.inventory).toEqual(['kingsCutlass', ComponentId.Fin]);
  });
});

describe('traits', () => {
  it('counts unique units once and activates tiers', () => {
    const run = planRun();
    run.state.level = 9;
    const place = (id: string, col: number): void => {
      benchUnit(run, id);
      const index = run.state.bench.findIndex((unit) => unit?.defId === id);
      run.move({ zone: Zone.Bench, index }, { zone: Zone.Board, col, row: 0 });
    };
    place(UnitId.ReefWarden, 0);
    place(UnitId.ReefWarden, 1);
    place(UnitId.BrassTinker, 2);
    const coral = traitStatuses(run.state, content).find((status) => status.trait.id === TraitId.CoralGuard);
    expect(coral?.count).toBe(2);
    expect(coral?.tierIndex).toBe(0);
  });

  it('counts emblems as an extra trait', () => {
    const run = planRun();
    const unit = benchUnit(run, UnitId.ReefWarden, 1, [SpecialItemId.StormEmblem]);
    run.state.bench[0] = null;
    run.state.board.push({ unit, col: 0, row: 0 });
    const storm = traitStatuses(run.state, content).find((status) => status.trait.id === TraitId.Storm);
    expect(storm?.count).toBe(1);
  });
});
