// Modals for pending decisions: augments, relics, Treasure Drift, story beats and the feather carrier.
import type { Run } from '../../core/run/run';
import { ownedUnits, PendingKind, type Pending } from '../../core/run/state';
import { t, text } from '../../i18n';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Cls } from '../classes';
import { button, card } from '../components/basic';
import { openModal, type ModalHandle } from '../components/overlay';
import type { AppContext } from '../context';
import { img } from '../dom';
import { openAugmentReward, openDriftReward } from './rewardScene';
import { openStoryScene } from './storyScene';

type Answer = number | string | null;

/** Opens the modal for the first pending decision. `answer` forwards the player's pick to the run. */
export function openChoice(ctx: AppContext, run: Run, pending: Pending, answer: (value: Answer) => void): ModalHandle {
  switch (pending.kind) {
    case PendingKind.Augment:
      return openAugmentReward(ctx, pending, answer);
    case PendingKind.Drift:
      return openDriftReward(ctx, pending, answer);
    case PendingKind.Story:
      return openStoryScene(ctx, run, pending, answer);
    case PendingKind.Carrier:
      return carrierModal(ctx, run, answer);
  }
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
