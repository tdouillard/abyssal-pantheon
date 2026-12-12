// Sky gradient, the focal light core and the edge vignette, painted in design space.
import { DESIGN, GROUND, LIGHT, VIGNETTE } from '../../../config/backdrop';
import type { Rgb } from '../../../utils/color';
import { glow } from './shapes';
import { css, mixRgb, type ZoneColors } from './zone';

const SKY_FOG = 0.35;
const CORE_RADIUS = 26;
const CORE_ALPHA = 0.9;
const WHITE: Rgb = [255, 255, 255];
const CENTRE = { x: DESIGN.width / 2, y: DESIGN.height / 2 };
const HALF_DIAGONAL = Math.hypot(DESIGN.width, DESIGN.height) / 2;

/** Deep colour at the top, fading toward the fog colour at the waterline. */
export function paintSky(ctx: CanvasRenderingContext2D, z: ZoneColors): void {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, css(z.deep));
  sky.addColorStop(1, css(mixRgb(z.deep, z.fog, SKY_FOG)));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, DESIGN.width, DESIGN.height);
}

/** The one bright focal point: a wide warm halo and a hot core at the light. */
export function paintLightCore(ctx: CanvasRenderingContext2D, z: ZoneColors): void {
  glow(ctx, LIGHT.x, LIGHT.y, LIGHT.radius, z.light, 0.7);
  glow(ctx, LIGHT.x, LIGHT.y, CORE_RADIUS, WHITE, CORE_ALPHA);
}

/** Darkens the corners so the eye falls on the light and the board. */
export function paintVignette(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createRadialGradient(CENTRE.x, CENTRE.y, HALF_DIAGONAL * VIGNETTE.inner, CENTRE.x, CENTRE.y, HALF_DIAGONAL);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${VIGNETTE.outer})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, DESIGN.width, DESIGN.height);
}
