import { describe, expect, it } from 'vitest';
import { UnitRole } from '../../src/core/content/unit';
import { WaveKind } from '../../src/core/content/wave';
import { completedItems, components } from '../../src/core/items';
import { validateContent } from '../../src/data/validate';
import { content } from '../helpers';

describe('content', () => {
  it('passes validation', () => {
    expect(validateContent(content)).toEqual([]);
  });

  it('meets the vertical slice scope', () => {
    const units = content.units.all();
    expect(units.filter((unit) => unit.role === UnitRole.Shop).length).toBeGreaterThanOrEqual(40);
    for (let cost = 1; cost <= 5; cost++) expect(units.some((unit) => unit.role === UnitRole.Shop && unit.cost === cost)).toBe(true);
    expect(content.traits.all().length).toBeGreaterThanOrEqual(10);
    expect(components(content)).toHaveLength(8);
    expect(completedItems(content).length + components(content).length).toBeGreaterThanOrEqual(20);
    expect(content.augments.all().filter((augment) => !augment.relic).length).toBeGreaterThanOrEqual(15);
    expect(units.filter((unit) => unit.role === UnitRole.Enemy).length).toBeGreaterThanOrEqual(12);
    expect(content.stories.all().length).toBeGreaterThanOrEqual(8);
    expect(content.worlds.all()).toHaveLength(20);
    expect(content.waves.all().filter((wave) => wave.kind === WaveKind.Boss).length).toBeGreaterThanOrEqual(3);
  });

  it('gives every trait at least two shop units', () => {
    const shop = content.units.all().filter((unit) => unit.role === UnitRole.Shop);
    for (const trait of content.traits.all()) {
      expect(shop.filter((unit) => unit.traits.includes(trait.id)).length, trait.id).toBeGreaterThanOrEqual(2);
    }
  });
});
