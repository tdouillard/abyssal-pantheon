// Unit profile window (approved mockup: mockups/unit-profile): side panel or centred modal with the
// animated sprite, traits, stats with bonuses, ability by star, items and a sell button.
import { BOARD, MERGE } from '../../config/balance';
import { ProfileLayout } from '../../config/settings';
import type { Effect } from '../../core/content/effects';
import { StatKey, type Stats } from '../../core/content/stats';
import { unitAt } from '../../core/roster';
import { unitSheet } from '../../core/run/loadout';
import type { Run } from '../../core/run/run';
import { ownedUnits, Phase, type UnitInstance } from '../../core/run/state';
import { sellValue } from '../../core/shop';
import { traitStatuses } from '../../core/traits';
import { t, text } from '../../i18n';
import { AnimState, Facing, UnitCanvas } from '../../render/unitCanvas';
import { Attr, Cls, costClass } from '../classes';
import { button } from '../components/basic';
import type { DragManager } from '../components/drag';
import type { AppContext } from '../context';
import { describeEffect } from '../describe';
import { h, replace, toggle, type Child } from '../dom';
import { effectTone, STAT_TONE, TONE_ICON } from '../statLines';
import { itemIcon, itemTooltip } from '../tooltips';
import { decodeTarget, PayloadKind, TargetKind, type Payload, type Target } from './types';

const DIRECTIONS = 8;
const STARS = Array.from({ length: MERGE.maxStar }, (_, i) => i + 1);
const PERCENT = 100;
const SHOWN_STATS: readonly StatKey[] = [StatKey.Hp, StatKey.AttackDamage, StatKey.AttackSpeed, StatKey.Range, StatKey.Armor, StatKey.Resist, StatKey.AbilityPower, StatKey.MaxMana];
const ANIMS = [AnimState.Idle, AnimState.Walk, AnimState.Attack] as const;
/** Matches star-scaled values such as 250/375/600 inside an ability description. */
const STAR_VALUES = /(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)/;

function formatStat(stat: StatKey, value: number, stats: Stats): string {
  if (stat === StatKey.AttackSpeed) return value.toFixed(2);
  if (stat === StatKey.CritChance) return `${Math.round(value * PERCENT)}%`;
  if (stat === StatKey.MaxMana) return `${Math.round(stats.startMana)}/${Math.round(value)}`;
  return String(Math.round(value));
}

/** An ability line where the current star's value is highlighted (250/<b>375</b>/600). */
function abilityLine(effect: Effect, star: number): HTMLElement {
  const tone = effectTone(effect);
  const parts: Child[] = [];
  let rest = describeEffect(effect, 0);
  let match = STAR_VALUES.exec(rest);
  while (match) {
    parts.push(rest.slice(0, match.index));
    STARS.forEach((s, i) => {
      if (i > 0) parts.push('/');
      parts.push(h('span', { cls: s === star ? Cls.StarCurrent : Cls.StarOther, text: match?.[i + 1] ?? '' }));
    });
    rest = rest.slice(match.index + match[0].length);
    match = STAR_VALUES.exec(rest);
  }
  parts.push(rest);
  return h('div', { cls: Cls.StatLine, vars: { '--tone': `var(--tone-${tone})` } }, h('span', { cls: Cls.StatIcon, text: TONE_ICON[tone] }), h('span', {}, ...parts));
}

