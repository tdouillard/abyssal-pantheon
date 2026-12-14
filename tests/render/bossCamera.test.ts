// Boss entrance camera: the focus point starts at screen centre and the view comes back to identity.
import { describe, expect, it } from 'vitest';
import { bossCameraTransform, REST_CAMERA, type CameraTransform } from '../../src/render/bossCamera';
import { BOSS_INTRO } from '../../src/config/bossIntro';

const W = 640;
const H = 360;

/** Where a native point lands on screen under a camera (the container maps local -> parent). */
function onScreen(camera: CameraTransform, x: number, y: number): { x: number; y: number } {
  return {
    x: (x - camera.pivot.x) * camera.scale + camera.position.x,
    y: (y - camera.pivot.y) * camera.scale + camera.position.y,
  };
}

describe('boss camera', () => {
  it('centres the focus point on screen at the start of the push-in', () => {
    const camera = bossCameraTransform(BOSS_INTRO.zoomFrom, 1, W, H);
    const focus = onScreen(camera, W * BOSS_INTRO.focusX, H * BOSS_INTRO.focusY);
    expect(focus.x).toBeCloseTo(W / 2);
    expect(focus.y).toBeCloseTo(H / 2);
  });

  it('is the identity when the view is at rest', () => {
    const camera = bossCameraTransform(1, 0, W, H);
    for (const [x, y] of [
      [0, 0],
      [123, 45],
      [W, H],
    ] as const) {
      const p = onScreen(camera, x, y);
      expect(p.x).toBeCloseTo(x);
      expect(p.y).toBeCloseTo(y);
    }
    expect(onScreen(REST_CAMERA, 77, 88)).toEqual({ x: 77, y: 88 });
  });

  it('scales about the focus point, so the focus stays put while the zoom changes', () => {
    const focusX = W * BOSS_INTRO.focusX;
    const focusY = H * BOSS_INTRO.focusY;
    const camera = bossCameraTransform(1.2, 0.5, W, H);
    const p = onScreen(camera, focusX, focusY);
    const midCentre = { x: (focusX + W / 2) / 2, y: (focusY + H / 2) / 2 };
    expect(p.x).toBeCloseTo(midCentre.x);
    expect(p.y).toBeCloseTo(midCentre.y);
  });
});
