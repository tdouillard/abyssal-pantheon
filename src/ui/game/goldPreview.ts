// Gold counter with the income expected next round; hover breaks the number down.
import type { Content } from '../../core/content';
import { roundIncome, type IncomeBreakdown } from '../../core/economy';
import type { RunState } from '../../core/run/state';
import { t } from '../../i18n';
import { Cls } from '../classes';
import type { AppContext } from '../context';
import { h } from '../dom';

/** Streaks at or above this value are previewed as a round won; below it, as a round lost. */
const ASSUMED_WIN_STREAK = 0;

export class GoldPreview {
  readonly el: HTMLElement;
  private readonly gold = h('span', { cls: Cls.Gold });
  private readonly next = h('span', { cls: Cls.GoldNext });
  private income: IncomeBreakdown | null = null;
  private note = '';

  constructor(ctx: AppContext) {
    this.el = h('div', { cls: Cls.GoldWrap }, this.gold, this.next);
    ctx.tooltip.attach(this.el, () => this.breakdown());
  }

  /** Refreshes the counter and the preview from the current run state. */
  update(state: RunState, content: Content): void {
    const won = state.streak >= ASSUMED_WIN_STREAK;
    this.income = roundIncome(state, content, won);
    this.note = t(won ? 'hud.assumeWin' : 'hud.assumeLoss', { streak: state.streak });
    this.gold.textContent = `🪙 ${state.gold}`;
    this.next.textContent = t('hud.nextIncome', { n: this.income.total });
  }

  private breakdown(): HTMLElement | null {
    const income = this.income;
    if (!income) return null;
    const row = (label: string, value: number): HTMLElement =>
      h('div', { cls: Cls.TipRow }, h('span', { text: label }), h('b', { text: `+${value}` }));
    return h(
      'div',
      { cls: Cls.IncomeTip },
      h('div', { cls: Cls.TipSub, text: this.note }),
      row(t('income.base'), income.base),
      row(t('income.win'), income.win),
      row(t('income.streak'), income.streak),
      row(t('income.interest'), income.interest),
      income.augments > 0 ? row(t('income.augments'), income.augments) : null,
      h('div', { cls: Cls.Divider }),
      row(t('income.total'), income.total),
    );
  }
}
