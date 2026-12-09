// The single bottom dock: bench row above the shop row, gold and XP, reroll, lock and fight.
import { BOARD, COPIES_PER_STAR, ECONOMY } from '../../config/balance';
import { xpToNext } from '../../core/economy';
import { plannedDefIds } from '../../core/plan';
import { unitCap, Zone } from '../../core/roster';
import type { Run } from '../../core/run/run';
import { canManage, ownedUnits, Phase, type UnitInstance } from '../../core/run/state';
import { sellValue, unitPrice } from '../../core/shop';
import { t, text } from '../../i18n';
import { AnimState, BODY_CROP, UnitCanvas } from '../../render/unitCanvas';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Attr, Cls, costClass } from '../classes';
import { button, progressBar } from '../components/basic';
import type { DragManager } from '../components/drag';
import { onInspect } from '../components/inspect';
import type { AppContext } from '../context';
import { itemIcon, unitTooltip } from '../tooltips';
import { h, img, replace, toggle } from '../dom';
import { GoldPreview } from './goldPreview';
import { shopCardFace, traitChip } from './shopCard';
import { DropZone, PayloadKind, type GameCommands, type Payload, type Target } from './types';

/** Copies of a 1-star unit that merge into a 2-star. */
const COPIES_FOR_MERGE = COPIES_PER_STAR[2] ?? 0;

/** Portrait with star pips, used by the bench and the drag ghost. */
export function unitBadge(ctx: AppContext, unit: UnitInstance): HTMLElement {
  const def = ctx.content.units.get(unit.defId);
  return h('div', {}, img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, text.unit(def.id)), h('span', { cls: Cls.Stars, text: '★'.repeat(unit.star) }));
}

