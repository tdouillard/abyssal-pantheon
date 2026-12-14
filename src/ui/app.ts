// Application shell: creates the shared services, owns the screen router and persists settings and meta.
import { AudioManager } from '../audio/audio';
import type { Settings } from '../config/settings';
import type { Content } from '../core/content';
import type { MetaProgress } from '../core/meta';
import { Run } from '../core/run/run';
import { Phase } from '../core/run/state';
import { detectPlatform, type PlatformAdapter } from '../platform/platform';
import { SaveStore } from '../platform/save';
import { BattleView } from '../render/battleView';
import { Scene } from '../render/scene';
import { hashSeed } from '../utils/rng';
import { Cls } from './classes';
import { Tooltip } from './components/overlay';
import { ScreenId, type AppContext, type NavArgs, type Screen } from './context';
import { h } from './dom';
import { GameScreen } from './game/gameScreen';
import { Input } from './input';
import { codexScreen } from './screens/codex';
import { settingsScreen, unlocksScreen } from './screens/settings';
import { endScreen } from './screens/end';
import { titleScreen } from './screens/title';

export class App implements AppContext {
  readonly audio = new AudioManager();
  readonly tooltip = new Tooltip();
  readonly input = new Input();
  readonly platform: PlatformAdapter;
  readonly saves: SaveStore;
  readonly root: HTMLElement;
  meta: MetaProgress;
  settings: Settings;
  private current: Screen | null = null;

  private constructor(
    readonly content: Content,
    readonly scene: Scene,
    readonly battle: BattleView,
    saves: SaveStore,
    platform: PlatformAdapter,
    root: HTMLElement,
  ) {
    this.saves = saves;
    this.platform = platform;
    this.root = root;
    this.meta = saves.loadMeta();
    this.settings = saves.loadSettings();
    this.audio.applySettings(this.settings);
    // Browsers start audio only after a gesture.
    window.addEventListener('pointerdown', () => this.audio.unlock(), { once: true });
    window.addEventListener('keydown', () => this.audio.unlock(), { once: true });
  }

  static async start(host: HTMLElement, content: Content): Promise<App> {
    const platform = detectPlatform();
    const saves = new SaveStore(platform.saves);
    const stage = h('div', { cls: Cls.Stage });
    const root = h('div');
    host.append(stage, root);
    const scene = await Scene.create(stage, saves.loadSettings());
    const app = new App(content, scene, new BattleView(scene, content), saves, platform, root);
    app.navigate(ScreenId.Title);
    return app;
  }

  navigate(screen: ScreenId, args: NavArgs = {}): void {
    this.current?.dispose();
    this.tooltip.hide();
    this.current = this.open(screen, args);
  }

  private open(screen: ScreenId, args: NavArgs): Screen {
    switch (screen) {
      case ScreenId.Title:
        return titleScreen(this);
      case ScreenId.Game:
        return new GameScreen(this, this.createRun(args));
      case ScreenId.Codex:
        return codexScreen(this);
      case ScreenId.Settings:
        return settingsScreen(this, args);
      case ScreenId.Unlocks:
        return unlocksScreen(this);
      case ScreenId.End:
        return endScreen(this, args);
    }
  }

  private createRun(args: NavArgs): Run {
    const saved = args.resume;
    if (saved) {
      // Saves are written only between fights; anything else means the tab closed mid-combat.
      if (saved.phase !== Phase.Choice && saved.phase !== Phase.Plan) saved.phase = saved.pending.length > 0 ? Phase.Choice : Phase.Plan;
      return new Run(this.content, saved);
    }
    return Run.create(this.content, hashSeed(`${Date.now()}:${Math.random()}`), this.meta.unlocks);
  }

  saveMeta(): void {
    this.saves.saveMeta(this.meta);
    this.platform.syncCloud();
  }

  updateSettings(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    this.saves.saveSettings(this.settings);
    this.scene.applySettings(this.settings);
    this.audio.applySettings(this.settings);
    this.battle.relayout();
  }
}
