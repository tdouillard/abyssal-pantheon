// Star presentation and mark helpers: scale and aura per star level, stable item colours, bounded pulse.
import { describe, expect, it } from 'vitest';
import { AuraKind, ITEM_PALETTE, MARK } from '../../src/config/art';
import { starStyleOf } from '../../src/render/starStyle';
import { auraPulse, badgeLeft, badgeRowTop, itemMarkColor } from '../../src/render/unitMarks';

describe('starStyleOf', () => {
  it('scales and auras each star level', () => {
    expect(starStyleOf(1)).toEqual({ scale: 1, aura: AuraKind.None });
    expect(starStyleOf(2).aura).toBe(AuraKind.Silver);
    expect(starStyleOf(3).aura).toBe(AuraKind.Gold);
    expect(starStyleOf(3).scale).toBeGreaterThan(starStyleOf(2).scale);
  });

  it('falls back to one star for unknown levels', () => {
    expect(starStyleOf(9)).toEqual(starStyleOf(1));
  });
});

describe('itemMarkColor', () => {
  it('gives the same item the same colour from the palette', () => {
    expect(itemMarkColor('pike')).toBe(itemMarkColor('pike'));
    expect(ITEM_PALETTE).toContain(itemMarkColor('pike'));
  });
});

describe('trait badge layout', () => {
  it('centres a row of badges on x = 0 with an even gap', () => {
    const first = badgeLeft(3, 0);
    const middle = badgeLeft(3, 1);
    const last = badgeLeft(3, 2);
    expect(Math.abs(middle + MARK.badgeSize / 2)).toBeLessThanOrEqual(0.5);
    expect(middle - first).toBe(MARK.badgeSpacing);
    expect(last - middle).toBe(MARK.badgeSpacing);
  });

  it('keeps a single badge row above the star pips with a gap', () => {
    const starY = -40;
    const bottom = badgeRowTop(starY) + MARK.badgeSize - 1;
    expect(bottom).toBeLessThan(starY - 1);
    expect(starY - 1 - bottom - 1).toBe(MARK.badgeRise);
  });
});

describe('auraPulse', () => {
  it('stays between the pulse floor and full alpha', () => {
    for (let t = 0; t < 10; t += 0.07) {
      const alpha = auraPulse(t);
      expect(alpha).toBeGreaterThanOrEqual(0.64);
      expect(alpha).toBeLessThanOrEqual(1);
    }
  });
});
