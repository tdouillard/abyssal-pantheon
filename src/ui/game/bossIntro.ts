// Boss entrance overlay: letterbox bars and a name card over a camera push-in. Click, Space or Esc skips it.
import { BOSS_INTRO_CLASSES as C } from '../bossIntroClasses';
import type { BossDef } from '../../core/content/wave';
import { t, text } from '../../i18n';
import { applyCamera, bossCameraTransform, REST_CAMERA } from '../../render/bossCamera';
import type { Scene } from '../../render/scene';
import { h, replace } from '../dom';
import { introFrame, introTiming, type IntroFrame, type IntroTiming } from './bossIntroTiming';

const SKIP_KEYS: ReadonlySet<string> = new Set([' ', 'Escape']);

export class BossIntro {
  readonly el: HTMLElement;
  private readonly card: HTMLElement;
  private readonly name = h('div', { cls: [C.IntroName] });
  private readonly title = h('div', { cls: [C.IntroTitle] });
  private readonly whisper = h('div', { cls: [C.IntroWhisper] });
  private timing: IntroTiming | null = null;
  private elapsed = 0;
  private readonly onKey = (event: KeyboardEvent): void => {
    if (!SKIP_KEYS.has(event.key)) return;
    // Capture phase and stopPropagation keep the skip key from also reaching the fight or menu bindings.
    event.preventDefault();
    event.stopPropagation();
    this.skip();
  };

  constructor(
    private readonly scene: Scene,
    private readonly game: HTMLElement,
  ) {
    this.card = h('div', { cls: [C.IntroCard] }, this.name, this.title, this.whisper);
    this.el = h(
      'div',
      { cls: [C.IntroOverlay], on: { pointerdown: () => this.skip() } },
      h('div', { cls: [C.IntroBarTop] }),
      h('div', { cls: [C.IntroBarBottom] }),
      this.card,
      h('div', { cls: [C.IntroSkip], text: t('boss.intro.skip') }),
    );
  }

  /** True while the entrance is playing (the voyage waits for it before the fight starts). */
  get running(): boolean {
    return this.timing !== null;
  }

  /** Starts the entrance for a boss. `cinematic` false plays the card alone, with no push-in. */
  start(boss: BossDef, cinematic: boolean): void {
    const copy = text.bossIntro(boss.id);
    replace(this.name, copy.name);
    replace(this.title, copy.title);
    replace(this.whisper, copy.whisper);
    this.timing = introTiming(cinematic);
    this.elapsed = 0;
    this.game.classList.add(C.GameIntro);
    this.el.classList.add(C.IntroOverlayOn);
    window.addEventListener('keydown', this.onKey, true);
    this.apply(introFrame(this.timing, 0));
  }

  /** Advances the entrance by `dt` seconds; ends it when the timeline is over. */
  tick(dt: number): void {
    if (!this.timing) return;
    this.elapsed += dt;
    const frame = introFrame(this.timing, this.elapsed);
    this.apply(frame);
    if (frame.done) this.stop();
  }

  /** Ends the entrance at once: the view is at rest and the board is visible. */
  skip(): void {
    this.stop();
  }

  /** Drops the entrance without any leftover camera or overlay state (the screen is leaving). */
  cancel(): void {
    this.stop();
  }

  private apply(frame: IntroFrame): void {
    const { scene } = this;
    applyCamera(scene.root, bossCameraTransform(frame.zoom, frame.pan, scene.width, scene.height));
    scene.board.alpha = frame.boardAlpha;
    scene.units.alpha = frame.boardAlpha;
    this.card.style.opacity = String(frame.cardAlpha);
  }

  private stop(): void {
    if (!this.timing) return;
    this.timing = null;
    window.removeEventListener('keydown', this.onKey, true);
    this.el.classList.remove(C.IntroOverlayOn);
    this.card.style.opacity = '';
    this.game.classList.remove(C.GameIntro);
    applyCamera(this.scene.root, REST_CAMERA);
    this.scene.board.alpha = 1;
    this.scene.units.alpha = 1;
  }
}
