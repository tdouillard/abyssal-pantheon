// Plan-phase roster: places the formation and the revealed enemy wave, sets their bars and collects range sources.
import { BOARD } from '../config/balance';
import type { UnitSpec } from '../core/combat/types';
import type { Content } from '../core/content';
import type { Stats } from '../core/content/stats';
import type { BoardRule } from '../core/content/world';
import type { BoardSlot, UnitInstance } from '../core/run/state';
import { hexToScreen, type BoardLayout } from './layout';
import { planVitals } from './planVitals';
import { planRange } from './rangeHexes';
import type { RangeOverlay, RangeSource } from './rangeOverlay';
import type { UnitView } from './unitView';

export interface RosterTarget {
  readonly layout: BoardLayout;
  readonly content: Content;
  readonly rule: BoardRule | undefined;
  readonly range: RangeOverlay;
  readonly views: Map<string, UnitView>;
  readonly ensure: (key: string, defId: string, enemy: boolean, star: number) => UnitView;
}

/** Places the plan roster. `statsOf` gives each player unit's final stats; without it the bars are left empty. */
export function applyPlan(
  target: RosterTarget,
  board: readonly BoardSlot[],
  enemies: readonly UnitSpec[] | null,
  hiddenUid: number | null,
  statsOf?: (unit: UnitInstance) => Stats,
): void {
  const wanted = new Set<string>();
  const sources: RangeSource[] = [];
  for (const slot of board) {
    const key = `p:${slot.unit.uid}:${slot.unit.star}`;
    wanted.add(key);
    const view = target.ensure(key, slot.unit.defId, false, slot.unit.star);
    const origin = { col: slot.col, row: BOARD.playerRows + slot.row };
    view.moveTo(hexToScreen(target.layout, origin));
    view.setGhost(slot.unit.uid === hiddenUid);
    view.setItems(slot.unit.items);
    const stats = statsOf?.(slot.unit);
    if (!stats) continue;
    view.setVitals(planVitals(stats, target.content.units.get(slot.unit.defId).ability !== undefined));
    sources.push({ uid: slot.unit.uid, origin, range: planRange(stats.range, target.rule) });
  }
  (enemies ?? []).forEach((spec, index) => {
    const key = `e:${index}:${spec.defId}:${spec.pos.col},${spec.pos.row}`;
    wanted.add(key);
    const view = target.ensure(key, spec.defId, true, spec.star);
    view.moveTo(hexToScreen(target.layout, spec.pos));
    view.setVitals(planVitals(spec.stats, spec.ability !== undefined));
  });
  target.range.setPlan(sources, (enemies ?? []).map((spec) => spec.pos));
  for (const [key, view] of target.views) {
    if (wanted.has(key)) continue;
    view.destroy();
    target.views.delete(key);
  }
}