export class Dock {
  readonly el: HTMLElement;
  private readonly preview: GoldPreview;
  private readonly level = h('div', { cls: Cls.Level });
  private readonly xp = progressBar();
  private readonly units = h('div', { cls: Cls.Level });
  private readonly bench = h('div', { cls: Cls.Bench });
  private readonly shop = h('div', { cls: Cls.Shop });
  private readonly sell = h('div', { cls: Cls.SellZone, attrs: { [Attr.Drop]: DropZone.Sell } });
  private readonly rerollBtn: HTMLButtonElement;
  private readonly xpBtn: HTMLButtonElement;
  private readonly lockBtn: HTMLButtonElement;
  private readonly fightBtn: HTMLButtonElement;
  /** Animated bench sprites by unit uid. */
  private sprites = new Map<number, UnitCanvas>();

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly drag: DragManager<Payload, Target>,
    private readonly commands: GameCommands,
  ) {
    this.preview = new GoldPreview(ctx);
    this.rerollBtn = button('', () => commands.reroll(), { small: true });
    this.xpBtn = button('', () => commands.buyXp(), { small: true });
    this.lockBtn = button('', () => commands.lock(), { small: true });
    this.fightBtn = button('', () => commands.fight(), { primary: true });
    drag.target(this.sell);
    // The sell overlay covers only the shop row: selling is a shop-side drop, the bench has none.
    const middle = h('div', { cls: Cls.DockMiddle }, this.bench, h('div', { cls: Cls.DockShop }, this.shop, this.sell));
    const econ = h('div', { cls: Cls.DockEcon }, this.preview.el, this.level, this.xp.el, this.units);
    this.el = h(
      'div',
      { cls: Cls.Dock },
      econ,
      middle,
      h('div', { cls: Cls.DockActions }, this.rerollBtn, this.xpBtn, this.lockBtn, this.fightBtn),
    );
    for (let i = 0; i < BOARD.shopSize; i++) this.shop.append(this.shopCard(i, commands));
  }

  /** Shows the sell overlay while a unit is dragged (plan phase only: selling a unit mid-fight would skew interest). */
  setSelling(unit: UnitInstance | null): void {
    const sellable = unit !== null && this.run.state.phase === Phase.Plan;
    toggle(this.sell, Cls.SellActive, sellable);
    if (unit && sellable) this.sell.textContent = t('hud.sellFor', { n: sellValue(this.ctx.content, unit.defId, unit.star) });
  }

  render(): void {
    const state = this.run.state;
    const planning = state.phase === Phase.Plan;
    const shopping = canManage(state);
    this.preview.update(state, this.ctx.content);
    const need = xpToNext(state.level);
    this.level.textContent = t('hud.level', { n: state.level });
    this.xp.set(need ? state.xp : 1, need ?? 1, need ? t('hud.xp', { xp: state.xp, need }) : t('hud.xpMax'));
    this.units.textContent = t('hud.units', { n: state.board.length, cap: unitCap(state, this.ctx.content) });
    this.rerollBtn.textContent = `${t('hud.reroll')} · ${state.shop.freeRerolls > 0 ? 0 : ECONOMY.rerollCost}`;
    this.xpBtn.textContent = `${t('hud.buyXp')} · ${ECONOMY.xpCost}`;
    this.lockBtn.textContent = state.shop.locked ? `🔒 ${t('hud.unlock')}` : `🔓 ${t('hud.lock')}`;
    toggle(this.lockBtn, Cls.BtnActive, state.shop.locked);
    [this.rerollBtn, this.xpBtn, this.lockBtn].forEach((btn) => (btn.disabled = !shopping));
    this.fightBtn.textContent = this.ctx.settings.planTimer ? t('hud.fight') : t('hud.ready');
    this.fightBtn.disabled = !planning;
    this.renderBench();
    this.renderShop();
  }

  /** Defs with exactly two 1-star copies owned: buying a third merges them. */
  private mergeReady(): Set<string> {
    const counts = new Map<string, number>();
    for (const unit of ownedUnits(this.run.state)) if (unit.star === 1) counts.set(unit.defId, (counts.get(unit.defId) ?? 0) + 1);
    return new Set([...counts].filter(([, n]) => n === COPIES_FOR_MERGE - 1).map(([id]) => id));
  }

  /** Copies owned per unit id, across every star. */
  private copies(): Map<string, number> {
    const counts = new Map<string, number>();
    for (const unit of ownedUnits(this.run.state)) counts.set(unit.defId, (counts.get(unit.defId) ?? 0) + 1);
    return counts;
  }

  /** Full-body sprite standing on the bench shelf, with star pips and item icons. */
  private benchSprite(unit: UnitInstance): HTMLElement {
    const def = this.ctx.content.units.get(unit.defId);
    let sprite = this.sprites.get(unit.uid);
    if (!sprite) {
      sprite = new UnitCanvas(def, undefined, BODY_CROP);
      this.sprites.set(unit.uid, sprite);
    }
    sprite.canvas.className = Cls.BenchSprite;
    return h(
      'div',
      {},
      sprite.canvas,
      h('span', { cls: Cls.BenchStars, text: '★'.repeat(unit.star) }),
      h('span', { cls: Cls.BenchTraits }, ...def.traits.map((id) => traitChip(this.ctx.content, id))),
      h('span', { cls: Cls.BenchItems }, ...unit.items.map((id) => itemIcon(this.ctx.content.items.get(id)))),
    );
  }

  private renderBench(): void {
    const state = this.run.state;
    const ready = this.mergeReady();
    const inShop = new Set(state.shop.slots);
    const alive = new Set(state.bench.flatMap((unit) => (unit ? [unit.uid] : [])));
    for (const uid of [...this.sprites.keys()]) if (!alive.has(uid)) this.sprites.delete(uid);
    replace(
      this.bench,
      ...state.bench.map((unit, index) => {
        const slot = h('div', { cls: Cls.BenchSlot, attrs: { [Attr.Drop]: DropZone.Bench, [Attr.Index]: index, [Attr.Focus]: '', tabindex: 0 } });
        this.drag.target(slot);
        slot.setAttribute('aria-label', unit ? t('aria.unit', { name: text.unit(unit.defId), star: unit.star }) : t('aria.benchSlot', { n: index + 1 }));
        if (unit) {
          slot.append(this.benchSprite(unit));
          toggle(slot, Cls.BenchReady, unit.star === 1 && ready.has(unit.defId) && inShop.has(unit.defId));
          this.drag.source(slot, { kind: PayloadKind.Unit, ref: { zone: Zone.Bench, index }, uid: unit.uid }, () => unitBadge(this.ctx, unit));
          this.ctx.tooltip.attach(slot, () => unitTooltip(this.ctx.content, this.ctx.content.units.get(unit.defId), unit.star, unit.items));
          onInspect(slot, () => this.commands.inspect(unit.uid));
          slot.addEventListener('pointerenter', () => {
            this.sprites.get(unit.uid)?.play(AnimState.Attack);
            this.commands.hoverUnit(unit.uid);
          });
          slot.addEventListener('pointerleave', () => this.commands.hoverUnit(null));
        }
        return slot;
      }),
    );
  }

  /** Advances the bench animations. */
  tick(dt: number): void {
    this.sprites.forEach((sprite) => sprite.tick(dt));
  }

  private shopCard(slot: number, commands: GameCommands): HTMLButtonElement {
    const card = h('button', { cls: Cls.ShopCard, attrs: { type: 'button', [Attr.Focus]: '' }, on: { click: () => commands.buy(slot) } });
    this.ctx.tooltip.attach(card, () => {
      const id = this.run.state.shop.slots[slot];
      return id ? unitTooltip(this.ctx.content, this.ctx.content.units.get(id), 0) : null;
    });
    return card;
  }

  private renderShop(): void {
    const state = this.run.state;
    const copies = this.copies();
    const ready = this.mergeReady();
    const planned = plannedDefIds(state);
    [...this.shop.children].forEach((node, slot) => {
      const card = node as HTMLButtonElement;
      const id = state.shop.slots[slot];
      card.className = Cls.ShopCard;
      if (!id) {
        card.classList.add(Cls.ShopEmpty);
        replace(card);
        return;
      }
      const def = this.ctx.content.units.get(id);
      const price = unitPrice(state, this.ctx.content, id);
      const info = { id, price, owned: copies.get(id) ?? 0, upgrade: ready.has(id), planned: planned.has(id) };
      card.classList.add(costClass(def.cost));
      toggle(card, Cls.ShopOwned, info.owned > 0);
      toggle(card, Cls.ShopMerge, info.upgrade);
      toggle(card, Cls.ShopPlanned, info.planned);
      card.disabled = !canManage(state);
      card.setAttribute('aria-label', t('aria.shopCard', { name: text.unit(id), n: price }));
      replace(card, ...shopCardFace(this.ctx.content, def, info));
    });
  }
}
