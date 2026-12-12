// The Pixi scene: the world is drawn into a native-resolution render texture (about 640x360), then upscaled
// with nearest-neighbour filtering. Layers: far backdrop, lamps, boss art, board, units, FX, particles, near frame.
import { Application, Container, Graphics, Rectangle, RenderTexture, Sprite } from 'pixi.js';
import { AssetFolder, AssetVariant, assetKey } from '../assets/manifest';
import { BOSS_ART_HEIGHT, BOSS_COLORS, PARALLAX } from '../config/art';
import { BLOOM, PostFxEffect, resolveEffects } from '../config/postfx';
import { QUALITY_PRESETS, type QualityPreset, type Settings } from '../config/settings';
import type { BossDef } from '../core/content/wave';
import type { WorldDef } from '../core/content/world';
import { toNumber } from './color';
import { computeLayout, scaleLayout, type BoardLayout } from './layout';
import { paintBossArt } from './paint/bossArt';
import { LifeLayer } from './life/layer';
import { Particles } from './particles';
import { DESIGN, paintBackdrop, type Backdrop } from './pixel/backdrop/paintBackdrop';
import { quantize } from './pixel/backdrop/quantize';
import { DeckMode } from './deckMode';
import { PostFx } from './postfx';
import { TextureStore } from './textures';

/** Whole-number upscaling once the window is at least twice the design size. */
const INTEGER_SCALE_FROM = 2;
const SHAKE_PIXELS = 3;
const SHAKE_DECAY = 6;
const LAMP_FLICKER = 0.004;
const GLINT_TWINKLE = 0.003;
const GLINT_THRESHOLD = 0.8;
/** Lamps bloom softly; at full strength the blurred marks read as fuzzy squares. */
const LAMP_BLOOM = 0.45;
const RESIZE_DEBOUNCE_MS = 150;

export class Scene {
  readonly textures = new TextureStore();
  /** Everything in the game world, rendered at native resolution. */
  readonly root = new Container();
  readonly board = new Container();
  readonly units = new Container();
  readonly fx = new Container();
  layout: BoardLayout;
  /** The board layout in CSS pixels, for the DOM overlay. */
  screenLayout: BoardLayout;
  preset: QualityPreset;
  zone: WorldDef | null = null;
  private native: { width: number; height: number; cssScale: number } = { width: DESIGN.width, height: DESIGN.height, cssScale: 1 };
  private target = RenderTexture.create({ width: DESIGN.width, height: DESIGN.height, scaleMode: 'nearest' });
  private readonly display = new Sprite();
  private readonly far = new Sprite();
  private readonly near = new Sprite();
  private readonly lamps = new Graphics();
  private readonly bossArt = new Sprite();
  private readonly deckMode: DeckMode;
  readonly postfx = new PostFx(DESIGN.width, DESIGN.height);
  private readonly particles = new Particles();
  private readonly life = new LifeLayer();
  private backdrop: Backdrop | null = null;
  private readonly backdrops = new Map<string, Backdrop>();
  private resizeTimer = 0;
  private tickers: Array<(dt: number) => void> = [];
  private boss: BossDef | null = null;
  private pointer = { x: 0, y: 0 };
  private bossPulse = 0;
  private shake = 0;
  private time = 0;

  private constructor(
    readonly app: Application,
    private settings: Settings,
  ) {
    this.preset = QUALITY_PRESETS[settings.quality];
    this.units.sortableChildren = true;
    this.lamps.blendMode = 'add';
    this.deckMode = new DeckMode([this.far, this.near, this.lamps, this.bossArt, this.particles.container, this.postfx.fog.graphics, this.life.container]);
    this.root.addChild(this.deckMode.sprite, this.far, this.postfx.fog.graphics, this.life.container, this.lamps, this.bossArt, this.board, this.units, this.fx, this.particles.container, this.near);
    app.stage.addChild(this.display);
    this.layout = computeLayout(DESIGN.width, DESIGN.height);
    this.screenLayout = this.layout;
    this.resize();
    app.ticker.add((ticker) => this.update(ticker.deltaMS / 1000));
    window.addEventListener('pointermove', (event) => (this.pointer = { x: event.clientX, y: event.clientY }));
    window.addEventListener('resize', () => {
      window.clearTimeout(this.resizeTimer);
      this.resizeTimer = window.setTimeout(() => this.resize(), RESIZE_DEBOUNCE_MS);
    });
    this.applySettings(settings);
  }

