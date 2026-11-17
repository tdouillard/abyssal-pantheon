// The single bottom dock: gold and XP, bench (9), shop (5), reroll, XP, lock and fight.
import { BOARD, ECONOMY } from '../../config/balance';
import { xpToNext } from '../../core/economy';
import { unitCap, Zone } from '../../core/roster';
import type { Run } from '../../core/run/run';
import { ownedUnits, Phase, type UnitInstance } from '../../core/run/state';
import { sellValue, unitPrice } from '../../core/shop';
import { t, text } from '../../i18n';
import { unitPortrait } from '../../render/unitArt';
import { Attr, Cls } from '../classes';
import { button, progressBar } from '../components/basic';
import type { DragManager } from '../components/drag';
import type { AppContext } from '../context';
import { unitTooltip } from '../describe';
import { h, img, replace, toggle } from '../dom';
import { DropZone, PayloadKind, type GameCommands, type Payload, type Target } from './types';

const PORTRAIT_BG = '#1d2a33';

/** Portrait with star pips, used by the bench and the drag ghost. */
export function unitBadge(ctx: AppContext, unit: UnitInstance): HTMLElement {
  const def = ctx.content.units.get(unit.defId);
  return h('div', {}, img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, text.unit(def.id)), h('span', { cls: Cls.Stars, text: '★'.repeat(unit.star) }));
}

export class Dock {
  readonly el: HTMLElement;
  private readonly gold = h('div', { cls: Cls.Gold });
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

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly drag: DragManager<Payload, Target>,
    commands: GameCommands,
  ) {
    this.rerollBtn = button('', () => commands.reroll(), { small: true });
    this.xpBtn = button('', () => commands.buyXp(), { small: true });
    this.lockBtn = button('', () => commands.lock(), { small: true });
    this.fightBtn = button(t('hud.fight'), () => commands.fight(), { primary: true });
    drag.target(this.sell);
    const middle = h('div', { cls: Cls.DockMiddle }, this.bench, this.shop, this.sell);
    this.el = h(
      'div',
      { cls: Cls.Dock },
      h('div', { cls: Cls.DockEcon }, this.gold, this.level, this.xp.el, this.units),
      middle,
      h('div', { cls: Cls.DockActions }, this.rerollBtn, this.xpBtn, this.lockBtn, this.fightBtn),
    );
    for (let i = 0; i < BOARD.shopSize; i++) this.shop.append(this.shopCard(i, commands));
  }

  /** Shows the sell overlay while a unit is dragged. */
  setSelling(unit: UnitInstance | null): void {
    toggle(this.sell, Cls.SellActive, unit !== null);
    if (unit) this.sell.textContent = t('hud.sellFor', { n: sellValue(this.ctx.content, unit.defId, unit.star) });
  }

  render(): void {
    const state = this.run.state;
    const planning = state.phase === Phase.Plan;
    this.gold.textContent = `🪙 ${state.gold}`;
    const need = xpToNext(state.level);
    this.level.textContent = t('hud.level', { n: state.level });
    this.xp.set(need ? state.xp : 1, need ?? 1, need ? t('hud.xp', { xp: state.xp, need }) : t('hud.xpMax'));
    this.units.textContent = t('hud.units', { n: state.board.length, cap: unitCap(state, this.ctx.content) });
    this.rerollBtn.textContent = `${t('hud.reroll')} · ${state.shop.freeRerolls > 0 ? 0 : ECONOMY.rerollCost}`;
    this.xpBtn.textContent = `${t('hud.buyXp')} · ${ECONOMY.xpCost}`;
    this.lockBtn.textContent = state.shop.locked ? `🔒 ${t('hud.unlock')}` : `🔓 ${t('hud.lock')}`;
    toggle(this.lockBtn, Cls.BtnActive, state.shop.locked);
    [this.rerollBtn, this.xpBtn, this.lockBtn, this.fightBtn].forEach((btn) => (btn.disabled = !planning));
    this.renderBench();
    this.renderShop();
  }

  private renderBench(): void {
    const state = this.run.state;
    replace(
      this.bench,
      ...state.bench.map((unit, index) => {
        const slot = h('div', { cls: Cls.BenchSlot, attrs: { [Attr.Drop]: DropZone.Bench, [Attr.Index]: index, [Attr.Focus]: '', tabindex: 0 } });
        this.drag.target(slot);
        slot.setAttribute('aria-label', unit ? t('aria.unit', { name: text.unit(unit.defId), star: unit.star }) : t('aria.benchSlot', { n: index + 1 }));
        if (unit) {
          slot.append(unitBadge(this.ctx, unit));
          this.drag.source(slot, { kind: PayloadKind.Unit, ref: { zone: Zone.Bench, index }, uid: unit.uid }, () => unitBadge(this.ctx, unit));
          this.ctx.tooltip.attach(slot, () => unitTooltip(this.ctx.content, this.ctx.content.units.get(unit.defId), unit.star, unit.items));
        }
        return slot;
      }),
    );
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
    const owned = new Set(ownedUnits(state).map((unit) => unit.defId));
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
      card.classList.add(`${Cls.Cost}${def.cost}`);
      toggle(card, Cls.ShopOwned, owned.has(id));
      card.disabled = state.phase !== Phase.Plan;
      card.setAttribute('aria-label', t('aria.shopCard', { name: text.unit(id), n: unitPrice(state, this.ctx.content, id) }));
      replace(
        card,
        img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, text.unit(id)),
        h(
          'span',
          { cls: Cls.ShopText },
          h('span', { cls: Cls.ShopName, text: text.unit(id) }),
          h('span', { cls: Cls.ShopTraits, text: def.traits.map(text.trait).join(' · ') }),
          h('span', { cls: Cls.Gold, text: `🪙 ${unitPrice(state, this.ctx.content, id)}` }),
        ),
      );
    });
  }
}
