// Round flow: opening a round, resolving its combat, paying out and moving to the next.
import { ECONOMY, META } from '../../config/balance';
import { Rng } from '../../utils/rng';
import type { Content } from '../content';
import { AugmentEffectKind } from '../content/augment';
import { RunFlag, StoryTrigger } from '../content/story';
import { InterludeKind, WaveKind, type WaveDef } from '../content/wave';
import { Team, type CombatResult } from '../combat/types';
import { addGold, addXp, augmentSum, hullDamage, roundIncome, updateStreak } from '../economy';
import { grantCompleted, grantComponents } from '../items';
import { rollShop } from '../shop';
import { discover, Discovery, noteRound } from './journal';
import { offerHeading } from './headings';
import { offerAugments, offerDrift } from './offers';
import { applyOutcomes } from './outcomes';
import { overrideFor, roundInfo, totalRounds, waveFor, worldFor } from './route';
import { Phase, RunOutcome, type RoundReport, type RunState } from './state';
import { fireStoryTrigger, storyPendings } from './stories';

export type { RoundReport } from './state';

type RngKey = keyof RunState['rngState'];

/** Runs `fn` with one of the run's persistent random streams and saves the stream afterwards. */
export function withRng<T>(state: RunState, key: RngKey, fn: (rng: Rng) => T): T {
  const rng = new Rng(state.rngState[key]);
  const out = fn(rng);
  state.rngState[key] = rng.state;
  return out;
}

/** Opens the current round: queues interludes and story beats, then refreshes the shop. */
export function beginRound(state: RunState, content: Content): void {
  const info = roundInfo(content, state.roundIndex);
  if (!info) return;
  state.pending = [];
  state.heading = null;
  withRng(state, 'events', (rng) => {
    if (info.def.interlude === InterludeKind.Augment) state.pending.push(offerAugments(state, content, info.stageIndex, rng));
    if (info.def.interlude === InterludeKind.Drift) state.pending.push(offerDrift(state, content, info.stageIndex, rng));
  });
  state.pending.push(...storyPendings(state, content));
  if (!state.shop.locked) withRng(state, 'shop', (rng) => rollShop(state, content, rng));
  state.shop.locked = false;
  state.shop.freeRerolls = augmentSum(state, content, AugmentEffectKind.FreeRerolls);
  state.heading = withRng(state, 'events', (rng) => offerHeading(state, content, rng));
  state.phase = state.pending.length > 0 ? Phase.Choice : Phase.Plan;
}

function payDrops(state: RunState, content: Content, result: CombatResult): { gold: number; items: string[] } {
  const wave = waveFor(state, content);
  const bonusItems = wave.kind === WaveKind.Boss ? (state.flags[RunFlag.BossBonusItems]?.value ?? 0) : 0;
  const gold = (wave.drops.gold ?? 0) + result.bonusGold;
  addGold(state, gold);
  const items = withRng(state, 'loot', (rng) => [
    ...grantComponents(state, content, wave.drops.components ?? 0, rng),
    ...grantCompleted(state, content, (wave.drops.completed ?? 0) + bonusItems, rng),
  ]);
  return { gold, items };
}

function fireTriggers(state: RunState, content: Content, result: CombatResult, won: boolean): void {
  const wave = waveFor(state, content);
  if (won && wave.kind === WaveKind.Elite && result.deadPlayerUids.length === 0) {
    fireStoryTrigger(state, content, StoryTrigger.EliteFlawless);
  }
  for (const progress of state.stories) {
    if (progress.carrierUid !== null && result.deadPlayerUids.includes(progress.carrierUid)) {
      fireStoryTrigger(state, content, StoryTrigger.CarrierDied);
    }
  }
}

/** Writes the round, and a boss kill, into the voyage journal. */
function journalRound(state: RunState, content: Content, report: RoundReport, wave: WaveDef): void {
  const bossId = wave.bossId ?? null;
  noteRound(state, {
    label: report.label,
    worldId: worldFor(state, content).id,
    waveKind: wave.kind,
    bossId,
    won: report.won,
    hullLost: report.hullLost,
    dropGold: report.dropGold,
    income: report.income.total,
    items: [...report.dropItems],
  });
  if (report.won && bossId !== null) discover(state, Discovery.BossDefeated, bossId);
}

/** Applies the result of the current round's fight and returns a summary for the UI. */
export function resolveRound(state: RunState, content: Content, result: CombatResult): RoundReport {
  const info = roundInfo(content, state.roundIndex);
  const wave = waveFor(state, content);
  const won = result.winner === Team.Player;
  const isBoss = wave.kind === WaveKind.Boss;
  updateStreak(state, won);
  let hullLost = 0;
  let drops: { gold: number; items: string[] } = { gold: 0, items: [] };
  if (won) {
    state.stats.roundsWon += 1;
    if (isBoss) state.stats.bossesKilled += 1;
    drops = payDrops(state, content, result);
  } else {
    state.stats.roundsLost += 1;
    hullLost = hullDamage(state, content, info?.stageIndex ?? 0, result.survivors[Team.Enemy], isBoss);
    state.hull -= hullLost;
  }
  fireTriggers(state, content, result, won);
  const override = overrideFor(state);
  if (override) withRng(state, 'events', (rng) => applyOutcomes(state, content, won ? override.win : override.lose, rng));
  const income = roundIncome(state, content, won);
  addGold(state, income.total);
  addXp(state, ECONOMY.xpPerRound + augmentSum(state, content, AugmentEffectKind.XpPerRound));
  state.phase = Phase.Result;
  const report: RoundReport = { won, label: info?.label ?? '', hullLost, income, dropGold: drops.gold, dropItems: drops.items };
  journalRound(state, content, report, wave);
  state.lastReport = report;
  return report;
}

/** Moves to the next round, or ends the run on Hull 0 or after the final round. */
export function advanceRound(state: RunState, content: Content, lastWon: boolean): void {
  const previous = roundInfo(content, state.roundIndex);
  state.roundIndex += 1;
  for (const key of Object.keys(state.flags) as RunFlag[]) {
    if ((state.flags[key]?.untilRound ?? 0) < state.roundIndex) delete state.flags[key];
  }
  const next = roundInfo(content, state.roundIndex);
  if (next && previous && next.stageIndex !== previous.stageIndex) state.interestCapBonus = 0;
  const finished = state.roundIndex >= totalRounds(content);
  if (state.hull <= 0 || (finished && !lastWon)) {
    state.hull = Math.max(0, state.hull);
    state.outcome = RunOutcome.Defeat;
    state.phase = Phase.Ended;
  } else if (finished) {
    state.outcome = RunOutcome.Victory;
    state.phase = Phase.Ended;
  } else beginRound(state, content);
}

/** Pearls (meta currency) earned by a finished or abandoned run. */
export function pearlsEarned(state: RunState): number {
  const victory = state.outcome === RunOutcome.Victory ? META.pearlsForVictory : 0;
  return state.stats.roundsWon * META.pearlsPerRound + state.stats.bossesKilled * META.pearlsPerBoss + victory;
}