  static async create(host: HTMLElement, settings: Settings): Promise<Scene> {
    const app = new Application();
    const preset = QUALITY_PRESETS[settings.quality];
    await app.init({
      resizeTo: window,
      preference: 'webgl',
      antialias: false,
      backgroundAlpha: 1,
      background: 0x05070d,
      resolution: Math.min(window.devicePixelRatio || 1, preset.maxResolution),
      autoDensity: true,
      roundPixels: true,
    });
    host.appendChild(app.canvas);
    const scene = new Scene(app, settings);
    await scene.textures.preload();
    return scene;
  }

  /** Registers a per-frame callback (seconds since last frame). Returns an unsubscribe function. */
  onTick(fn: (dt: number) => void): () => void {
    this.tickers.push(fn);
    return () => {
      const index = this.tickers.indexOf(fn);
      if (index >= 0) this.tickers.splice(index, 1);
    };
  }

  applySettings(settings: Settings): void {
    const changedQuality = settings.quality !== this.settings.quality;
    this.settings = settings;
    this.preset = QUALITY_PRESETS[settings.quality];
    this.postfx.setEffects(resolveEffects(settings));
    this.root.filters = this.postfx.filters();
    if (changedQuality) this.textures.evict(AssetFolder.Backgrounds);
    this.refresh();
  }

  /** Whether a post effect runs at the current quality and toggles. */
  hasEffect(effect: PostFxEffect): boolean {
    return this.postfx.has(effect);
  }

  setWorld(world: WorldDef): void {
    if (this.zone?.id === world.id) return;
    this.zone = world;
    this.postfx.setWorld(world);
    this.refresh();
  }

  setBoss(boss: BossDef | null): void {
    if (this.boss?.id === boss?.id) return;
    this.boss = boss;
    this.applyLayout();
    this.paintBoss();
    this.refreshDeck();
  }

  /** Deck mode: the crew's ship deck replaces the cave ground (backdrop, lamps, fog, particles, boss art). Idempotent. */
  setDeck(on: boolean): void {
    this.deckMode.set(on);
    this.refreshDeck();
  }

  /** Whether deck mode is on. */
  get deck(): boolean {
    return this.deckMode.active;
  }

  /** Recomputes the board geometry (boss rounds leave room for the nameplate band). */
  private applyLayout(): void {
    this.layout = computeLayout(this.native.width, this.native.height, this.boss !== null);
    this.screenLayout = scaleLayout(this.layout, this.native.cssScale);
  }

  /** Brightens the boss backlight briefly (phase changes, telegraphs). */
  pulseBoss(): void {
    this.bossPulse = 1;
  }

  /** Current settings, for render-only juice that must follow the toggles. */
  get currentSettings(): Readonly<Settings> {
    return this.settings;
  }

  /** Screen shake on heavy impacts. */
  kick(amount: number): void {
    if (this.settings.impactFlashes) this.shake = Math.max(this.shake, amount);
  }

  /** Native (pixel-art) width. */
  get width(): number {
    return this.native.width;
  }

  get height(): number {
    return this.native.height;
  }

  private refresh(): void {
    this.refreshDeck();
    const world = this.zone;
    if (!world) return;
    const { width, height } = this.native;
    const margin = PARALLAX.near;
    const id = `${world.id}@${width}x${height}`;
    let backdrop = this.backdrops.get(id);
    if (!backdrop) {
      backdrop = paintBackdrop(world, width + margin * 2, height + margin * 2);
      this.backdrops.set(id, backdrop);
    }
    const painted = backdrop;
    this.backdrop = painted;
    this.far.texture = this.textures.get(assetKey(AssetFolder.Backgrounds, id, AssetVariant.Far), () => painted.far);
    this.near.texture = this.textures.get(assetKey(AssetFolder.Backgrounds, id, AssetVariant.Near), () => painted.near);
    const count = this.settings.particles ? this.preset.particles : 0;
    this.particles.configure(count, width, height, toNumber(world.palette.accentB));
    this.life.configure(world, width, height, this.settings.quality, this.settings.particles);
    this.paintBoss();
  }

  private paintBoss(): void {
    const boss = this.boss;
    this.bossArt.visible = boss !== null;
    if (!boss) return;
    const { width, height } = this.native;
    this.bossArt.texture = this.textures.get(assetKey(AssetFolder.Bosses, `${boss.id}@${width}x${height}`), () => {
      const canvas = paintBossArt(boss, width, Math.round(height * BOSS_ART_HEIGHT));
      const ctx = canvas.getContext('2d');
      if (ctx) quantize(ctx, BOSS_COLORS);
      return canvas;
    });
  }

