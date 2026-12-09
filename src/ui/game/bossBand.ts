// Boss nameplate band: name and subtitle, phase pips with names, core HP bar and the next-ability cast bar.
import { COMBAT } from '../../config/combat';
import type { BossCast, BossForecast } from '../../core/combat/bossForecast';
import type { BossDef } from '../../core/content/wave';
import { t, text } from '../../i18n';
import { Cls } from '../classes';
import { progressBar } from '../components/basic';
import { h, replace, toggle } from '../dom';

const PERCENT = 100;

export class BossBand {
  readonly el: HTMLElement;
  private readonly name = h('div', { cls: Cls.BossName });
  private readonly sub = h('div', { cls: Cls.BossSub });
  private readonly pips = h('div', { cls: Cls.PhaseTrack });
  private readonly hp = progressBar(Cls.BossHp);
  private readonly cast = progressBar(Cls.BossCast);
  private boss: BossDef | null = null;
  private phase = -1;
  private lastHp = -1;
  private lastCast = '';

  constructor() {
    const centre = h('div', { cls: Cls.BossCentre }, this.pips, this.hp.el);
    this.el = h('div', { cls: Cls.BossBand }, h('div', { cls: Cls.BossTitle }, this.name, this.sub), centre, this.cast.el);
    this.setBoss(null, '');
  }

  /** Shows the band for a boss round (and hides it otherwise). `where` is the round and world line. */
  setBoss(boss: BossDef | null, where: string): void {
    const changed = this.boss?.id !== boss?.id;
    this.boss = boss;
    toggle(this.el, Cls.BossBandOn, boss !== null);
    if (!boss) return;
    this.name.textContent = text.boss(boss.id);
    this.sub.textContent = t('boss.sub', { world: where });
    if (!changed) return;
    this.lastHp = -1;
    this.lastCast = '';
    this.setForecast(null, 1);
    this.setPhase(-1);
  }

  /** Phase pips: filled for every phase reached, with the current one named in full colour. */
  setPhase(phaseIndex: number): void {
    const boss = this.boss;
    this.phase = phaseIndex;
    replace(
      this.pips,
      ...(boss?.phases ?? []).map((_, index) =>
        h(
          'div',
          { cls: [Cls.PhasePip, index <= phaseIndex && Cls.PhasePipDone, index === phaseIndex && Cls.PhasePipNow] },
          h('i', { cls: Cls.PhasePipBar }),
          t('boss.phase', { n: index + 1, name: text.bossPhase(boss?.id ?? '', index) }),
        ),
      ),
    );
  }

  /** Per-frame readout from the sim's forecast; `speed` makes the countdown match what the player sees. */
  setForecast(forecast: BossForecast | null, speed: number): void {
    if (forecast && forecast.phaseIndex !== this.phase) this.setPhase(forecast.phaseIndex);
    const hp = Math.round((forecast?.hpFraction ?? 1) * PERCENT);
    if (hp !== this.lastHp) {
      this.lastHp = hp;
      this.hp.set(hp, PERCENT, `${hp}%`);
    }
    this.renderCast(forecast?.next ?? null, speed);
  }

  private renderCast(next: BossCast | null, speed: number): void {
    toggle(this.cast.el, Cls.BossCastOn, next !== null);
    if (!next) return;
    const seconds = Math.max(0, next.ticksLeft) / COMBAT.ticksPerSecond / speed;
    const total = next.totalTicks;
    const key = `${next.hazardId}:${next.telegraphed}:${seconds.toFixed(1)}:${Math.round(next.ticksLeft / Math.max(1, total / PERCENT))}`;
    if (key === this.lastCast) return;
    this.lastCast = key;
    toggle(this.cast.el, Cls.BossCastArmed, next.telegraphed);
    const name = text.hazard(next.hazardId);
    this.cast.set(total - next.ticksLeft, total, t(next.telegraphed ? 'boss.cast' : 'boss.next', { name, n: seconds.toFixed(1) }));
  }
}