export class UnitProfile {
  readonly el = h('aside', { cls: Cls.Profile, attrs: { role: 'dialog' } });
  readonly scrim = h('div', { cls: Cls.ProfileScrim });
  private uid: number | null = null;
  private star = 1;
  private facing: number = Facing.South;
  private sprite: UnitCanvas | null = null;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly drag: DragManager<Payload, Target>,
    private readonly sell: (uid: number) => void,
  ) {
    this.scrim.addEventListener('click', () => this.close());
  }

  get isOpen(): boolean {
    return this.uid !== null;
  }

  open(uid: number): void {
    const unit = this.unit(uid);
    if (!unit) return;
    this.uid = uid;
    this.star = unit.star;
    this.facing = Facing.South;
    this.sprite = new UnitCanvas(this.ctx.content.units.get(unit.defId), this.facing);
    this.render();
  }

  /** Opens the selected unit, or the unit under keyboard / gamepad focus. */
  openFocused(selection: Payload | null): void {
    if (selection?.kind === PayloadKind.Unit) return this.open(selection.uid);
    const el = document.activeElement instanceof HTMLElement ? document.activeElement.closest<HTMLElement>(`[${Attr.Drop}]`) : null;
    const target = el ? decodeTarget(el) : null;
    const unit = target?.kind === TargetKind.Slot ? unitAt(this.run.state, target.ref) : undefined;
    if (unit) this.open(unit.uid);
  }

  close(): void {
    this.uid = null;
    this.sprite = null;
    this.render();
  }

  tick(dt: number): void {
    this.sprite?.tick(dt);
  }

  private unit(uid: number | null): UnitInstance | undefined {
    return ownedUnits(this.run.state).find((owned) => owned.uid === uid);
  }

  /** Rebuilds the window from the run state (closes it if the unit was sold or merged away). */
  render(): void {
    const unit = this.unit(this.uid);
    const modal = this.ctx.settings.profileLayout === ProfileLayout.Modal;
    const show = unit !== undefined && this.sprite !== null;
    this.el.className = Cls.Profile;
    this.el.classList.add(modal ? Cls.ProfileModal : Cls.ProfilePanel);
    toggle(this.el, Cls.ProfileShow, show);
    toggle(this.scrim, Cls.ProfileShow, show && modal);
    if (!unit || !this.sprite) return replace(this.el);
    const def = this.ctx.content.units.get(unit.defId);
    this.el.classList.add(costClass(def.cost));
    replace(this.el, this.stage(), h('div', { cls: Cls.ProfileBody }, this.header(def.id, def.cost), ...this.sections(unit), this.footer(unit)));
  }

  private stage(): HTMLElement {
    const sprite = this.sprite;
    const rotate = (step: number): void => {
      this.facing = (this.facing + step + DIRECTIONS) % DIRECTIONS;
      sprite?.setFacing(this.facing);
    };
    const close = button('✕', () => this.close(), { small: true, title: t('profile.close') });
    close.classList.add(Cls.ProfileClose);
    return h(
      'div',
      { cls: Cls.ProfileStage },
      close,
      sprite ? h('div', { cls: Cls.ProfileCanvas }, sprite.canvas) : null,
      h(
        'div',
        { cls: Cls.ProfileControls },
        button('◀', () => rotate(-1), { small: true, title: t('profile.rotate') }),
        ...ANIMS.map((anim) => button(t(`profile.anim.${anim}`), () => sprite?.play(anim), { small: true })),
        button('▶', () => rotate(1), { small: true, title: t('profile.rotate') }),
      ),
    );
  }

  private header(id: string, cost: number): HTMLElement {
    const layout = this.ctx.settings.profileLayout === ProfileLayout.Modal ? ProfileLayout.Panel : ProfileLayout.Modal;
    return h(
      'div',
      { cls: Cls.ProfileHead },
      h('span', { cls: Cls.CostBadge, text: String(cost) }),
      h('span', { cls: Cls.ProfileName, text: text.unit(id) }),
      ...STARS.map((s) =>
        button('★'.repeat(s), () => {
          this.star = s;
          this.render();
        }, { small: true, active: s === this.star, title: t('profile.starPreview', { n: s }) }),
      ),
      button(layout === ProfileLayout.Modal ? '⤢' : '⇤', () => {
        this.ctx.updateSettings({ profileLayout: layout });
        this.render();
      }, { small: true, title: t(`profile.layout.${layout}`) }),
    );
  }

  private sections(unit: UnitInstance): HTMLElement[] {
    const { content, state } = this.run;
    const def = content.units.get(unit.defId);
    const sheet = unitSheet(state, content, { ...unit, star: this.star });
    const active = new Map(traitStatuses(state, content).map((status) => [status.trait.id, status]));
    // Bench units still show their traits, at the board's current count.
    const statuses = def.traits.map((id) => active.get(id) ?? { trait: content.traits.get(id), count: 0, tier: null, nextCount: content.traits.get(id).tiers[0]?.count ?? null });
    const section = (title: string, ...children: Child[]): HTMLElement => h('div', { cls: Cls.ProfileSection }, h('h4', { text: title }), ...children);
    const traits = statuses.map((status) =>
      h(
        'div',
        { cls: [Cls.ProfileTrait, status.tier && Cls.ProfileTraitOn], vars: { '--trait': status.trait.color } },
        h('span', { text: `${status.trait.icon} ${text.trait(status.trait.id)}` }),
        h('span', { cls: Cls.ProfilePips }, ...status.trait.tiers.map((tier) => h('i', { cls: [Cls.ProfilePip, status.count >= tier.count && Cls.ProfilePipOn] })), ` ${status.count}/${status.nextCount ?? status.count}`),
        h('small', { text: text.traitDesc(status.trait.id) }),
      ),
    );
    const stats = SHOWN_STATS.map((stat) => {
      const bonus = Math.round((sheet.final[stat] - sheet.base[stat]) * (stat === StatKey.CritChance ? PERCENT : 1));
      return h(
        'div',
        { cls: Cls.ProfileStat, vars: { '--tone': `var(--tone-${STAT_TONE[stat]})` } },
        h('span', { cls: Cls.ProfileStatLabel, text: `${TONE_ICON[STAT_TONE[stat]]} ${t(`stat.${stat}`)}` }),
        formatStat(stat, sheet.final[stat], sheet.final),
        bonus > 0 && stat !== StatKey.AttackSpeed ? h('span', { cls: Cls.ProfileBonus, text: ` +${bonus}` }) : null,
      );
    });
    const ability = def.ability;
    const items = Array.from({ length: BOARD.maxItemsPerUnit }, (_, slot) => this.itemCell(unit, slot));
    return [
      section(t('profile.traits'), ...traits),
      section(t('profile.stats'), h('div', { cls: Cls.ProfileStats }, ...stats)),
      section(
        t('profile.ability'),
        ability
          ? h('div', { cls: Cls.TipAbility }, h('b', { text: text.ability(def.id) }), h('span', { cls: Cls.TipMuted, text: ` · ${t(`target.${ability.target}`)} · ${t('tip.mana', { cur: def.stats.startMana, max: def.stats.maxMana })}` }), ...ability.effects.map((effect) => abilityLine(effect, this.star)))
          : h('div', { cls: Cls.TipMuted, text: t('tip.noAbility') }),
      ),
      section(t('profile.items'), h('div', { cls: Cls.ProfileItems }, ...items)),
    ];
  }

  /** One held-item slot: a drag source with a remove button under it, or an empty well. */
  private itemCell(unit: UnitInstance, slot: number): HTMLElement {
    const { content } = this.run;
    const id = unit.items[slot];
    const well = h('div', { cls: Cls.ProfileItem }, id ? itemIcon(content.items.get(id)) : null);
    if (!id) {
      well.title = t('profile.emptySlot');
      return h('div', { cls: Cls.ProfileItemWrap }, well);
    }
    this.ctx.tooltip.attach(well, () => itemTooltip(content.items.get(id)));
    this.drag.source(well, { kind: PayloadKind.UnitItem, uid: unit.uid, slot }, () => itemIcon(content.items.get(id)));
    const remove = button('✕', () => this.removeItem(unit.uid, slot), { small: true, title: t('profile.removeItem') });
    remove.setAttribute('aria-label', t('profile.removeItem'));
    return h('div', { cls: Cls.ProfileItemWrap }, well, remove);
  }

  private removeItem(uid: number, slot: number): void {
    this.run.unequip(uid, slot);
    this.render();
  }

  private footer(unit: UnitInstance): HTMLElement {
    const value = sellValue(this.run.content, unit.defId, unit.star);
    const sell = button(t('hud.sellFor', { n: value }), () => {
      this.sell(unit.uid);
      this.close();
    }, { small: true });
    sell.disabled = this.run.state.phase !== Phase.Plan;
    return h('div', { cls: Cls.ProfileFoot }, h('span', { cls: Cls.TipMuted, text: t('profile.hint') }), sell);
  }
}

