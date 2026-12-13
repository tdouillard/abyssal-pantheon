// Round results and the end of a run: combat sounds, banner text, achievements, banking pearls and leaving the game.
import { Sfx } from '../../audio/sounds';
import { MERGE } from '../../config/balance';
import { bossForecast } from '../../core/combat/bossForecast';
import type { CombatSim } from '../../core/combat/sim';
import { EventKind, type CombatEvent } from '../../core/combat/types';
import type { Content } from '../../core/content';
import type { WaveDef } from '../../core/content/wave';
import { bankRun } from '../../core/meta';
import type { RoundReport } from '../../core/run/rounds';
import { ownedUnits, RunOutcome, type RunState } from '../../core/run/state';
import { BossId } from '../../data/ids';
import { t, text } from '../../i18n';
import { Achievement } from '../../platform/platform';
import { ScreenId, type AppContext } from '../context';
import type { Hud } from './hud';

const BOSS_ACHIEVEMENT: Record<string, Achievement> = {
  [BossId.Kraken]: Achievement.KrakenSlain,
  [BossId.Jormungandr]: Achievement.JormungandrSlain,
  [BossId.Quetzalcoatl]: Achievement.QuetzalcoatlSlain,
  [BossId.Sleeper]: Achievement.SleeperWoken,
  [BossId.Scylla]: Achievement.ScyllaSlain,
  [BossId.Leviathan]: Achievement.LeviathanSlain,
  [BossId.Tiamat]: Achievement.TiamatSlain,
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

/** Sounds, boss-phase banners and the boss band readout for the combat events of one frame. */
export function reactToCombat(ctx: AppContext, hud: Hud, events: readonly CombatEvent[], sim: CombatSim): void {
  for (const event of events) {
    if (event.kind === EventKind.Damage) ctx.audio.play(event.crit ? Sfx.Crit : Sfx.Hit);
    else if (event.kind === EventKind.Cast) ctx.audio.play(Sfx.Cast);
    else if (event.kind === EventKind.Death) ctx.audio.play(Sfx.Death);
    else if (event.kind === EventKind.Hazard) ctx.audio.play(Sfx.Hazard);
    else if (event.kind === EventKind.Phase && sim.sim.boss) {
      const boss = sim.sim.boss.def;
      ctx.audio.bossPhase(boss.id);
      hud.setBossPhase(event.index);
      if (event.index > 0) hud.showBanner(text.bossPhase(boss.id, event.index), t('tip.phase', { n: event.index + 1, name: text.boss(boss.id) }), true);
    }
  }
  if (sim.sim.boss) hud.setBossForecast(bossForecast(sim.sim));
}
