// Codex grid for the team planner: every shop unit, grouped by cost or trait, with search and sort.
import { UnitRole, type UnitDef } from '../../core/content/unit';
import { t, text } from '../../i18n';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Cls, costClass } from '../classes';
import { onInspect } from '../components/inspect';
import type { AppContext } from '../context';
import { h, img, replace, type Child } from '../dom';
import { unitTooltip } from '../tooltips';

export const GroupBy = { Cost: 'cost', Trait: 'trait' } as const;
export type GroupBy = (typeof GroupBy)[keyof typeof GroupBy];

export const SortBy = { Name: 'name', Cost: 'cost', Archetype: 'archetype' } as const;
export type SortBy = (typeof SortBy)[keyof typeof SortBy];

export interface CodexHandlers {
  /** A tile was clicked (the planner decides whether that adds or removes). */
  pick(defId: string): void;
  /** A tile was right-clicked or long-pressed. */
  inspect(defId: string): void;
}

interface Section {
  title: string;
  colour: string;
  units: UnitDef[];
}

/** Keeps a select's value inside its option list, falling back to the default. */
function pick<T extends string>(options: readonly T[], value: string, fallback: T): T {
  return options.find((option) => option === value) ?? fallback;
}

/** Archetype label of a shop unit, or an empty string for units without one. */
export function archetypeLabel(def: UnitDef): string {
  return def.archetype ? t(`arch.${def.archetype}`) : '';
}

function byName(a: UnitDef, b: UnitDef): number {
  return text.unit(a.id).localeCompare(text.unit(b.id));
}

const COMPARE: Record<SortBy, (a: UnitDef, b: UnitDef) => number> = {
  [SortBy.Name]: byName,
  [SortBy.Cost]: (a, b) => a.cost - b.cost || byName(a, b),
  [SortBy.Archetype]: (a, b) => archetypeLabel(a).localeCompare(archetypeLabel(b)) || byName(a, b),
};

export class CodexGrid {
  /** Search, group and sort controls. The planner places this above the grid. */
  readonly toolbar: HTMLElement;
  readonly el: HTMLElement;
  private readonly units: UnitDef[];
  private readonly search: HTMLInputElement;
  private readonly groupSelect: HTMLSelectElement;
  private readonly sortSelect: HTMLSelectElement;
  private readonly traitSelect: HTMLSelectElement;
  private readonly costSelect: HTMLSelectElement;
  private query = '';
  /** Empty string means no filter. */
  private traitFilter = '';
  private costFilter = '';
  private group: GroupBy = GroupBy.Cost;
  private sort: SortBy = SortBy.Name;
  private planned: ReadonlySet<string> = new Set();

  constructor(
    private readonly ctx: AppContext,
    private readonly handlers: CodexHandlers,
  ) {
    this.units = ctx.content.units.all().filter((unit) => unit.role === UnitRole.Shop && unit.cost > 0);
    this.search = h('input', { attrs: { type: 'search', placeholder: t('planner.search') } });
    this.groupSelect = h('select', {}, option(GroupBy.Cost, t('planner.groupCost')), option(GroupBy.Trait, t('planner.groupTrait')));
    this.sortSelect = h('select', {}, option(SortBy.Name, t('planner.sortName')), option(SortBy.Cost, t('planner.sortCost')), option(SortBy.Archetype, t('planner.sortArch')));
    const any = option('', t('planner.filterAny'));
    this.traitSelect = h('select', {}, any, ...ctx.content.traits.all().map((trait) => option(trait.id, `${trait.icon} ${text.trait(trait.id)}`)));
    const costs = [...new Set(this.units.map((unit) => unit.cost))].sort((a, b) => a - b);
    this.costSelect = h('select', {}, option('', t('planner.filterAny')), ...costs.map((cost) => option(String(cost), t('planner.costHead', { n: cost }))));
    this.toolbar = h(
      'div',
      { cls: Cls.PlannerToolbar },
      this.search,
      h('label', {}, `${t('planner.filterTrait')} `, this.traitSelect),
      h('label', {}, `${t('planner.filterCost')} `, this.costSelect),
      h('label', {}, `${t('planner.group')} `, this.groupSelect),
      h('label', {}, `${t('planner.sort')} `, this.sortSelect),
    );
    this.el = h('div', { cls: Cls.PlannerGrid });
    this.search.addEventListener('input', () => this.set(() => (this.query = this.search.value.trim().toLowerCase())));
    this.traitSelect.addEventListener('change', () => this.set(() => (this.traitFilter = this.traitSelect.value)));
    this.costSelect.addEventListener('change', () => this.set(() => (this.costFilter = this.costSelect.value)));
    this.groupSelect.addEventListener('change', () => this.set(() => (this.group = pick(Object.values(GroupBy), this.groupSelect.value, GroupBy.Cost))));
    this.sortSelect.addEventListener('change', () => this.set(() => (this.sort = pick(Object.values(SortBy), this.sortSelect.value, SortBy.Name))));
  }

