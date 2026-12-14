// Voyage views: the captain's cabin between fights, the deck with the board, and the fight site after landfall.
import { RuleKind } from '../../core/content/world';
import { WaveKind } from '../../core/content/wave';
import { waveFor, worldFor } from '../../core/run/route';
import type { RoundReport } from '../../core/run/rounds';
import type { Run } from '../../core/run/run';
import { Phase } from '../../core/run/state';
import { PACING, Quality } from '../../config/settings';
import { MusicCueKind } from '../../data/music';
import type { Sfx } from '../../audio/sounds';
import { t, text } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import type { AppContext } from '../context';
import { h, toggle } from '../dom';
import { buildCrewContext } from '../../core/run/crewTalk';
import { pendingVisitor } from '../../core/run/visitors';
import { prefersReducedMotion } from '../../utils/motion';
import { shouldAnimateText } from '../../utils/typewriter';
import { Cabin, type CabinView } from './cabin';
import { openCaptainLog, type HeadingPick } from './captainLog';
import { BossIntro } from './bossIntro';
import { claimEntrance, entranceKey } from './bossIntroTiming';
import type { Hud } from './hud';

const MS_PER_SECOND = 1000;
/** The day shown on deck is the round number, counted from 1. */
const FIRST_DAY = 1;
const CSS_VAR = { landfallMs: '--landfall-ms' } as const;
/** Boss entrances already played in this session, keyed by run seed, round and boss. */
const seenEntrances = new Set<string>();

export const GameView = { Cabin: 'cabin', Deck: 'deck', Field: 'field' } as const;
export type GameView = (typeof GameView)[keyof typeof GameView];

/** What the voyage needs from the game screen. */
export interface VoyageHost {
  readonly ctx: AppContext;
  readonly run: Run;
  readonly hud: Hud;
  /** The game screen's root; the voyage sets view classes on it. */
  readonly root: HTMLElement;
  /** Redraws the field (world, enemies, HUD) after the view changes. */
  readonly sync: () => void;
  /** Opens the codex overlay, the same action as the top-bar Codex button. */
  readonly openCodex: () => void;
}

/** Owns the view state: cabin (the hub), deck (the board on the ship) or the field (the real fight site). */
export class VoyageView {
  /** DOM the voyage owns. The game screen mounts it first, under the HUD. */
  readonly elements: HTMLElement[];
  private readonly cabin: Cabin;
  private readonly intro: BossIntro;
  private readonly veil = h('div', { cls: Cls.Landfall, vars: { [CSS_VAR.landfallMs]: `${PACING.landfallSeconds * MS_PER_SECOND}ms` } });
  private view: GameView = GameView.Field;
  /** The round just fought: restored from the save, so the log dates itself after a reload. */
  private report: RoundReport | null;
  private pick: HeadingPick | null = null;
  private landIn = 0;
  private onLanded: (() => void) | null = null;

  constructor(private readonly host: VoyageHost) {
    const { ctx } = host;
    this.report = host.run.state.lastReport;
    this.intro = new BossIntro(ctx.scene, host.root);
    const handlers = {
      onWindow: () => this.showDeck(),
      onLog: () => this.openLog(),
      onChart: () => this.openLog(),
      onCodex: () => this.host.openCodex(),
      onMusicBox: () => text.music(ctx.audio.nextHubTrack()),
    };
    const cabinDeps = {
      content: ctx.content,
      animate: () => shouldAnimateText(ctx.settings.skipTextAnimation, prefersReducedMotion()),
      calm: prefersReducedMotion(),
      sfx: (id: Sfx) => ctx.audio.play(id),
    };
    this.cabin = new Cabin(handlers, cabinDeps);
    const back = button(t('cabin.back'), () => this.showCabin(), { small: true });
    back.classList.add(Cls.DeckBack);
    this.elements = [this.cabin.el, back, this.veil, this.intro.el];
    this.apply();
  }

  /** True from landfall until the fight starts. Extra fight presses are ignored meanwhile. */
  get landing(): boolean {
    return this.onLanded !== null;
  }

  /** True on deck and in the cabin, where enemies and the next world stay hidden. */
  get onDeck(): boolean {
    return this.view !== GameView.Field;
  }

  /** A round is planned: the crew is in the cabin and the log gets a new entry. */
  arrive(): void {
    this.cabin.setNewEntry(true);
    this.setView(GameView.Cabin);
  }

  /** Remembers the result of the last fight for the log and the cabin status line. */
  recordReport(report: RoundReport): void {
    this.report = report;
  }

  showCabin(): void {
    if (this.canVisit()) this.setView(GameView.Cabin);
  }

  showDeck(): void {
    if (this.canVisit()) this.setView(GameView.Deck);
  }

  openLog(): void {
    this.cabin.setNewEntry(false);
    openCaptainLog(this.host.ctx, this.host.run, this.report, (pick) => this.logClosed(pick));
  }

  /** Makes landfall: the deck fades into the fight site, then `onLanded` starts the fight. */
  land(onLanded: () => void): void {
    if (this.view === GameView.Field) {
      onLanded();
      return;
    }
    if (this.host.run.state.heading) this.host.run.chooseHeading(0);
    this.onLanded = onLanded;
    this.setView(GameView.Field);
    this.host.sync();
    this.beginLanding();
  }