  private resize(): void {
    const renderer = this.app.renderer;
    const res = renderer.resolution;
    const devW = this.app.screen.width * res;
    const devH = this.app.screen.height * res;
    const fit = Math.min(devW / DESIGN.width, devH / DESIGN.height);
    const deviceScale = fit >= INTEGER_SCALE_FROM ? Math.floor(fit) : Math.max(1, fit);
    const width = Math.ceil(devW / deviceScale);
    const height = Math.ceil(devH / deviceScale);
    if (width !== this.native.width || height !== this.native.height) {
      this.textures.evict(AssetFolder.Backgrounds);
      this.textures.evict(AssetFolder.Bosses);
      this.backdrops.clear();
      const old = this.target;
      this.target = RenderTexture.create({ width, height, scaleMode: 'nearest' });
      this.display.texture = this.target;
      old.destroy(true);
      this.postfx.resize(width, height);
      this.root.filters = this.postfx.filters();
    }
    this.root.filterArea = new Rectangle(0, 0, width, height);
    this.native = { width, height, cssScale: deviceScale / res };
    this.display.texture = this.target;
    this.display.scale.set(this.native.cssScale);
    this.applyLayout();
    this.refresh();
  }

  /** Repaints the deck (when on) for the current native size and layout. */
  private refreshDeck(): void {
    this.deckMode.refresh(this.textures, this.layout, this.native.width, this.native.height, this.boss !== null);
  }

  private drawLamps(): void {
    const g = this.lamps;
    g.clear();
    const marks = this.postfx.bloom.lamps;
    marks.clear();
    const b = this.backdrop;
    if (!b || this.deck) return;
    const bloom = this.hasEffect(PostFxEffect.Bloom);
    const ox = this.far.x;
    const oy = this.far.y;
    for (const lamp of b.lamps) {
      const alpha = 0.65 + 0.35 * Math.sin(this.time * 1000 * LAMP_FLICKER + lamp.phase);
      g.rect(Math.round(lamp.x + ox), Math.round(lamp.y + oy), 3, 5).fill({ color: b.lampColor, alpha });
      g.rect(Math.round(lamp.x + ox) - 1, Math.round(lamp.y + oy) - 1, 5, 7).fill({ color: b.lampColor, alpha: alpha * 0.25 });
      if (bloom) marks.rect(Math.round(lamp.x + ox), Math.round(lamp.y + oy), BLOOM.downscale, BLOOM.downscale).fill({ color: b.lampColor, alpha: alpha * LAMP_BLOOM });
    }
    for (const glint of b.glints) {
      if (Math.sin(this.time * 1000 * GLINT_TWINKLE + glint.phase * 3) <= GLINT_THRESHOLD) continue;
      // Glints stay crisp 2x1 pixels: blooming them smeared soft squares across the water.
      g.rect(Math.round(glint.x + ox), Math.round(glint.y + oy), 2, 1).fill(b.glintColor);
    }
  }

  private update(dt: number): void {
    this.time += dt;
    const w = Math.max(1, this.app.screen.width);
    const h = Math.max(1, this.app.screen.height);
    const nx = this.pointer.x / w - 0.5;
    const ny = this.pointer.y / h - 0.5;
    const margin = PARALLAX.near;
    this.far.position.set(Math.round(-margin - nx * PARALLAX.far), Math.round(-margin - ny * PARALLAX.far));
    this.near.position.set(Math.round(-margin - nx * PARALLAX.near), Math.round(-margin - ny * PARALLAX.near * 0.5));
    this.bossPulse = Math.max(0, this.bossPulse - dt * 1.5);
    this.bossArt.alpha = 0.85 + 0.15 * Math.sin(performance.now() / 900) + this.bossPulse * 0.3;
    this.shake = Math.max(0, this.shake - dt * SHAKE_DECAY);
    const jolt = Math.round(this.shake * SHAKE_PIXELS);
    this.display.position.set(((Math.random() - 0.5) * 2 * jolt * this.native.cssScale) | 0, ((Math.random() - 0.5) * 2 * jolt * this.native.cssScale) | 0);
    this.drawLamps();
    this.particles.update(dt, this.native.width, this.native.height);
    this.life.update(dt);
    for (const tick of [...this.tickers]) tick(dt);
    this.postfx.syncUnits(this.units);
    this.postfx.renderEmissive(this.app.renderer);
    this.app.renderer.render({ container: this.root, target: this.target, clear: true });
  }
}
