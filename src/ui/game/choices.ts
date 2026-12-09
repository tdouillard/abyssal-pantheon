// Modals for pending decisions: augments, relics, Treasure Drift, story beats and the feather carrier.
import type { Run } from '../../core/run/run';
import { ownedUnits, PendingKind, type Pending } from '../../core/run/state';
import { t, text } from '../../i18n';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Cls } from '../classes';
import { button, card } from '../components/basic';
import { openModal, type ModalHandle } from '../components/overlay';
import type { AppContext } from '../context';
import { itemTooltip, unitTooltip } from '../tooltips';
import { h, img } from '../dom';
import { openStoryScene } from './storyScene';


type Answer = number | string | null;

/** Opens the modal for the first pending decision. `answer` forwards the player's pick to the run. */
export function openChoice(ctx: AppContext, run: Run, pending: Pending, answer: (value: Answer) => void): ModalHandle {
  switch (pending.kind) {
    case PendingKind.Augment:
      return augmentModal(ctx, pending, answer);
    case PendingKind.Drift:
      return driftModal(ctx, pending, answer);
    case PendingKind.Story:
      return openStoryScene(ctx, run, pending, answer);
    case PendingKind.Carrier:
      return carrierModal(ctx, run, answer);
  }
}

function augmentModal(ctx: AppContext, pending: Extract<Pending, { kind: typeof PendingKind.Augment }>, answer: (value: Answer) => void): ModalHandle {
  const cards = pending.options.map((id, index) => {
    const augment = ctx.content.augments.get(id);
    return card({
      icon: augment.icon,
      title: text.augment(id),
      text: text.augmentDesc(id),
      tier: augment.tier,
      footer: h('span', { cls: Cls.Chip, text: t(`tier.${augment.tier}`) }),
      onPick: () => answer(index),
    });
  });
  const actions = pending.options.length === 0 ? [button(t('modal.skip'), () => answer(null), { primary: true })] : [];
  return openModal({ title: t(pending.relic ? 'modal.relic' : 'modal.augment'), cards, actions, body: pending.options.length === 0 ? t('modal.empty') : undefined });
}

function driftModal(ctx: AppContext, pending: Extract<Pending, { kind: typeof PendingKind.Drift }>, answer: (value: Answer) => void): ModalHandle {
  const cards = pending.options.map((option, index) => {
    const def = ctx.content.units.get(option.unitId);
    const item = ctx.content.items.get(option.itemId);
    const tile = card({
      icon: img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, text.unit(def.id)),
      title: text.unit(def.id),
      text: `${def.traits.map(text.trait).join(' · ')} — ${item.icon} ${text.item(item.id)}`,
      onPick: () => answer(index),
    });
    ctx.tooltip.attach(tile, () => h('div', {}, unitTooltip(ctx.content, def, 1), itemTooltip(item)));
    return tile;
  });
  return openModal({ title: t('modal.drift'), body: t('modal.driftHint'), cards });
}

function carrierModal(ctx: AppContext, run: Run, answer: (value: Answer) => void): ModalHandle {
  const cards = ownedUnits(run.state).map((unit) => {
    const def = ctx.content.units.get(unit.defId);
    return card({
      icon: img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, text.unit(def.id)),
      title: `${text.unit(def.id)} ${'★'.repeat(unit.star)}`,
      text: def.traits.map(text.trait).join(' · '),
      onPick: () => answer(unit.uid),
    });
  });
  const actions = cards.length === 0 ? [button(t('modal.storyContinue'), () => answer(null), { primary: true })] : [];
  return openModal({ title: t('modal.carrier'), cards, actions });
}
