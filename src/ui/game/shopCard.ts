// Shop card face: portrait, name, trait icon chips, price and the owned, upgrade and planned marks.
import type { Content } from '../../core/content';
import type { UnitDef } from '../../core/content/unit';
import { text, t } from '../../i18n';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Cls } from '../classes';
import { h, img, type Child } from '../dom';

export interface ShopCardInfo {
  readonly id: string;
  readonly price: number;
  /** Copies owned across bench and board, any star. */
  readonly owned: number;
  /** Buying this unit completes a merge. */
  readonly upgrade: boolean;
  /** Part of the planned team. */
  readonly planned: boolean;
}

/** One trait as a small round icon chip; the name lives in the title for hover and screen readers. */
export function traitChip(content: Content, id: string): HTMLElement {
  const trait = content.traits.get(id);
  const name = text.trait(id);
  return h('span', { cls: Cls.ShopTrait, text: trait.icon, title: name, vars: { '--trait': trait.color }, attrs: { 'aria-label': name } });
}

/** Child nodes that make up a shop card, in the order the CSS grid expects. */
export function shopCardFace(content: Content, def: UnitDef, info: ShopCardInfo): Child[] {
  const name = text.unit(def.id);
  return [
    img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, name),
    h(
      'span',
      { cls: Cls.ShopText },
      h('span', { cls: Cls.ShopName, text: name }),
      h('span', { cls: Cls.ShopTraits }, ...def.traits.map((id) => traitChip(content, id))),
      h('span', { cls: Cls.Gold, text: `🪙 ${info.price}` }),
      info.owned > 0 ? h('span', { cls: Cls.ShopOwnedBadge, text: t('shop.owned', { n: info.owned }) }) : null,
    ),
    info.planned ? h('span', { cls: Cls.ShopHeart, text: '❤', title: t('shop.planned') }) : null,
    info.upgrade ? h('span', { cls: Cls.ShopUpgrade, text: t('shop.upgrade') }) : null,
  ];
}
