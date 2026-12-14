// HUD around the board: traits top-left, stage and Hull top-centre, combat controls (items live in itemRail.ts).
import type { Content } from '../../core/content';
import { RunFlag } from '../../core/content/story';
import { WaveKind } from '../../core/content/wave';
import type { BossForecast } from '../../core/combat/bossForecast';
import { traitStatuses } from '../../core/traits';
import { LAYOUT } from '../../render/layout';
import { roundInfo, waveFor, worldFor } from '../../core/run/route';
import type { Run } from '../../core/run/run';
import { Phase } from '../../core/run/state';
import { t, text } from '../../i18n';
import { Cls } from '../classes';
import { button, progressBar } from '../components/basic';
import type { AppContext } from '../context';
import { traitTooltip } from '../tooltips';
import { h, replace, toggle } from '../dom';
import { BossBand } from './bossBand';
import type { GameCommands } from './types';
import { BOSS_INTRO_CLASSES } from '../bossIntroClasses';

const BANNER_MS = 1800;
const VH = 100;
/** CSS custom property that carries the boss band height (set from the layout config, read by game.css). */
const CssVar = { BossBand: '--band-h' } as const;

export class Hud {
  readonly elements: HTMLElement[];
  private readonly traits = h('div', { cls: Cls.HudTraits });
  private readonly stage = h('div', { cls: Cls.StageLabel });
  private readonly hull = progressBar(Cls.HullBar);
  private readonly wave = h('div', { cls: Cls.WaveLabel });
  private readonly timer = h('div', { cls: Cls.Timer });
  private readonly band = new BossBand();
  private speed = 1;
  private readonly augments = h('div', { cls: Cls.Augments });
  private readonly speedBtn: HTMLButtonElement;
  private readonly tideBtn: HTMLButtonElement;
  private readonly banner = h('div', { cls: Cls.Banner });
  private readonly phaseBanner = h('div', { cls: [BOSS_INTRO_CLASSES.PhaseBanner] });
  private readonly hints = h('div', { cls: Cls.KeyHints });
  private bannerTimer = 0;
  /** Cabin and deck views: replaces the stage and wave labels so the next world stays hidden. */
  private deckLabel: { title: string; sub: string } | null = null;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    commands: GameCommands,
  ) {
    this.speedBtn = button('', () => commands.cycleSpeed(), { small: true });
    this.tideBtn = button(`🌊 ${t('hud.tidePower')}`, () => commands.tidePower(), { small: true, title: t('hud.tidePowerHint') });
    const center = h('div', { cls: Cls.HudCenter }, this.stage, this.hull.el, this.wave, this.timer, this.augments);
    const combat = h('div', { cls: Cls.CombatBar }, this.speedBtn, this.tideBtn, button(t('hud.menu'), () => commands.menu(), { small: true }));
    // The band comes first so CSS sibling rules can move the traits and combat bar below it on boss rounds.
    this.elements = [this.band.el, this.traits, center, combat, this.banner, this.phaseBanner, this.hints];
    document.documentElement.style.setProperty(CssVar.BossBand, `${LAYOUT.bossBand * VH}vh`);
  }

  private get content(): Content {
    return this.ctx.content;
  }

  render(): void {
    const state = this.run.state;
    const info = roundInfo(this.content, state.roundIndex);
    const world = worldFor(state, this.content);
    const label = this.deckLabel;
    this.stage.textContent = label?.title ?? `${t('hud.round', { label: info?.label ?? '' })} · ${text.worldName(world.id)}`;
    this.hull.set(state.hull, state.maxHull, `${t('hud.hull')} ${Math.max(0, Math.round(state.hull))}/${state.maxHull}`);
    this.wave.textContent = label?.sub ?? this.waveText();
    this.wave.title = label ? '' : text.worldRule(world.id);
    const bossId = waveFor(state, this.content).bossId;
    const boss = bossId ? this.content.bosses.get(bossId) : null;
    this.band.setBoss(label ? null : boss, `${t('hud.round', { label: info?.label ?? '' })} · ${text.worldName(world.id)}`);
    this.renderTraits();
    replace(
      this.augments,
      ...state.augments.map((id) => {
        const chip = h('span', { text: this.content.augments.get(id).icon, attrs: { tabindex: 0 } });
        this.ctx.tooltip.attach(chip, () => h('div', {}, h('div', { cls: Cls.TipTitle, text: text.augment(id) }), text.augmentDesc(id)));
        return chip;
      }),
    );
    this.tideBtn.disabled = state.tidePowerUses <= 0 || state.phase !== Phase.Combat;
    this.hints.textContent = t(state.phase === Phase.Combat ? 'hud.keysFight' : 'hud.keys');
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

  /** Deck and cabin views pass a title and subtitle; null restores the stage and wave labels. */
  setDeckLabel(title: string | null, sub: string | null): void {
    this.deckLabel = title === null || sub === null ? null : { title, sub };
    this.render();
  }

  setTimer(seconds: number | null): void {
    this.timer.textContent = seconds === null ? '' : t('hud.timer', { n: Math.ceil(seconds) });
  }

  setSpeed(speed: number): void {
    this.speed = speed;
    this.speedBtn.textContent = `⏩ ${t('hud.speed', { n: speed })}`;
  }

  /** Boss phase pips: filled for every phase reached. */
  setBossPhase(phaseIndex: number): void {
    this.band.setPhase(phaseIndex);
  }

  /** Back to the plan phase: no phase reached, full HP, no cast. */
  resetBoss(): void {
    this.band.setPhase(-1);
    this.band.setForecast(null, this.speed);
  }

  /** Live boss readout (core HP and the next ability's cast bar); null outside combat. */
  setBossForecast(forecast: BossForecast | null): void {
    this.band.setForecast(forecast, this.speed);
  }

  /** A boss phase name slides across the top of the field; a new phase restarts the slide. */
  showPhaseBanner(title: string): void {
    this.phaseBanner.textContent = title;
    this.phaseBanner.classList.remove(BOSS_INTRO_CLASSES.PhaseBannerOn);
    void this.phaseBanner.offsetWidth;
    this.phaseBanner.classList.add(BOSS_INTRO_CLASSES.PhaseBannerOn);
  }

  showBanner(title: string, sub: string, boss = false, ms = BANNER_MS): void {
    replace(this.banner, title, sub ? h('small', { text: sub }) : null);
    toggle(this.banner, Cls.BannerBoss, boss);
    this.banner.classList.add(Cls.BannerShow);
    window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => this.banner.classList.remove(Cls.BannerShow), ms);
  }
}