  /** Counts down the landfall fade (or the boss entrance); starts the fight when it ends. Call every frame. */
  tick(dt: number): void {
    if (this.onLanded === null) return;
    if (this.intro.running) {
      this.intro.tick(dt);
      return;
    }
    this.landIn -= dt;
    if (this.landIn > 0) return;
    const done = this.onLanded;
    this.onLanded = null;
    toggle(this.veil, Cls.LandfallOn, false);
    done();
  }

  dispose(): void {
    this.intro.cancel();
    this.host.ctx.battle.setDeck(false);
  }

  private canVisit(): boolean {
    return !this.landing && this.host.run.state.phase === Phase.Plan;
  }

  private setView(view: GameView): void {
    this.view = view;
    this.apply();
  }

  /** Brings the cabin, HUD labels, render mode and root classes in line with the view. */
  private apply(): void {
    const { ctx, hud, root } = this.host;
    toggle(root, Cls.GameCabin, this.view === GameView.Cabin);
    toggle(root, Cls.GameDeck, this.view === GameView.Deck);
    if (this.view === GameView.Cabin) this.cabin.show(this.cabinView());
    else this.cabin.hide();
    ctx.battle.setDeck(this.onDeck);
    this.cueMusic();
    const day = this.host.run.state.roundIndex + FIRST_DAY;
    hud.setDeckLabel(this.onDeck ? t('deck.title', { day }) : null, this.onDeck ? t('deck.next', { heading: this.nextHeading() }) : null);
    this.refreshCabin();
  }

  /** The run snapshot the cabin's crew and shelf read when it opens. */
  private cabinView(): CabinView {
    const { run, ctx } = this.host;
    return { crew: buildCrewContext(run.state, ctx.content, this.report), augments: run.state.augments, visitor: pendingVisitor(run.state, ctx.content) };
  }

  /** Cabin: hub music and the hull-muffled cabin bed. Deck: the voyage theme of the last world heard. */
  private cueMusic(): void {
    const audio = this.host.ctx.audio;
    audio.setCabin(this.view === GameView.Cabin);
    if (this.view === GameView.Cabin) audio.setMusic({ kind: MusicCueKind.Hub });
    else if (this.view === GameView.Deck) audio.setMusic({ kind: MusicCueKind.Voyage, worldId: audio.zoneId });
  }

  private refreshCabin(): void {
    const open = this.host.run.state.heading !== null;
    this.cabin.setPin(this.pinText(open), open);
    this.cabin.setStatus(this.statusText());
  }

  private pinText(open: boolean): string {
    if (open) return t('cabin.pinNone');
    return this.pick ? t('cabin.pinHeading', { heading: this.pick.label }) : t('cabin.pinHolding');
  }

  /** The course chosen in the log while its offer is open, or unknown waters. */
  private nextHeading(): string {
    return this.host.run.state.heading === null && this.pick ? this.pick.label : t('deck.unset');
  }

  private statusText(): string {
    const { hull, maxHull, gold } = this.host.run.state;
    const shownHull = Math.max(0, Math.round(hull));
    if (!this.report) return t('cabin.statusStart', { hull: shownHull, max: maxHull, gold });
    const outcome = t(this.report.won ? 'cabin.won' : 'cabin.lost');
    return t('cabin.status', { label: this.report.label, outcome, hull: shownHull, max: maxHull, gold });
  }

  /** A boss round seen for the first time plays its entrance; every other landing fades in from the veil. */
  private beginLanding(): void {
    const { run } = this.host;
    const wave = waveFor(run.state, run.content);
    const boss = wave.kind === WaveKind.Boss && wave.bossId ? run.content.bosses.get(wave.bossId) : null;
    if (boss && claimEntrance(seenEntrances, entranceKey(run.state.seed, run.state.roundIndex, boss.id))) {
      this.cueBoss(boss.id);
      this.intro.start(boss, this.cinematic());
      return;
    }
    this.landIn = PACING.landfallSeconds;
    this.showLandfall();
  }

  private showLandfall(): void {
    const { run, hud } = this.host;
    const world = worldFor(run.state, run.content);
    const wave = waveFor(run.state, run.content);
    // A world without a board rule shows its mood instead of a "None." rule line.
    const sub = world.rule.kind === RuleKind.None ? text.worldMood(world.id) : text.worldRule(world.id);
    hud.showBanner(t('landfall.title', { world: text.worldName(world.id) }), sub, false, PACING.landfallSeconds * MS_PER_SECOND);
    if (wave.kind === WaveKind.Boss && wave.bossId) this.cueBoss(wave.bossId);
    else this.host.ctx.audio.setMusic({ kind: MusicCueKind.Battle, worldId: world.id });
    toggle(this.veil, Cls.LandfallOn, true);
  }

  private cueBoss(bossId: string): void {
    const { audio } = this.host.ctx;
    audio.bossEntrance(bossId);
    audio.setMusic({ kind: MusicCueKind.Boss, bossId });
  }

  /** The push-in runs unless motion is reduced or the quality is Low; those get the name card alone. */
  private cinematic(): boolean {
    return !prefersReducedMotion() && this.host.ctx.settings.quality !== Quality.Low;
  }

  private logClosed(pick: HeadingPick | null): void {
    if (pick) this.pick = pick;
    const { ctx, run, sync } = this.host;
    ctx.saves.saveRun(run.state);
    sync();
    this.refreshCabin();
  }
}
