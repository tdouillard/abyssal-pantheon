// The title's backdrop: the Tidehaven panorama on its own loop. It pauses the battle scene's ticker while the title shows.
import { CABIN_LOOP } from '../../config/cabin';
import { createHubArt } from '../../render/hub/hubArt';
import type { CabinArtApi, HubMood } from '../../render/hub/types';
import type { Scene } from '../../render/scene';
import { prefersReducedMotion } from '../../utils/motion';
import { Cls } from '../classes';

/** The hub panorama behind the title. Created on mount; dispose() stops its loop and resumes the battle scene. */
export class TitleBackdrop {
  readonly canvas: HTMLCanvasElement;
  private readonly art: CabinArtApi;
  private frameId: number | null = null;
  private lastTime: number | null = null;

  constructor(
    private readonly scene: Scene,
    mood: HubMood,
  ) {
    this.art = createHubArt(prefersReducedMotion());
    this.art.setMood(mood);
    this.canvas = this.art.canvas;
    this.canvas.classList.add(Cls.TitleArt);
    this.scene.app.ticker.stop();
    this.frameId = requestAnimationFrame(this.tick);
  }

  /** Stops the hub loop, removes the canvas and lets the battle scene render again. */
  dispose(): void {
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    this.frameId = null;
    this.canvas.remove();
    this.scene.app.ticker.start();
  }

  private readonly tick = (now: number): void => {
    const elapsed = this.lastTime === null ? 0 : (now - this.lastTime) / CABIN_LOOP.msPerSecond;
    this.lastTime = now;
    this.art.update(Math.min(elapsed, CABIN_LOOP.maxFrameSeconds));
    this.frameId = requestAnimationFrame(this.tick);
  };
}
