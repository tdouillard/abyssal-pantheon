// Draws a unit's HP and mana bars: HP ticks every HP_TICK, mana ticks every manaTick, both on a dark backing.
import type { Graphics } from 'pixi.js';
import { BAR, HUD_COLOR } from '../config/art';
import type { Vitals } from './unitView';

/** Whether two vitals match, so the bars are only redrawn when a value changed. */
export function sameVitals(a: Vitals | null, b: Vitals | null): boolean {
  if (!a || !b) return a === b;
  return a.hp === b.hp && a.maxHp === b.maxHp && a.mana === b.mana && a.maxMana === b.maxMana && a.shield === b.shield;
}

/** Draws the bars with their top edge at `top` (native pixels, relative to the feet). */
export function drawVitalBars(g: Graphics, v: Vitals, top: number, teamColor: number): void {
  const x = -BAR.width / 2;
  const total = Math.max(v.maxHp, v.hp + v.shield);
  const hpW = Math.round((BAR.width * v.hp) / total);
  const shieldW = Math.round((BAR.width * v.shield) / total);
  const manaTop = top + BAR.hp + BAR.gap;
  g.rect(x - BAR.backing, top - BAR.backing, BAR.width + BAR.backing * 2, BAR.hp + BAR.gap + BAR.mana + BAR.backing * 2).fill(HUD_COLOR.ink);
  g.rect(x, top, hpW, BAR.hp).fill(teamColor);
  if (shieldW > 0) g.rect(x + hpW, top, shieldW, BAR.hp).fill(HUD_COLOR.shield);
  for (let hp = BAR.hpTick; hp < v.maxHp; hp += BAR.hpTick) g.rect(x + Math.round((BAR.width * hp) / total), top, 1, BAR.hp).fill(HUD_COLOR.ink);
  if (v.maxMana <= 0) return;
  g.rect(x, manaTop, Math.round((BAR.width * Math.min(v.mana, v.maxMana)) / v.maxMana), BAR.mana).fill(HUD_COLOR.mana);
  for (let mana = BAR.manaTick; mana < v.maxMana; mana += BAR.manaTick) g.rect(x + Math.round((BAR.width * mana) / v.maxMana), manaTop, 1, BAR.mana).fill(HUD_COLOR.ink);
}
