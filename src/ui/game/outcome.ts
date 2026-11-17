// Round results and the end of a run: banner text, achievements, banking pearls and leaving the game.
import { MERGE } from '../../config/balance';
import type { Content } from '../../core/content';
import type { WaveDef } from '../../core/content/wave';
import { bankRun } from '../../core/meta';
import type { RoundReport } from '../../core/run/rounds';
import { ownedUnits, RunOutcome, type RunState } from '../../core/run/state';
import { BossId } from '../../data/ids';
import { t } from '../../i18n';
import { Achievement } from '../../platform/platform';
import { ScreenId, type AppContext } from '../context';

const BOSS_ACHIEVEMENT: Record<string, Achievement> = {
  [BossId.Kraken]: Achievement.KrakenSlain,
  [BossId.Jormungandr]: Achievement.JormungandrSlain,
  [BossId.Quetzalcoatl]: Achievement.QuetzalcoatlSlain,
  [BossId.Sleeper]: Achievement.SleeperWoken,
};

/** Banner title and subtitle for a finished round. */
export function resultText(content: Content, report: RoundReport): { title: string; sub: string } {
  const income = t('result.income', { n: report.income.total, ...report.income });
  const drops = report.dropItems.map((id) => content.items.get(id).icon).join(' ');
  const parts = [report.won ? '' : t('result.hullLost', { n: report.hullLost }), income, drops ? t('result.drops', { list: drops }) : ''];
  return { title: t(report.won ? 'result.won' : 'result.lost'), sub: parts.filter(Boolean).join(' · ') };
}

export function bossAchievement(ctx: AppContext, wave: WaveDef, report: RoundReport): void {
  const achievement = report.won && wave.bossId ? BOSS_ACHIEVEMENT[wave.bossId] : undefined;
  if (achievement) ctx.platform.unlockAchievement(achievement);
}

/** Banks pearls and unlocks, clears the saved run and shows the end screen. */
export function finishRun(ctx: AppContext, state: RunState): void {
  const victory = state.outcome === RunOutcome.Victory;
  const pearls = bankRun(ctx.meta, state, victory);
  if (victory) ctx.platform.unlockAchievement(Achievement.FirstVictory);
  if (ownedUnits(state).some((unit) => unit.star >= MERGE.maxStar)) ctx.platform.unlockAchievement(Achievement.ThreeStar);
  ctx.saves.clearRun();
  ctx.saveMeta();
  ctx.navigate(ScreenId.End, { ended: { state, pearls } });
}
