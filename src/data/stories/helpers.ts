// Builders and shared choices for story data files.
import { AnchorKind, OutcomeKind as O, RunFlag, type Outcome, type StoryBeat, type StoryChoice, type StoryDef } from '../../core/content/story';

export const gold = (amount: number): Outcome => ({ kind: O.Gold, amount });
export const hull = (amount: number): Outcome => ({ kind: O.Hull, amount });
export const progress = (amount = 1): Outcome => ({ kind: O.Progress, amount });
export const flag = (f: RunFlag, value: number, rounds?: number, ref?: string): Outcome => ({ kind: O.Flag, flag: f, value, rounds, ref });
export const fight = (waveId: string, win: Outcome[], lose: Outcome[] = []): Outcome => ({ kind: O.Fight, waveId, win, lose });
export const choice = (id: string, outcomes: Outcome[], extra: Partial<StoryChoice> = {}): StoryChoice => ({ id, outcomes, ...extra });
export const beat = (offset: number, choices: StoryChoice[] = [], extra: Partial<StoryBeat> = {}): StoryBeat => ({ offset, choices, ...extra });
export const world = (...worldIds: string[]): StoryDef['anchor'] => ({ kind: AnchorKind.World, worldIds });
export const atRound = (stage: number, round: number): StoryDef['anchor'] => ({ kind: AnchorKind.StageRound, stage, round });
/** Replaces the next boss of the stage (the first boss round ahead) with another wave. */
export const swapBoss = (waveId: string, win: Outcome[]): Outcome => ({ kind: O.ReplaceBoss, waveId, win });

export const BOSS_ROUNDS_LEFT = 3;
export const LAMP_PRICE = 4;
export const CULT_TRIBUTE = 10;
export const CHART_PIECES = 4;
export const CHART_GOLD = 8;

export const lightBeacon = choice('light', [gold(-LAMP_PRICE), flag(RunFlag.RevealNextWave, 1, 1), progress()], { requires: { minGold: LAMP_PRICE } });
export const ignoreKeeper = choice('ignore', [flag(RunFlag.ExtraElite, 1, 1)], { ends: true });
export const scavenge = choice('scavenge', [gold(6)]);
export const leaveCarcass = choice('leave', [hull(2)]);
export const bury = choice('bury', [gold(4)]);
export const bloom = choice('bloom', [{ kind: O.InterestCap, amount: 1 }]);
export const acceptGift = choice('accept', [{ kind: O.UpgradeAugment }, { kind: O.MaxHull, amount: -10 }, progress()]);
export const refuseGift = choice('refuse', [hull(1)]);

/** Chart beats: travel safely or deeply, or sell the pieces collected so far. */
export function chartBeat(offset: number): StoryBeat {
  const sells = Array.from({ length: CHART_PIECES }, (_, held) =>
    choice(`sell${held}`, [gold(CHART_GOLD * Math.max(1, held))], { requires: { minProgress: held, maxProgress: held }, ends: true }),
  );
  return beat(offset, [
    choice('safe', [hull(10), flag(RunFlag.SkipWave, 1, 1)]),
    choice('deep', [flag(RunFlag.ExtraElite, 1, 1), { kind: O.AugmentChoice }, progress()]),
    ...sells,
  ]);
}

