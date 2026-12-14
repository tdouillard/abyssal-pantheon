// Applies story outcome primitives to the run state.
import type { Rng } from '../../utils/rng';
import type { Content } from '../content';
import { CARRIER_REF, OutcomeKind, chapterKey, type Outcome, type RunFlag } from '../content/story';
import { WaveKind } from '../content/wave';
import { addGold } from '../economy';
import { grantCompleted, grantComponents, takeBestItem } from '../items';
import { discover, Discovery, noteChapter } from './journal';
import { gainAugment, gainUnit, offerOfTier, rerollAugment, upgradeAugment } from './offers';
import { roundInfo } from './route';
import type { RunState, StoryProgress } from './state';

const FOREVER = Number.MAX_SAFE_INTEGER;

/** Index of the boss round that closes the current stage. */
function stageBossRound(state: RunState, content: Content): number {
  for (let index = state.roundIndex; roundInfo(content, index); index++) {
    if (content.waves.get(state.waves[index] ?? '').kind === WaveKind.Boss) return index;
  }
  return state.roundIndex;
}

function pushAugmentOffer(state: RunState, content: Content, rng: Rng): void {
  const offer = rerollAugment(state, content, rng);
  if (offer) state.pending.push(offer);
}

function setFlag(state: RunState, outcome: Extract<Outcome, { flag: RunFlag }>, story?: StoryProgress): void {
  const untilRound = outcome.rounds ? state.roundIndex + outcome.rounds - 1 : FOREVER;
  const ref = outcome.ref === CARRIER_REF ? String(story?.carrierUid ?? '') : outcome.ref;
  state.flags[outcome.flag] = { value: outcome.value, untilRound, ref };
}

function applyOutcome(state: RunState, content: Content, outcome: Outcome, rng: Rng, story?: StoryProgress): void {
  switch (outcome.kind) {
    case OutcomeKind.Gold:
      return addGold(state, outcome.amount);
    case OutcomeKind.Hull:
      state.hull = Math.min(state.maxHull, state.hull + outcome.amount);
      return;
    case OutcomeKind.MaxHull:
      state.maxHull = Math.max(1, state.maxHull + outcome.amount);
      state.hull = Math.min(state.hull, state.maxHull);
      return;
    case OutcomeKind.Components:
      grantComponents(state, content, outcome.amount, rng);
      return;
    case OutcomeKind.CompletedItems:
      grantCompleted(state, content, outcome.amount, rng);
      return;
    case OutcomeKind.InterestCap:
      state.interestCapBonus += outcome.amount;
      return;
    case OutcomeKind.Progress:
      if (story) story.progress += outcome.amount;
      return;
    case OutcomeKind.Chapter:
      return reachChapter(state, outcome.amount);
    case OutcomeKind.Item:
      state.inventory.push(outcome.itemId);
      return;
    case OutcomeKind.Unit:
      return gainUnit(state, content, outcome.unitId, outcome.star);
    case OutcomeKind.Relic:
      return gainAugment(state, content, outcome.augmentId, rng);
    case OutcomeKind.RelicChoice:
      state.pending.push(offerOfTier(state, content, outcome.tier, true, rng));
      return;
    case OutcomeKind.AugmentChoice:
      return pushAugmentOffer(state, content, rng);
    case OutcomeKind.UpgradeAugment:
      upgradeAugment(state, content, rng);
      return;
    case OutcomeKind.LoseBestItem:
      takeBestItem(state, content);
      return;
    case OutcomeKind.Unlock:
      return earnUnlock(state, outcome.unlockId);
    case OutcomeKind.Flag:
      return setFlag(state, outcome, story);
    case OutcomeKind.Fight:
      state.overrides.push({ roundIndex: state.roundIndex, waveId: outcome.waveId, win: [...outcome.win], lose: [...outcome.lose] });
      return;
    case OutcomeKind.Realm:
      discover(state, Discovery.Realm, outcome.worldId);
      state.overrides.push({ roundIndex: state.roundIndex, waveId: outcome.waveId, worldId: outcome.worldId, win: [], lose: [] });
      return;
    case OutcomeKind.ReplaceBoss:
      discover(state, Discovery.BossReplaced, content.waves.get(outcome.waveId).bossId ?? outcome.waveId);
      state.overrides.push({ roundIndex: stageBossRound(state, content), waveId: outcome.waveId, win: [...outcome.win], lose: [] });
  }
}

/** Raises the spine chapter (never lowers it) and notes it in the codex and the journal. */
function reachChapter(state: RunState, chapter: number): void {
  if (chapter > state.chapter) noteChapter(state, chapter);
  state.chapter = Math.max(state.chapter, chapter);
  const key = chapterKey(chapter);
  if (!state.stats.chaptersSeen.includes(key)) state.stats.chaptersSeen.push(key);
}

function earnUnlock(state: RunState, unlockId: string): void {
  if (state.earnedUnlocks.includes(unlockId)) return;
  state.earnedUnlocks.push(unlockId);
  discover(state, Discovery.Unlock, unlockId);
}

export function applyOutcomes(
  state: RunState,
  content: Content,
  outcomes: readonly Outcome[],
  rng: Rng,
  story?: StoryProgress,
): void {
  for (const outcome of outcomes) applyOutcome(state, content, outcome, rng, story);
}
