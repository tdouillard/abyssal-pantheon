// Augment, relic and Treasure Drift offers, and what happens when the player picks one.
import { AUGMENT, DRIFT } from '../../config/balance';
import type { Rng } from '../../utils/rng';
import type { Content } from '../content';
import { AugmentEffectKind, AugmentTier, type AugmentDef } from '../content/augment';
import { addGold } from '../economy';
import { components, grantCompleted, grantComponents } from '../items';
import { addToBench, mergeAll } from '../roster';
import { shopUnits } from '../shop';
import { discover, Discovery } from './journal';
import { PendingKind, type DriftOption, type Pending, type RunState } from './state';

const TIER_ORDER: readonly AugmentTier[] = [AugmentTier.Silver, AugmentTier.Gold, AugmentTier.Prismatic];

function available(state: RunState, content: Content, tier: AugmentTier, relic: boolean): AugmentDef[] {
  return content.augments
    .all()
    .filter(
      (augment) =>
        augment.tier === tier &&
        Boolean(augment.relic) === relic &&
        !state.augments.includes(augment.id) &&
        (!augment.unlockId || state.unlocked.includes(augment.unlockId)),
    );
}

/** Builds a 1-of-3 offer of one tier. Relic offers fall back to augments when relics run out. */
export function offerOfTier(state: RunState, content: Content, tier: AugmentTier, relic: boolean, rng: Rng): Pending {
  const primary = rng.shuffle(available(state, content, tier, relic));
  const filler = relic ? rng.shuffle(available(state, content, tier, false)) : [];
  const options = [...primary, ...filler].slice(0, AUGMENT.choices).map((augment) => augment.id);
  return { kind: PendingKind.Augment, options, relic };
}

/** The regular augment offer for a stage: the tier is rolled from the stage's weights. */
export function offerAugments(state: RunState, content: Content, stageIndex: number, rng: Rng): Pending {
  const weights = AUGMENT.tierWeights[stageIndex] ?? AUGMENT.tierWeights[0] ?? [1];
  const tier = TIER_ORDER[rng.weighted(weights)] ?? AugmentTier.Silver;
  return offerOfTier(state, content, tier, false, rng);
}

/** Adds an augment or relic and pays out its one-time effects. */
export function gainAugment(state: RunState, content: Content, augmentId: string, rng: Rng): void {
  state.augments.push(augmentId);
  discover(state, Discovery.Relic, augmentId);
  for (const effect of content.augments.get(augmentId).effects) {
    if (effect.kind === AugmentEffectKind.GoldNow) addGold(state, effect.amount);
    if (effect.kind === AugmentEffectKind.HullNow) state.hull = Math.min(state.maxHull, state.hull + effect.amount);
    if (effect.kind === AugmentEffectKind.Components) grantComponents(state, content, effect.amount, rng);
    if (effect.kind === AugmentEffectKind.CompletedItems) grantCompleted(state, content, effect.amount, rng);
  }
}

/** Swaps a random held augment for a random one of the next tier up. Returns false when none can rise. */
export function upgradeAugment(state: RunState, content: Content, rng: Rng): boolean {
  const upgradable = state.augments.filter((id) => {
    const augment = content.augments.get(id);
    return !augment.relic && augment.tier !== AugmentTier.Prismatic;
  });
  if (upgradable.length === 0) return false;
  const oldId = rng.pick(upgradable);
  const nextTier = TIER_ORDER[TIER_ORDER.indexOf(content.augments.get(oldId).tier) + 1] ?? AugmentTier.Prismatic;
  const candidates = available(state, content, nextTier, false);
  if (candidates.length === 0) return false;
  state.augments = state.augments.filter((id) => id !== oldId);
  gainAugment(state, content, rng.pick(candidates).id, rng);
  return true;
}

/** Trades the newest regular augment for a fresh choice of the same tier. */
export function rerollAugment(state: RunState, content: Content, rng: Rng): Pending | null {
  const oldId = [...state.augments].reverse().find((id) => !content.augments.get(id).relic);
  if (!oldId) return null;
  state.augments = state.augments.filter((id) => id !== oldId);
  return offerOfTier(state, content, content.augments.get(oldId).tier, false, rng);
}

/** Treasure Drift: units of the stage's cost, each carrying a random component. */
export function offerDrift(state: RunState, content: Content, stageIndex: number, rng: Rng): Pending {
  const cost = DRIFT.costByStage[stageIndex] ?? 1;
  const units = rng.shuffle(shopUnits(content, state.unlocked).filter((unit) => unit.cost === cost));
  const options: DriftOption[] = units
    .slice(0, DRIFT.choices)
    .map((unit) => ({ unitId: unit.id, itemId: rng.pick(components(content)).id }));
  return { kind: PendingKind.Drift, options };
}

/** Adds a free unit to the bench. With a full bench the unit is paid out as gold instead. */
export function gainUnit(state: RunState, content: Content, unitId: string, star: number, items: string[] = []): void {
  const unit = { uid: state.nextUid++, defId: unitId, star, items };
  if (!addToBench(state, unit)) {
    addGold(state, Math.max(1, content.units.get(unitId).cost));
    state.inventory.push(...items);
    return;
  }
  mergeAll(state);
}
