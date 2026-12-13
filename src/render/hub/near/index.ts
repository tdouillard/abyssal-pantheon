// Near layers of the hub: the harbour town on the quay, the captain's hall, the shrine, the crane and the moored ship.
import { noise } from '../kit';
import { HUB_LINES, HUB_NATIVE, HubMoodId, hubCanvas, type HubMood, type HubPalette } from '../types';
import { paintClothRigs } from './banners';
import { paintBestiary } from './bestiary';
import { paintCrane } from './crane';
import { dryingNet, lobsterPot, oars, ribArch, ropeCoil, rowboat } from './extras';
import { paintHall } from './hall';
import { BANNER_LANTERN, HALL_LANTERNS, LIGHTS } from './layout';
import { paintShip } from './ship';
import { paintShrine } from './shrine';
import { campRing, crateStack, lampPosts, lantern } from './props';
import { paintQuay } from './quay';
import { paintTower } from './tower';
import { paintTown } from './town';
import { pixel, warmLight, type Ctx } from './paint';

export { drawHarbourLife } from './life';

const ROPE_COIL = { x: 143, y: 211 } as const;
const NET_POLE = { x: 427, y: 176 } as const;
const NET_WIDTH = 7;
const NET_HEIGHT = 16;
const ALGAE_TOP = 196;
const ALGAE_RIGHT = 466;
const ALGAE_PATCH_X = 4;
const ALGAE_PATCH_Y = 3;
const ALGAE_PATCH_MIN = 0.86;
const ALGAE_DOT_MIN = 0.62;
const ALGAE_HOT = 0.85;
const ALGAE_SEED = 1200;
const ALPHA_OPAQUE = 128;
const CHANNELS = 4;

/** Transparent 640x360: every building, the quay with its stone face down to the waterline, props and the ship. Static. */
export function paintHarbour(mood: HubMood): HTMLCanvasElement {
  const { canvas, ctx } = hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height);
  const p = mood.palette;
  const storm = mood.id === HubMoodId.Storm;
  paintTown(ctx, p, storm);
  paintQuay(ctx, p);
  paintTower(ctx, p, storm);
  paintBestiary(ctx, p, storm);
  crateStack(ctx, p);
  lobsterPot(ctx, p);
  ropeCoil(ctx, p, ROPE_COIL);
  oars(ctx, p);
  rowboat(ctx, p);
  ribArch(ctx, p);
  paintHall(ctx, p, storm);
  for (const spot of [...HALL_LANTERNS, BANNER_LANTERN]) lantern(ctx, p, spot.x, spot.y);
  lampPosts(ctx, p);
  campRing(ctx, p);
  paintShrine(ctx, p);
  paintCrane(ctx, p);
  dryingNet(ctx, p, NET_POLE, NET_WIDTH, NET_HEIGHT);
  paintClothRigs(ctx, p);
  paintShip(ctx, p, mood.hull);
  if (mood.id === HubMoodId.Abyss) algae(ctx, p);
  warmLight(ctx, LIGHTS, p.lamp[0]);
  return canvas;
}

/** Bioluminescent algae: glowing dots in patches on the stone of the quay and the houses' feet (abyss only). */
function algae(ctx: Ctx, p: HubPalette): void {
  const y0 = ALGAE_TOP;
  const height = HUB_LINES.waterline - y0;
  const data = ctx.getImageData(0, y0, ALGAE_RIGHT, height).data;
  for (let row = 0; row < height; row++) {
    for (let x = 0; x < ALGAE_RIGHT; x++) {
      const y = y0 + row;
      if ((data[(row * ALGAE_RIGHT + x) * CHANNELS + 3] ?? 0) < ALPHA_OPAQUE) continue;
      if (noise(Math.floor(x / ALGAE_PATCH_X), Math.floor(y / ALGAE_PATCH_Y), ALGAE_SEED) < ALGAE_PATCH_MIN) continue;
      const dot = noise(x, y, ALGAE_SEED + 1);
      if (dot < ALGAE_DOT_MIN) continue;
      pixel(ctx, x, y, dot > ALGAE_HOT ? p.glow[2] : p.glow[1]);
    }
  }
}
