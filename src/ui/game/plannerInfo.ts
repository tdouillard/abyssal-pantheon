// Unit details inside the planner: the shared unit tooltip body plus an add or remove button.
import type { UnitDef } from '../../core/content/unit';
import { t } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import type { AppContext } from '../context';
import { h, replace } from '../dom';
import { unitTooltip } from '../tooltips';

export class PlannerInfo {
  readonly el = h('div', { cls: Cls.PlannerInfo });

  constructor(private readonly ctx: AppContext) {}

  get shown(): boolean {
    return this.el.classList.contains(Cls.PlannerInfoShow);
  }

  /** Shows a unit. `toggle` flips its plan membership and returns whether it is now planned. */
  open(def: UnitDef, planned: boolean, toggle: () => boolean): void {
    const action = button(planned ? t('planner.remove') : t('planner.add'), () => this.open(def, toggle(), toggle), { primary: !planned });
    action.classList.add(Cls.PlannerInfoAction);
    replace(
      this.el,
      h('button', { cls: Cls.PlannerClose, text: '✕', attrs: { type: 'button', 'aria-label': t('planner.close') }, on: { click: () => this.close() } }),
      unitTooltip(this.ctx.content, def, 0),
      h('div', { cls: Cls.PlannerInfoPlanned, text: planned ? t('planner.inPlan') : t('planner.notInPlan') }),
      action,
    );
    this.el.classList.add(Cls.PlannerInfoShow);
  }

  close(): void {
    this.el.classList.remove(Cls.PlannerInfoShow);
  }
}
