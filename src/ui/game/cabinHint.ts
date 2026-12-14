// The once-per-run hint chip in the hub: which keys reach the deck and the log, and that the scene can be clicked.
import { h, toggle } from '../dom';
import { t } from '../../i18n';
import { Cls } from '../classes';

const CLOSE_GLYPH = '×';

/** A small dismissable chip, shown on the first cabin visit of each run. */
export class CabinHint {
  readonly el: HTMLElement;
  private dismissed = false;
  private wasRunStart = false;

  constructor() {
    const close = h('button', {
      cls: Cls.CabinHintClose,
      text: CLOSE_GLYPH,
      title: t('cabin.hintClose'),
      attrs: { type: 'button', 'aria-label': t('cabin.hintClose') },
      on: { click: () => this.dismiss() },
    });
    this.el = h('div', { cls: Cls.CabinHint }, h('span', { text: t('cabin.hint') }), close);
  }

  /** Shows the chip at the first visit of a run (`runStart`), until it is dismissed. */
  setRunStart(runStart: boolean): void {
    if (runStart && !this.wasRunStart) this.dismissed = false;
    this.wasRunStart = runStart;
    toggle(this.el, Cls.CabinHintOn, runStart && !this.dismissed);
  }

  private dismiss(): void {
    this.dismissed = true;
    toggle(this.el, Cls.CabinHintOn, false);
  }
}
