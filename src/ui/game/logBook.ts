// Page turning for the captain's log: one spread shows at a time, with a turn animation and a nav bar.
import { prefersReducedMotion } from '../../utils/motion';
import { t } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import { h, replace, toggle } from '../dom';

/** Turn steps: index 0 is the current spread, and higher indexes are older voyage pages. */
export const PageStep = { Older: 1, Newer: -1 } as const;

const TURN_KEYS: Readonly<Partial<Record<string, number>>> = {
  ArrowLeft: PageStep.Older,
  PageUp: PageStep.Older,
  q: PageStep.Older,
  Q: PageStep.Older,
  ArrowRight: PageStep.Newer,
  PageDown: PageStep.Newer,
  e: PageStep.Newer,
  E: PageStep.Newer,
};

/** The turn step a key asks for, or undefined when the key does not turn pages. */
export function turnStepFor(key: string): number | undefined {
  return TURN_KEYS[key];
}

export class PageTurner {
  readonly el: HTMLElement;
  readonly bar: HTMLElement;
  private readonly older: HTMLButtonElement;
  private readonly newer: HTMLButtonElement;
  private readonly pageLabel = h('span', { cls: Cls.LogNavPage });
  private current = 0;

  constructor(private readonly spreads: readonly HTMLElement[]) {
    this.older = button(t('log.nav.older'), () => this.turn(PageStep.Older), { small: true });
    this.newer = button(t('log.nav.newer'), () => this.turn(PageStep.Newer), { small: true });
    this.el = h('div', { cls: Cls.LogTurner }, ...spreads);
    this.bar = h('div', { cls: Cls.LogNav }, this.older, this.pageLabel, this.newer);
    spreads.forEach((spread, index) => toggle(spread, Cls.LogSpreadHidden, index !== 0));
    toggle(this.bar, Cls.LogSpreadHidden, spreads.length < 2);
    this.paintNav();
  }

  /** The shown spread: 0 is the current page. */
  get index(): number {
    return this.current;
  }

  turn(step: number): void {
    const next = Math.min(this.spreads.length - 1, Math.max(0, this.current + step));
    if (next !== this.current) this.show(next, step);
  }

  private show(next: number, step: number): void {
    const outgoing = this.spreads[this.current];
    const incoming = this.spreads[next];
    if (outgoing) toggle(outgoing, Cls.LogSpreadHidden, true);
    if (incoming) {
      toggle(incoming, Cls.LogSpreadHidden, false);
      incoming.classList.remove(Cls.LogTurnBack, Cls.LogTurnForward);
      if (!prefersReducedMotion()) incoming.classList.add(step > 0 ? Cls.LogTurnBack : Cls.LogTurnForward);
    }
    this.current = next;
    this.paintNav();
  }

  private paintNav(): void {
    this.older.disabled = this.current >= this.spreads.length - 1;
    this.newer.disabled = this.current === 0;
    replace(this.pageLabel, t('log.nav.page', { n: this.current + 1, total: this.spreads.length }));
  }
}
