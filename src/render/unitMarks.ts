// Small pixel marks around a unit: star pips, item squares, trait badge layout and the star aura.
import type { Graphics } from 'pixi.js';
import { AURA, HUD_COLOR, ITEM_PALETTE, MARK, type AuraKind } from '../config/art';
import { hashString } from './color';

const STAR_HALF = 1;
const STAR_SPREAD = 6;

/** Colour of an item's mark: stable per item id. */
export function itemMarkColor(itemId: string): number {
  return ITEM_PALETTE[hashString(itemId) % ITEM_PALETTE.length] ?? ITEM_PALETTE[0];
}

/** Star pips centred on row `y`. */
export function drawStars(g: Graphics, star: number, y: number): void {
  for (let i = 0; i < star; i++) {
    const sx = (i - (star - 1) / 2) * STAR_SPREAD;
    g.rect(sx - STAR_HALF, y, STAR_HALF * 2 + 1, 1).fill(HUD_COLOR.star);
    g.rect(sx, y - STAR_HALF, 1, STAR_HALF * 2 + 1).fill(HUD_COLOR.star);
  }
}

/** Up to three item squares, each with a dark outline, centred on x = 0 with their top edge at `y`. */
export function drawItemMarks(g: Graphics, colors: readonly number[], y: number): void {
  const count = colors.length;
  colors.forEach((color, i) => {
    const sx = Math.round((i - (count - 1) / 2) * MARK.itemSpacing - MARK.itemSize / 2);
    g.rect(sx - MARK.itemOutline, y - MARK.itemOutline, MARK.itemSize + MARK.itemOutline * 2, MARK.itemSize + MARK.itemOutline * 2).fill(HUD_COLOR.ink);
    g.rect(sx, y, MARK.itemSize, MARK.itemSize).fill(color);
  });
}

/** Left edge of trait badge `index` in a row of `count` badges, centred on x = 0. */
export function badgeLeft(count: number, index: number): number {
  return Math.round((index - (count - 1) / 2) * MARK.badgeSpacing - MARK.badgeSize / 2);
}

/** Top edge of the trait badge row: it sits `badgeRise` rows above the star pips centred on `starY`. */
export function badgeRowTop(starY: number): number {
  return starY - STAR_HALF - MARK.badgeRise - MARK.badgeSize;
}

/** Soft ground aura around the feet: silver for two stars, gold for three. Nothing for one star. */
export function drawAura(g: Graphics, kind: AuraKind, rx: number, ry: number): void {
  g.clear();
  if (kind === 'none') return;
  const color = kind === 'gold' ? AURA.gold : AURA.silver;
  const alpha = kind === 'gold' ? AURA.goldAlpha : AURA.silverAlpha;
  g.ellipse(0, 0, rx * AURA.widen, ry * AURA.widen).fill({ color, alpha: alpha * 0.5 });
  g.ellipse(0, 0, rx * AURA.widen, ry * AURA.widen).stroke({ color, width: 1, alpha });
}

/** Alpha of the gold aura at `clock` seconds: pulses between full and (1 - depth). */
export function auraPulse(clock: number): number {
  return 1 - AURA.pulseDepth + AURA.pulseDepth * (0.5 + 0.5 * Math.sin(clock * AURA.pulseRate));
}
