// Modals for pending decisions: augments, relics, Treasure Drift, story beats and the feather carrier.
import type { Run } from '../../core/run/run';
import { ownedUnits, PendingKind, type Pending } from '../../core/run/state';
import { choiceAvailable } from '../../core/run/stories';
import { t, text } from '../../i18n';
import { unitPortrait } from '../../render/unitArt';
import { Cls } from '../classes';
import { button, card } from '../components/basic';
import { openModal, type ModalHandle } from '../components/overlay';
import type { AppContext } from '../context';
import { itemTooltip, unitTooltip } from '../describe';
import { h, img } from '../dom';

const PORTRAIT_BG = '#1d2a33';

type Answer = number | string | null;

/** Opens the modal for the first pending decision. `answer` forwards the player's pick to the run. */
export function openChoice(ctx: AppContext, run: Run, pending: Pending, answer: (value: Answer) => void): ModalHandle {
  switch (pending.kind) {
    case PendingKind.Augment:
      return augmentModal(ctx, pending, answer);
    case PendingKind.Drift:
      return driftModal(ctx, pending, answer);
    case PendingKind.Story:
      return storyModal(ctx, run, pending, answer);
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

function requirementText(need: { minGold?: number; trait?: { traitId: string; count: number } } | undefined): string {
  if (need?.minGold) return t('modal.requiresGold', { n: need.minGold });
  if (need?.trait) return t('modal.requiresTrait', { n: need.trait.count, trait: text.trait(need.trait.traitId) });
  return t('modal.locked');
}

function storyModal(ctx: AppContext, run: Run, pending: Extract<Pending, { kind: typeof PendingKind.Story }>, answer: (value: Answer) => void): ModalHandle {
  const story = ctx.content.stories.get(pending.storyId);
  const words = text.story(story.id);
  const progress = run.state.stories.find((entry) => entry.storyId === story.id);
  const beat = story.beats[pending.beat];
  const hero = h(
    'div',
    { cls: Cls.ModalHero, vars: { '--story-a': story.gradient[0], '--story-b': story.gradient[1], '--story-accent': story.accent } },
    h('span', { text: story.icon }),
    h('div', {}, h('span', { cls: Cls.Chip, text: words?.zone ?? '' }), h('span', { cls: Cls.Chip, text: words?.length ?? '' }), h('div', { text: words?.hook ?? '' })),
  );
  const choices = (beat?.choices ?? []).filter((choice) => pending.choiceIds.includes(choice.id));
  const cards = choices.map((choice) => {
    const [label, outcome] = words?.choices[choice.id] ?? [choice.id, ''];
    const available = progress ? choiceAvailable(run.state, ctx.content, progress, choice) : false;
    return card({
      icon: pending.auto ? '🎲' : story.icon,
      title: pending.auto ? `${t('modal.auto')}: ${label}` : label,
      text: outcome,
      disabled: !available,
      footer: available ? null : h('span', { cls: Cls.Chip, text: requirementText(choice.requires) }),
      onPick: () => answer(choice.id),
    });
  });
  const actions = choices.length === 0 ? [button(t('modal.storyContinue'), () => answer(null), { primary: true })] : [];
  return openModal({ title: words?.title ?? story.id, hero, body: words?.beats[pending.beat] ?? '', cards, actions });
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
