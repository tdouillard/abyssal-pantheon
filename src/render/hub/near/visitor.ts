// The story visitor waiting at the stone stair: a small figure in the speaker's cloak colour, standing on the quay.
import { HUB_LINES, VisitorTint, type HubPalette, type HubVisitor } from '../types';
import { boneRamp, rect, tone, type Ctx, type Ramp } from './paint';

const STAND_X = 196;
const FEET_Y = HUB_LINES.quayTop;
const HOOD_Y = 15;
const HEAD_H = 3;
const BODY_H = 7;
const LEG_H = 4;

/** The cloak ramp of a visitor's tint: dark, mid, light. */
export function tintRamp(p: HubPalette, tint: VisitorTint): Ramp {
  switch (tint) {
    case VisitorTint.Brass:
      return p.brass;
    case VisitorTint.Glow:
      return p.glow;
    case VisitorTint.Coral:
      return p.coral;
    case VisitorTint.Cloth:
      return p.cloth;
  }
}

/** Draws the visitor standing on the quay at the stair, hood, head, cloak and legs. */
export function drawVisitor(ctx: Ctx, p: HubPalette, visitor: HubVisitor): void {
  const cloak = tintRamp(p, visitor.tint);
  const x = STAND_X;
  rect(ctx, x - 2, FEET_Y - LEG_H, 2, LEG_H, tone(p.wood, 0));
  rect(ctx, x, FEET_Y - LEG_H, 2, LEG_H, tone(p.wood, 0));
  rect(ctx, x - 3, FEET_Y - LEG_H - BODY_H, 6, BODY_H, tone(cloak, 1));
  rect(ctx, x + 1, FEET_Y - LEG_H - BODY_H, 2, BODY_H, tone(cloak, 2));
  rect(ctx, x - 2, FEET_Y - HOOD_Y, 4, HEAD_H, tone(boneRamp(p), 2));
  rect(ctx, x - 3, FEET_Y - HOOD_Y - 1, 6, 1, tone(cloak, 0));
}
