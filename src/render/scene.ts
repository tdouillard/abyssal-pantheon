// The Pixi scene: painted-stack layers (backdrop, haze, board, sprites, FX, particles, foreground) and one post pass.
import { Application, Container, Sprite, type Texture } from 'pixi.js';
import { AssetFolder, AssetVariant, assetKey, FxAsset } from '../assets/manifest';
import { QUALITY_PRESETS, type QualityPreset, type Settings } from '../config/settings';
import type { BossDef } from '../core/content/wave';
import type { WorldDef } from '../core/content/world';
import { toNumber } from './color';
import { computeLayout, type BoardLayout } from './layout';
import { paintBackdrop, type BackdropLayers } from './paint/background';
import { paintBossArt } from './paint/bossArt';
import { paintBubble, paintSpeck } from './paint/fxTextures';
import { Particles } from './particles';
import { PostFx } from './postfx';
import { TextureStore } from './textures';

const PARALLAX = { far: 6, mid: 14, near: 28 } as const;
const SPECK_SIZE = 16;
const BUBBLE_SIZE = 24;
const BOSS_ART_HEIGHT = 0.62;

export class Scene {
  readonly textures = new TextureStore();
  readonly root = new Container();
  readonly board = new Container();
  readonly units = new Container();
  readonly fx = new Container();
  layout: BoardLayout;
  preset: QualityPreset;
  private readonly far = new Sprite();
  private readonly mid = new Sprite();
  private readonly near = new Sprite();
  private readonly bossArt = new Sprite();
  private readonly postfx = new PostFx();
  private readonly particles: Particles;
  private tickers: Array<(dt: number) => void> = [];
  private world: WorldDef | null = null;
  private boss: BossDef | null = null;
  private pointer = { x: 0, y: 0 };
  private bossPulse = 0;

  private constructor(
    readonly app: Application,
    private settings: Settings,
  ) {
    this.preset = QUALITY_PRESETS[settings.quality];
    this.layout = computeLayout(app.screen.width, app.screen.height);
    this.units.sortableChildren = true;
    this.particles = new Particles(
      this.textures.get(assetKey(AssetFolder.Fx, FxAsset.Speck), () => paintSpeck(SPECK_SIZE)),
      this.textures.get(assetKey(AssetFolder.Fx, FxAsset.Bubble), () => paintBubble(BUBBLE_SIZE)),
    );
    this.root.addChild(this.far, this.bossArt, this.mid, this.board, this.units, this.fx, this.particles.container, this.near);
    app.stage.addChild(this.root);
    app.ticker.add((ticker) => this.update(ticker.deltaMS / 1000));
    window.addEventListener('pointermove', (event) => (this.pointer = { x: event.clientX, y: event.clientY }));
    window.addEventListener('resize', () => this.resize());
    this.applySettings(settings);
  }

  static async create(host: HTMLElement, settings: Settings): Promise<Scene> {
    const app = new Application();
    const preset = QUALITY_PRESETS[settings.quality];
    await app.init({
      resizeTo: window,
      preference: 'webgl',
      antialias: true,
      backgroundAlpha: 1,
      background: 0x05070d,
      resolution: Math.min(window.devicePixelRatio || 1, preset.maxResolution),
      autoDensity: true,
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
    this.root.filters = settings.postfx && this.preset.postfx ? [this.postfx.filter] : [];
    if (changedQuality) {
      this.textures.evict(AssetFolder.Backgrounds);
      this.textures.evict(AssetFolder.Units);
      this.textures.evict(AssetFolder.Bosses);
    }
    this.refresh();
  }

  setWorld(world: WorldDef): void {
    if (this.world?.id === world.id) return;
    this.world = world;
    this.postfx.setGrade(world.palette.mid);
    this.refresh();
  }

  setBoss(boss: BossDef | null): void {
    if (this.boss?.id === boss?.id) return;
    this.boss = boss;
    this.paintBoss();
  }

  /** Brightens the boss backlight briefly (phase changes, telegraphs). */
  pulseBoss(): void {
    this.bossPulse = 1;
  }

  kick(amount: number): void {
    if (this.settings.impactFlashes) this.postfx.kick(amount);
  }

  get width(): number {
    return this.app.screen.width;
  }

  get height(): number {
    return this.app.screen.height;
  }

  private refresh(): void {
    if (!this.world) return;
    const world = this.world;
    const key = (variant: AssetVariant): string => assetKey(AssetFolder.Backgrounds, world.id, variant);
    const width = Math.min(this.preset.backdropWidth, this.width * this.app.renderer.resolution);
    const height = (width * this.height) / Math.max(1, this.width);
    let painted: BackdropLayers | null = null;
    const paint = (): BackdropLayers => (painted ??= paintBackdrop(world, { width, height, brushwork: this.preset.brushwork }));
    const fit = (sprite: Sprite, texture: Texture, margin: number): void => {
      sprite.texture = texture;
      sprite.width = this.width + margin * 2;
      sprite.height = this.height + margin * 2;
      sprite.position.set(-margin, -margin);
    };
    fit(this.far, this.textures.get(key(AssetVariant.Far), () => paint().far), PARALLAX.far);
    fit(this.mid, this.textures.get(key(AssetVariant.Mid), () => paint().mid), PARALLAX.mid);
    fit(this.near, this.textures.get(key(AssetVariant.Near), () => paint().near), PARALLAX.near);
    const count = this.settings.particles ? this.preset.particles : 0;
    this.particles.configure(count, this.width, this.height, toNumber(world.palette.accentB));
    this.paintBoss();
  }

  private paintBoss(): void {
    const boss = this.boss;
    this.bossArt.visible = boss !== null;
    if (!boss) return;
    const width = this.width;
    const height = this.height * BOSS_ART_HEIGHT;
    this.bossArt.texture = this.textures.get(assetKey(AssetFolder.Bosses, boss.id), () => paintBossArt(boss, width, height));
    this.bossArt.width = width;
    this.bossArt.height = height;
    this.bossArt.position.set(0, 0);
  }

  private resize(): void {
    this.layout = computeLayout(this.width, this.height);
    this.refresh();
  }

  private update(dt: number): void {
    const nx = this.pointer.x / Math.max(1, this.width) - 0.5;
    const ny = this.pointer.y / Math.max(1, this.height) - 0.5;
    this.far.position.set(-PARALLAX.far - nx * PARALLAX.far, -PARALLAX.far - ny * PARALLAX.far);
    this.mid.position.set(-PARALLAX.mid - nx * PARALLAX.mid, -PARALLAX.mid - ny * PARALLAX.mid * 0.5);
    this.near.position.set(-PARALLAX.near - nx * PARALLAX.near, -PARALLAX.near - ny * PARALLAX.near * 0.3);
    this.bossPulse = Math.max(0, this.bossPulse - dt * 1.5);
    this.bossArt.alpha = 0.85 + 0.15 * Math.sin(performance.now() / 900) + this.bossPulse * 0.3;
    this.particles.update(dt, this.width, this.height);
    this.postfx.update(dt);
    for (const tick of [...this.tickers]) tick(dt);
  }
}
