// Item rail and forge (approved mockup: mockups/item-forge): pixel icons, combining in the rail, completion
// hints for a hovered unit, a preview of every drop before it happens, and the recipe sheet.
import { components, findRecipe, ForgeKind, isComponent, type ForgePreview } from '../../core/items';
import type { Run } from '../../core/run/run';
import { ownedUnits } from '../../core/run/state';
import { t, text } from '../../i18n';
import { itemIconUrl } from '../../render/pixel/itemIcon';
import { Attr, Cls } from '../classes';
import { button } from '../components/basic';
import type { DragManager } from '../components/drag';
import { openModal } from '../components/overlay';
import type { AppContext } from '../context';
import { h, img, replace, toggle } from '../dom';
import { bundleLines, statList } from '../statLines';
import { itemIcon, itemTooltip } from '../tooltips';
import { DropZone, PayloadKind, type Payload, type Target } from './types';

/** Gap between the preview and the element it describes, in CSS pixels. */
const PREVIEW_GAP = 10;

export class ItemRail {
  readonly el = h('div', { cls: Cls.ItemsRail });
  readonly preview = h('div', { cls: Cls.ForgePreview });
  private readonly list = h('div', {});
  private hintUid: number | null = null;
  private flashIndex = -1;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly drag: DragManager<Payload, Target>,
  ) {
    const recipes = button('📜', () => this.openRecipes(), { small: true, title: t('forge.recipes') });
    this.el.append(h('div', { cls: Cls.RailHead }, recipes), this.list);
  }

  render(): void {
    const { content, state } = this.run;
    const held = this.heldComponents();
    replace(
      this.list,
      ...state.inventory.map((id, index) => {
        const item = content.items.get(id);
        const completes = held.map((heldId) => (isComponent(item) ? findRecipe(content, heldId, id) : undefined)).find(Boolean);
        const slot = h(
          'div',
          { cls: [Cls.ItemSlot, completes && Cls.ItemHint, index === this.flashIndex && Cls.ItemFlash], attrs: { [Attr.Focus]: '', [Attr.Drop]: DropZone.Item, [Attr.Index]: index, tabindex: 0 } },
          itemIcon(item),
          completes ? h('span', { cls: Cls.ItemHintLabel, text: `→ ${text.item(completes.id)}` }) : null,
        );
        this.drag.source(slot, { kind: PayloadKind.Item, index }, () => itemIcon(item));
        this.drag.target(slot);
        this.ctx.tooltip.attach(slot, () => itemTooltip(item));
        return slot;
      }),
    );
    this.flashIndex = -1;
  }

  /** Components held by the hovered unit (their completions glow in the rail). */
  private heldComponents(): string[] {
    const unit = ownedUnits(this.run.state).find((owned) => owned.uid === this.hintUid);
    return (unit?.items ?? []).filter((id) => isComponent(this.run.content.items.get(id)));
  }

  setHint(uid: number | null): void {
    if (uid === this.hintUid) return;
    this.hintUid = uid;
    this.render();
  }

  /** Flashes a rail slot on the next render (after combining there). */
  flash(index: number): void {
    this.flashIndex = index;
  }

  /** Shows what a drop would do next to the element under the pointer; null hides it. */
  showPreview(preview: ForgePreview | null, anchor: HTMLElement | null): void {
    toggle(this.preview, Cls.ForgePreviewShow, preview !== null && anchor !== null);
    if (!preview || !anchor) return;
    const items = this.run.content.items;
    toggle(this.preview, Cls.ForgePreviewBad, !preview.ok);
    if (!preview.ok) replace(this.preview, `✖ ${t(`fail.${preview.reason}`)}`);
    else {
      const result = items.get(preview.result);
      const recipe = preview.kind === ForgeKind.Combine ? preview.inputs.flatMap((id, i) => [i ? '+' : null, itemIcon(items.get(id))]) : [t('forge.equip')];
      replace(this.preview, h('div', { cls: Cls.TipWithIcon }, ...recipe, '→', itemIcon(result), h('b', { text: text.item(result.id) })), statList(bundleLines(result)));
    }
    const rect = anchor.getBoundingClientRect();
    const box = this.preview.getBoundingClientRect();
    const left = rect.left - box.width - PREVIEW_GAP > 0 ? rect.left - box.width - PREVIEW_GAP : rect.right + PREVIEW_GAP;
    this.preview.style.left = `${left}px`;
    this.preview.style.top = `${Math.max(PREVIEW_GAP, rect.top)}px`;
  }

  /** 8 x 8 recipe grid; recipes you can build right now are highlighted. */
  openRecipes(): void {
    const { content, state } = this.run;
    const ids = components(content).map((item) => item.id);
    const inRail = (id: string): number => state.inventory.filter((owned) => owned === id).length;
    const held = new Set(ownedUnits(state).flatMap((unit) => unit.items));
    const can = (a: string, b: string): boolean =>
      a === b ? inRail(a) >= 2 || (held.has(a) && inRail(a) >= 1) : (inRail(a) > 0 || held.has(a)) && (inRail(b) > 0 || held.has(b)) && (inRail(a) > 0 || inRail(b) > 0);
    const head = (id?: string): HTMLElement => h('div', { cls: Cls.RecipeHead }, id ? img(itemIconUrl(content.items.get(id).icon), Cls.ItemIcon, text.item(id)) : null);
    const cells = ids.flatMap((a) => [
      head(a),
      ...ids.map((b) => {
        const recipe = findRecipe(content, a, b);
        const cell = h('div', { cls: [Cls.RecipeCell, can(a, b) && Cls.RecipeCan] }, recipe ? itemIcon(recipe) : null);
        if (recipe) this.ctx.tooltip.attach(cell, () => itemTooltip(recipe));
        return cell;
      }),
    ]);
    const modal = openModal({
      title: t('forge.recipes'),
      body: h('div', {}, h('p', { cls: Cls.TipMuted, text: t('forge.recipesHint') }), h('div', { cls: Cls.RecipeGrid }, head(), ...ids.map((id) => head(id)), ...cells)),
      actions: [button(t('menu.resume'), () => modal.close(), { primary: true })],
      onCancel: () => modal.close(),
    });
  }
}
