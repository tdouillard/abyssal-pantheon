// Pure helpers that turn combat state into what the battle view draws each frame.
import type { StatusKind } from '../core/content/effects';
import type { CombatUnit } from '../core/combat/types';
import { hexEquals, type Hex } from '../utils/hex';
import { STATUS_GLYPH } from './fxPalette';
import { hexToScreen, lerpPoint, type BoardLayout, type Point } from './layout';

export interface Tween {
  from: Hex;
  to: Hex;
  start: number;
  ticks: number;
}

export interface Vitals {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  shield: number;
}

/** Bar values for a unit; units without an ability show no mana bar. */
export function vitalsOf(unit: CombatUnit): Vitals {
  return { hp: unit.hp, maxHp: unit.stats.hp, mana: unit.mana, maxMana: unit.ability ? unit.stats.maxMana : 0, shield: unit.shield };
}

/** Glyph string for the statuses still active at `tick`. */
export function statusGlyphs(unit: CombatUnit, tick: number): string {
  const active = (Object.keys(unit.statuses) as StatusKind[]).filter((status) => (unit.statuses[status] ?? 0) > tick);
  return active.map((status) => STATUS_GLYPH[status]).join('');
}

/** Screen point of a unit, interpolated along its move tween. `done` means the tween has finished. */
export function tweenedPoint(layout: BoardLayout, unit: CombatUnit, tween: Tween | undefined, tick: number): { point: Point; done: boolean } {
  if (!tween || !hexEquals(tween.to, unit.pos)) return { point: hexToScreen(layout, unit.pos), done: false };
  const t = Math.min(1, (tick - tween.start) / Math.max(1, tween.ticks));
  return { point: lerpPoint(hexToScreen(layout, tween.from), hexToScreen(layout, tween.to), t), done: t >= 1 };
}
