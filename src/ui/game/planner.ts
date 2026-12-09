// Team planner overlay: the codex and the planned team, opened from the top bar without pausing combat.
import { plannedDefIds, planTraitCounts } from '../../core/plan';
import type { Run } from '../../core/run/run';
import { FailReason, Phase } from '../../core/run/state';
import { t } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import type { AppContext } from '../context';
import { h, replace, toggle } from '../dom';
import { CodexGrid } from './codexGrid';
import { PlannerBoard } from './plannerBoard';
import { PlannerInfo } from './plannerInfo';
import { traitRows } from './plannerTraits';

export const PlannerTab = { Codex: 'codex', Team: 'team' } as const;
export type PlannerTab = (typeof PlannerTab)[keyof typeof PlannerTab];

export class TeamPlanner {
  /** Top-bar buttons that open the overlay. The game screen mounts it. */
  readonly bar: HTMLElement;
  /** The overlay itself. Non-blocking: during combat it lets clicks reach the board. */
  readonly el: HTMLElement;
  private readonly modal: HTMLElement;
  private readonly tabButtons: Record<PlannerTab, HTMLButtonElement>;
  private readonly hint = h('div', { cls: Cls.PlannerHint });
  private readonly grid: CodexGrid;
  private readonly board: PlannerBoard;
  private readonly info: PlannerInfo;
  private readonly traits = h('div', { cls: Cls.PlannerTraits });
  private tab: PlannerTab = PlannerTab.Codex;
  private shown = false;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
  ) {
    this.grid = new CodexGrid(ctx, { pick: (defId) => this.pick(defId), inspect: (defId) => this.inspect(defId) });
    this.board = new PlannerBoard(ctx, run, { changed: () => this.refresh(), inspect: (defId) => this.inspect(defId) });
    this.info = new PlannerInfo(ctx);
    this.tabButtons = {
      [PlannerTab.Codex]: this.tabButton(PlannerTab.Codex, t('planner.codex')),
      [PlannerTab.Team]: this.tabButton(PlannerTab.Team, t('planner.team')),
    };
    const close = h('button', { cls: Cls.PlannerClose, text: '✕', attrs: { type: 'button', 'aria-label': t('planner.close') }, on: { click: () => this.hide() } });
    const head = h('div', { cls: Cls.PlannerHead }, this.tabButtons[PlannerTab.Codex], this.tabButtons[PlannerTab.Team], close);
    const side = h('aside', { cls: Cls.PlannerSide }, this.board.el, h('div', { cls: Cls.PlannerSection, text: t('planner.traits') }), this.traits);
    const body = h('div', { cls: Cls.PlannerBody }, this.grid.el, side);
    this.modal = h('section', { cls: Cls.PlannerModal, attrs: { role: 'dialog', 'aria-label': t('planner.codex') } }, head, this.grid.toolbar, this.hint, body);
    this.el = h('div', { cls: Cls.PlannerOverlay }, this.modal, this.info.el);
    this.el.addEventListener('click', (event) => {
      if (event.target === this.el) this.hide();
    });
    this.bar = h(
      'div',
      { cls: Cls.PlannerBar },
      button(t('planner.codex'), () => this.show(PlannerTab.Codex), { small: true }),
      button(t('planner.team'), () => this.show(PlannerTab.Team), { small: true }),
    );
  }

  /** Opens the overlay on a tab. */
  show(tab: PlannerTab): void {
    this.tab = tab;
    this.shown = true;
    this.el.classList.add(Cls.PlannerOverlayShow);
    document.addEventListener('keydown', this.onKey, true);
    this.refresh();
  }

  hide(): void {
    if (!this.shown) return;
    this.shown = false;
    this.el.classList.remove(Cls.PlannerOverlayShow);
    this.info.close();
    document.removeEventListener('keydown', this.onKey, true);
    // Drop focus left on the opener so Space starts the fight instead of reopening the planner.
    if (document.activeElement instanceof HTMLElement && this.bar.contains(document.activeElement)) document.activeElement.blur();
  }

  /** Brings the open overlay in line with the run state. Does nothing while closed. */
  refresh(): void {
    if (!this.shown) return;
    const { state, content } = this.run;
    this.el.classList.toggle(Cls.PlannerPassive, state.phase === Phase.Combat);
    toggle(this.modal, Cls.PlannerTeamMode, this.tab === PlannerTab.Team);
    for (const tab of Object.values(PlannerTab)) toggle(this.tabButtons[tab], Cls.PlannerTabActive, tab === this.tab);
    this.hint.textContent = t(this.tab === PlannerTab.Team ? 'planner.hintTeam' : 'planner.hintCodex');
    this.grid.render(plannedDefIds(state));
    this.board.render();
    replace(this.traits, ...traitRows(planTraitCounts(state, content)));
  }

  dispose(): void {
    this.hide();
    this.bar.remove();
    this.el.remove();
  }

  private tabButton(tab: PlannerTab, label: string): HTMLButtonElement {
    return h('button', { cls: Cls.PlannerTab, text: label, attrs: { type: 'button' }, on: { click: () => this.show(tab) } });
  }

  /** Escape closes the unit details first, then the overlay. Stopping it keeps the run menu from opening. */
  private readonly onKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    event.preventDefault();
    if (this.info.shown) this.info.close();
    else this.hide();
  };

  private pick(defId: string): void {
    if (this.tab === PlannerTab.Team) this.apply(defId);
  }

  private inspect(defId: string): void {
    const def = this.ctx.content.units.get(defId);
    this.info.open(def, plannedDefIds(this.run.state).has(defId), () => this.apply(defId));
  }

  /** Adds or removes a unit and returns whether it is planned afterwards. */
  private apply(defId: string): boolean {
    const planned = plannedDefIds(this.run.state).has(defId);
    const result = planned ? this.run.planRemove(defId) : this.run.planAdd(defId);
    if (!result.ok && result.reason === FailReason.BoardFull) this.board.flashFull();
    this.refresh();
    return plannedDefIds(this.run.state).has(defId);
  }
}