  /** Repaints the grid with the current planned set (ids get a heart badge). */
  render(planned: ReadonlySet<string>): void {
    this.planned = planned;
    const sections = this.sections();
    replace(
      this.el,
      ...(sections.length > 0 ? sections.map((section) => this.section(section)) : [h('div', { cls: Cls.PlannerEmpty, text: t('planner.empty') })]),
    );
  }

  private set(change: () => void): void {
    change();
    this.render(this.planned);
  }

  private visible(): UnitDef[] {
    return this.units
      .filter((unit) => text.unit(unit.id).toLowerCase().includes(this.query))
      .filter((unit) => !this.traitFilter || unit.traits.includes(this.traitFilter))
      .filter((unit) => !this.costFilter || String(unit.cost) === this.costFilter)
      .sort(COMPARE[this.sort]);
  }

  private sections(): Section[] {
    const list = this.visible();
    const { content } = this.ctx;
    const sections: Section[] =
      this.group === GroupBy.Cost
        ? [...new Set(this.units.map((unit) => unit.cost))].sort((a, b) => a - b).map((cost) => ({
            title: t('planner.costHead', { n: cost }),
            colour: `var(--cost-${cost})`,
            units: list.filter((unit) => unit.cost === cost),
          }))
        : content.traits.all().map((trait) => ({
            title: `${trait.icon} ${text.trait(trait.id)}`,
            colour: trait.color,
            units: list.filter((unit) => unit.traits.includes(trait.id)),
          }));
    return sections.filter((section) => section.units.length > 0);
  }

  private section(section: Section): HTMLElement {
    return h(
      'div',
      {},
      h('div', { cls: Cls.PlannerSection, vars: { '--sc': section.colour }, text: `${section.title} · ${section.units.length}` }),
      h('div', { cls: Cls.PlannerTiles }, ...section.units.map((unit) => this.tile(unit))),
    );
  }

  private tile(def: UnitDef): HTMLElement {
    const { content } = this.ctx;
    const planned = this.planned.has(def.id);
    const badge: Child = planned ? h('span', { cls: Cls.PlannerBadge, text: '❤' }) : null;
    const el = h(
      'div',
      { cls: [Cls.PlannerTile, costClass(def.cost), planned && Cls.PlannerTileOn] },
      h('div', { cls: Cls.PlannerTileArt }, img(unitPortrait(def, PORTRAIT_BG), Cls.Portrait, text.unit(def.id))),
      h('div', { cls: Cls.PlannerTileName, text: text.unit(def.id) }),
      h(
        'div',
        { cls: Cls.PlannerTileMeta },
        h('span', { text: def.traits.map((id) => content.traits.get(id).icon).join(' ') }),
        h('span', { text: archetypeLabel(def) }),
      ),
      badge,
    );
    el.addEventListener('click', () => this.handlers.pick(def.id));
    onInspect(el, () => this.handlers.inspect(def.id));
    this.ctx.tooltip.attach(el, () => unitTooltip(content, def, 0));
    return el;
  }
}

function option(value: string, label: string): HTMLOptionElement {
  return h('option', { text: label, attrs: { value } });
}
