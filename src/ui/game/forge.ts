// Item drops: previews while dragging, then equip or combine on release (onto a unit or another rail item).
import { Sfx } from '../../audio/sounds';
import { ForgeKind, previewCombine, previewEquip, type ForgePreview } from '../../core/items';
import { unitAt } from '../../core/roster';
import type { CommandResult } from '../../core/run/state';
import type { Run } from '../../core/run/run';
import type { AppContext } from '../context';
import type { ItemRail } from './itemRail';
import { PayloadKind, TargetKind, type Payload, type Target, type UnitItemPayload } from './types';

export class Forge {
  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly rail: ItemRail,
  ) {}

  /** What dropping `payload` on `target` would do, or null when it is not an item drop. */
  preview(payload: Payload | null, target: Target | null): ForgePreview | null {
    if (payload?.kind !== PayloadKind.Item || !target) return null;
    const state = this.run.state;
    if (target.kind === TargetKind.Item) return target.index === payload.index ? null : previewCombine(state, this.run.content, payload.index, target.index);
    if (target.kind !== TargetKind.Slot) return null;
    const unit = unitAt(state, target.ref);
    return unit ? previewEquip(state, this.run.content, payload.index, unit.uid) : null;
  }

  /** Hover feedback while an item is dragged. */
  over(payload: Payload | null, target: Target | null, el: HTMLElement | null): void {
    this.rail.showPreview(this.preview(payload, target), el);
  }

  /** Applies a drop of an item held by a unit: onto another unit moves it, onto the rail takes it off. */
  dropHeld(payload: UnitItemPayload, target: Target): boolean {
    let result: CommandResult | null = null;
    if (target.kind === TargetKind.Item) result = this.run.unequip(payload.uid, payload.slot);
    if (target.kind === TargetKind.Slot) {
      const unit = unitAt(this.run.state, target.ref);
      // Dropping an item back on its own unit is a no-op, not an error.
      if (unit && unit.uid !== payload.uid) result = this.run.moveItem(payload.uid, payload.slot, unit.uid);
    }
    if (!result?.ok) return false;
    this.ctx.audio.play(Sfx.Click);
    return true;
  }

  /** Applies an item drop. Returns true when something changed. */
  drop(payload: Payload, target: Target): boolean {
    this.rail.showPreview(null, null);
    if (payload.kind !== PayloadKind.Item) return false;
    const preview = this.preview(payload, target);
    if (!preview) return false;
    let ok = false;
    if (target.kind === TargetKind.Item) {
      ok = this.run.combine(payload.index, target.index).ok;
      if (ok && preview.ok) this.rail.flash(preview.slot);
    } else if (target.kind === TargetKind.Slot) {
      const unit = unitAt(this.run.state, target.ref);
      ok = unit ? this.run.equip(payload.index, unit.uid).ok : false;
      if (ok && unit && preview.ok && preview.kind === ForgeKind.Combine) this.ctx.battle.celebrate(unit.uid);
    }
    if (ok) this.ctx.audio.play(preview.ok && preview.kind === ForgeKind.Combine ? Sfx.Merge : Sfx.Buy);
    return ok;
  }
}
