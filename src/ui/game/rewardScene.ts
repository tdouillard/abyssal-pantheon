// Reward vignettes: augment picks and Treasure Drift as framed cards with a header plate. Number keys pick a card.
import type { DriftOption, Pending, PendingKind } from '../../core/run/state';
import { t, text } from '../../i18n';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Attr, Cls } from '../classes';
import { button } from '../components/basic';
import { openModal, type ModalHandle } from '../components/overlay';
import type { AppContext } from '../context';
import { h, img } from '../dom';
import { itemTooltip, unitTooltip } from '../tooltips';
import { rewardKeyIndex, rewardTierClass } from './rewardMap';

type Answer = number | string | null;
type AugmentPending = Extract<Pending, { kind: typeof PendingKind.Augment }>;
type DriftPending = Extract<Pending, { kind: typeof PendingKind.Drift }>;

/** Set per card so the entrance animation staggers. */
const INDEX_VAR = '--reward-i';

/** Opens the augment pick: one tall card per offer. `answer` gets the picked index, or null when nothing is offered. */
export function openAugmentReward(ctx: AppContext, pending: AugmentPending, answer: (value: Answer) => void): ModalHandle {
  const cards = pending.options.map((id, index) => augmentCard(ctx, id, index, answer));
  const header = plate(t(pending.relic ? 'reward.relicHeader' : 'reward.augmentHeader'), null);
  const content = cards.length > 0 ? h('div', { cls: Cls.RewardCards }, ...cards) : h('p', { cls: Cls.RewardHint, text: t('modal.empty') });
  const skip = cards.length === 0 ? button(t('modal.skip'), () => answer(null), { primary: true }) : null;
  const body = h('div', { cls: Cls.RewardBody }, header, content, skip);
  return openRewardModal(t(pending.relic ? 'modal.relic' : 'modal.augment'), body, cards);
}

/** Treasure Drift: flotsam bobbing on a dark band, one unit per card with its pre-attached item. */
export function openDriftReward(ctx: AppContext, pending: DriftPending, answer: (value: Answer) => void): ModalHandle {
  const cards = pending.options.map((option, index) => driftCard(ctx, option, index, answer));
  const band = h('div', { cls: Cls.DriftBand }, h('div', { cls: Cls.RewardCards }, ...cards));
  const body = h('div', { cls: Cls.RewardBody }, plate(t('modal.drift'), t('modal.driftHint')), band);
  return openRewardModal(t('modal.drift'), body, cards);
}

/** The shared modal shell: untitled (the plate is the heading), number keys bound for its lifetime. */
function openRewardModal(title: string, body: HTMLElement, cards: readonly HTMLElement[]): ModalHandle {
  const stopKeys = pickByNumberKey(cards);
  return openModal({ title, untitled: true, boxClass: Cls.Reward, body, onClose: stopKeys });
}

/** The header plate: a framed title over an optional hint line, like the story's title plate. */
function plate(title: string, hint: string | null): HTMLElement {
  return h('header', { cls: Cls.RewardPlate }, h('h2', { cls: Cls.RewardTitle, text: title }), hint ? h('p', { cls: Cls.RewardHint, text: hint }) : null);
}

/** Number keys click the card they name. Capture phase, so the run's own digit shortcuts (buy slots) never see them. */
function pickByNumberKey(cards: readonly HTMLElement[]): () => void {
  const onKey = (event: KeyboardEvent): void => {
    const index = rewardKeyIndex(event.key, cards.length);
    if (index === null) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    cards[index]?.click();
  };
  window.addEventListener('keydown', onKey, true);
  return () => window.removeEventListener('keydown', onKey, true);
}

function augmentCard(ctx: AppContext, id: string, index: number, answer: (value: Answer) => void): HTMLButtonElement {
  const augment = ctx.content.augments.get(id);
  return h(
    'button',
    {
      cls: [Cls.RewardCard, rewardTierClass(augment.tier)],
      attrs: { type: 'button', [Attr.Focus]: '' },
      vars: { [INDEX_VAR]: String(index) },
      on: { click: () => answer(index) },
    },
    h('span', { cls: Cls.RewardRibbon, text: t(`tier.${augment.tier}`) }),
    h('span', { cls: Cls.RewardKey, text: String(index + 1) }),
    h('span', { cls: Cls.RewardIcon, text: augment.icon }),
    h('span', { cls: Cls.RewardName, text: text.augment(id) }),
    h('span', { cls: Cls.RewardEffect, text: text.augmentDesc(id) }),
  );
}

function driftCard(ctx: AppContext, option: DriftOption, index: number, answer: (value: Answer) => void): HTMLButtonElement {
  const def = ctx.content.units.get(option.unitId);
  const item = ctx.content.items.get(option.itemId);
  const tile = h(
    'button',
    {
      cls: Cls.DriftCard,
      attrs: { type: 'button', [Attr.Focus]: '' },
      vars: { [INDEX_VAR]: String(index) },
      on: { click: () => answer(index) },
    },
    h('span', { cls: Cls.RewardKey, text: String(index + 1) }),
    img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, text.unit(def.id)),
    h('span', { cls: Cls.RewardName, text: text.unit(def.id) }),
    h('span', { cls: Cls.DriftCost, text: t('drift.cost', { n: def.cost }) }),
    h('span', { cls: Cls.DriftTraits }, ...def.traits.map((trait) => h('span', { cls: Cls.Chip, text: text.trait(trait) }))),
    h(
      'span',
      { cls: Cls.DriftItem },
      h('span', { cls: Cls.DriftItemIcon, text: item.icon }),
      h('span', { text: t('drift.carries', { name: text.item(item.id) }) }),
    ),
  );
  ctx.tooltip.attach(tile, () => h('div', {}, unitTooltip(ctx.content, def, 1), itemTooltip(item)));
  return tile;
}
