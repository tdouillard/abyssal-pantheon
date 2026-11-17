// HUD around the board: traits top-left, stage and Hull top-centre, items on the right edge, combat controls.
import type { Content } from '../../core/content';
import { RunFlag } from '../../core/content/story';
import { WaveKind, type BossDef } from '../../core/content/wave';
import { traitStatuses } from '../../core/traits';
import { roundInfo, waveFor, worldFor } from '../../core/run/route';
import type { Run } from '../../core/run/run';
import { Phase } from '../../core/run/state';
import { t, text } from '../../i18n';
import { Attr, Cls } from '../classes';
import { button, progressBar } from '../components/basic';
import type { DragManager } from '../components/drag';
import type { AppContext } from '../context';
import { itemTooltip, traitTooltip } from '../describe';
import { h, replace, toggle } from '../dom';
import { PayloadKind, type GameCommands, type Payload, type Target } from './types';

const BANNER_MS = 1800;

export class Hud {
  readonly elements: HTMLElement[];
  private readonly traits = h('div', { cls: Cls.HudTraits });
  private readonly stage = h('div', { cls: Cls.StageLabel });
  private readonly hull = progressBar(Cls.HullBar);
  private readonly wave = h('div', { cls: Cls.WaveLabel });
  private readonly timer = h('div', { cls: Cls.Timer });
  private readonly phases = h('div', { cls: Cls.PhaseTrack });
  private readonly augments = h('div', { cls: Cls.Augments });
  private readonly items = h('div', { cls: Cls.ItemsRail });
  private readonly speedBtn: HTMLButtonElement;
  private readonly tideBtn: HTMLButtonElement;
  private readonly banner = h('div', { cls: Cls.Banner });
  private bannerTimer = 0;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly drag: DragManager<Payload, Target>,
    commands: GameCommands,
  ) {
    this.speedBtn = button('', () => commands.cycleSpeed(), { small: true });
    this.tideBtn = button(`🌊 ${t('hud.tidePower')}`, () => commands.tidePower(), { small: true, title: t('hud.tidePowerHint') });
    const center = h('div', { cls: Cls.HudCenter }, this.stage, this.hull.el, this.wave, this.timer, this.phases, this.augments);
    const combat = h('div', { cls: Cls.CombatBar }, this.speedBtn, this.tideBtn, button(t('hud.menu'), () => commands.menu(), { small: true }));
    const hints = h('div', { cls: Cls.KeyHints, text: t('hud.keys') });
    this.elements = [this.traits, center, this.items, combat, this.banner, hints];
  }

  private get content(): Content {
    return this.ctx.content;
  }

  render(): void {
    const state = this.run.state;
    const info = roundInfo(this.content, state.roundIndex);
    const world = worldFor(state, this.content);
    this.stage.textContent = `${t('hud.round', { label: info?.label ?? '' })} · ${text.worldName(world.id)}`;
    this.hull.set(state.hull, state.maxHull, `${t('hud.hull')} ${Math.max(0, Math.round(state.hull))}/${state.maxHull}`);
    this.wave.textContent = this.waveText();
    this.wave.title = text.worldRule(world.id);
    this.renderTraits();
    this.renderItems();
    replace(
      this.augments,
      ...state.augments.map((id) => {
        const chip = h('span', { text: this.content.augments.get(id).icon, attrs: { tabindex: 0 } });
        this.ctx.tooltip.attach(chip, () => h('div', {}, h('div', { cls: Cls.TipTitle, text: text.augment(id) }), text.augmentDesc(id)));
        return chip;
      }),
    );
    this.tideBtn.disabled = state.tidePowerUses <= 0 || state.phase !== Phase.Combat;
  }

  private waveText(): string {
    const state = this.run.state;
    const wave = waveFor(state, this.content);
    if (wave.kind === WaveKind.Boss && wave.bossId) return `${t('hud.wave.boss')}: ${text.boss(wave.bossId)}`;
    const kind = t(wave.kind === WaveKind.Elite ? 'hud.wave.elite' : 'hud.wave.wave');
    if (!state.flags[RunFlag.RevealNextWave]) return `${kind} · ${t('hud.wave.hidden')}`;
    const names = [...new Set(wave.units.map((unit) => text.unit(unit.unitId)))];
    return `${kind}: ${names.join(', ')}`;
  }

  private renderTraits(): void {
    replace(
      this.traits,
      ...traitStatuses(this.run.state, this.content).map((status) => {
        const chip = h(
          'div',
          { cls: [Cls.TraitChip, status.tier && Cls.TraitActive], vars: { '--trait': status.trait.color }, attrs: { tabindex: 0 } },
          h('span', { text: status.trait.icon }),
          h('span', { text: text.trait(status.trait.id) }),
          h('span', { cls: Cls.TraitCount, text: status.nextCount ? `${status.count}/${status.nextCount}` : String(status.count) }),
        );
        this.ctx.tooltip.attach(chip, () => traitTooltip(status.trait, status.count));
        return chip;
      }),
    );
  }

  private renderItems(): void {
    replace(
      this.items,
      ...this.run.state.inventory.map((id, index) => {
        const item = this.content.items.get(id);
        const slot = h('div', { cls: Cls.ItemSlot, text: item.icon, attrs: { [Attr.Focus]: '', tabindex: 0 } });
        this.drag.source(slot, { kind: PayloadKind.Item, index }, () => h('div', { cls: Cls.ItemSlot, text: item.icon }));
        this.ctx.tooltip.attach(slot, () => itemTooltip(item));
        return slot;
      }),
    );
  }

  setTimer(seconds: number | null): void {
    this.timer.textContent = seconds === null ? '' : t('hud.timer', { n: Math.ceil(seconds) });
  }

  setSpeed(speed: number): void {
    this.speedBtn.textContent = `⏩ ${t('hud.speed', { n: speed })}`;
  }

  /** Boss phase pips: filled for every phase reached. */
  setBossPhase(boss: BossDef | null, phaseIndex: number): void {
    replace(this.phases, ...(boss?.phases ?? []).map((_, index) => h('span', { cls: [Cls.PhasePip, index <= phaseIndex && Cls.PhasePipDone], title: text.bossPhase(boss?.id ?? '', index) })));
  }

  showBanner(title: string, sub: string, boss = false, ms = BANNER_MS): void {
    replace(this.banner, title, sub ? h('small', { text: sub }) : null);
    toggle(this.banner, Cls.BannerBoss, boss);
    this.banner.classList.add(Cls.BannerShow);
    window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => this.banner.classList.remove(Cls.BannerShow), ms);
  }
}
