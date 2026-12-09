// Animated unit sprites in DOM canvases (profile window, bench), reusing the cached pixel frames.
import type { UnitDef } from '../core/content/unit';
import { hexToRgb } from '../utils/color';
import { AnimState, animLength, frameAt } from './pixel/poses';
import { Facing, unitFrame } from './pixel/spriteCache';
import { TEAM_COLOR } from './unitArt';

export { AnimState, Facing };

/** Region of a frame to show: the bench crops to the body, the profile shows the whole frame. */
export interface Crop {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Body crop for a 112 px frame: 72 x 68 with the feet on the bottom edge. */
export const BODY_CROP: Crop = { x: 20, y: 32, w: 72, h: 68 };

const PLAYER_RIM = hexToRgb(TEAM_COLOR.player);

/** Plays one unit's animation into a canvas. Call `tick` every frame; it only redraws when the frame changes. */
export class UnitCanvas {
  readonly canvas = document.createElement('canvas');
  private time = 0;
  private state: AnimState = AnimState.Idle;
  private shown = '';

  constructor(
    private def: UnitDef,
    private facing: number = Facing.South,
    private readonly crop: Crop | null = null,
  ) {
    this.resize();
  }

  private resize(): void {
    const size = this.def.look.scale && this.def.look.scale > 1 ? Math.ceil(112 * this.def.look.scale) : 112;
    this.canvas.width = this.crop?.w ?? size;
    this.canvas.height = this.crop?.h ?? size;
  }

  setUnit(def: UnitDef): void {
    this.def = def;
    this.shown = '';
    this.resize();
  }

  setFacing(facing: number): void {
    this.facing = facing;
  }

  /** Plays a state; attacks play once and fall back to idle. */
  play(state: AnimState): void {
    this.state = state;
    this.time = 0;
  }

  tick(dt: number): void {
    this.time += dt * 1000;
    if (this.state === AnimState.Attack && this.time >= animLength(AnimState.Attack)) this.play(AnimState.Idle);
    const index = frameAt(this.state, this.time, this.state !== AnimState.Attack);
    const key = `${this.def.id}|${this.facing}|${this.state}|${index}`;
    if (key === this.shown) return;
    this.shown = key;
    const frame = unitFrame(this.def, PLAYER_RIM, this.facing, this.state, index);
    const source = frame.texture.source.resource as CanvasImageSource;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const crop = this.crop;
    // Larger units keep their feet on the crop's bottom edge.
    const ox = crop ? frame.box.ox - 56 + crop.x : 0;
    const oy = crop ? frame.box.oy - 100 + crop.y : 0;
    ctx.drawImage(source, -ox, -oy);
  }
}
