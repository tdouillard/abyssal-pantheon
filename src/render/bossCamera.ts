// Boss entrance camera: scales the world about a focus point and pans it back to rest. Pure transform math plus one setter.
import type { Container } from 'pixi.js';
import { BOSS_INTRO } from '../config/bossIntro';
import type { Point } from './layout';

export interface CameraTransform {
  readonly scale: number;
  readonly pivot: Point;
  readonly position: Point;
}

/** No zoom, no pan: the world drawn as usual. */
export const REST_CAMERA: CameraTransform = { scale: 1, pivot: { x: 0, y: 0 }, position: { x: 0, y: 0 } };

/**
 * The transform that keeps the focus point at the screen centre while `pan` is 1, and at its natural place when `pan` is 0.
 * The view is centred on the boss's upper body at the start of the push-in.
 */
export function bossCameraTransform(zoom: number, pan: number, width: number, height: number): CameraTransform {
  const fx = width * BOSS_INTRO.focusX;
  const fy = height * BOSS_INTRO.focusY;
  return {
    scale: zoom,
    pivot: { x: fx, y: fy },
    position: { x: fx + (width / 2 - fx) * pan, y: fy + (height / 2 - fy) * pan },
  };
}

/** Writes a camera transform onto a container (the scene root). */
export function applyCamera(container: Container, camera: CameraTransform): void {
  container.scale.set(camera.scale);
  container.pivot.set(camera.pivot.x, camera.pivot.y);
  container.position.set(camera.position.x, camera.position.y);
}
