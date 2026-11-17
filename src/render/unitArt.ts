// Unit textures and DOM portraits, generated from each unit's look and cached through the manifest.
import type { Texture } from 'pixi.js';
import { AssetFolder, AssetVariant, assetKey, FxAsset } from '../assets/manifest';
import type { UnitDef } from '../core/content/unit';
import { hashString } from './color';
import { paintBaseRing, paintPortrait, paintUnit, type PaintedSprite } from './paint/unitSprite';
import type { TextureStore } from './textures';

/** Team colours, mirrored by --team-player and --team-enemy in tokens.css. */
export const TEAM_COLOR = { player: '#35E0C8', enemy: '#FF4D5E' } as const;
const RING_RADIUS = 48;
const PORTRAIT_SIZE = 96;
/** Player units show their back (facing the enemy); enemies face the camera. */
const YAW = { player: Math.PI - 0.35, enemy: 0.35 } as const;

export interface UnitArt {
  texture: Texture;
  anchorX: number;
  anchorY: number;
}

const anchors = new Map<string, PaintedSprite>();
const portraits = new Map<string, string>();

const Mode = { Player: 'player', Enemy: 'enemy', Portrait: 'portrait' } as const;
type Mode = (typeof Mode)[keyof typeof Mode];
const RIM: Record<Mode, string> = { player: TEAM_COLOR.player, enemy: TEAM_COLOR.enemy, portrait: '#0D1418' };

function painted(def: UnitDef, mode: Mode, resolution: number): PaintedSprite {
  const key = `${def.id}:${mode}:${resolution}`;
  let sprite = anchors.get(key);
  if (!sprite) {
    sprite = paintUnit({
      look: def.look,
      seed: hashString(def.id),
      enemy: mode === Mode.Enemy,
      rim: RIM[mode],
      yaw: mode === Mode.Player ? YAW.player : YAW.enemy,
      resolution,
    });
    anchors.set(key, sprite);
  }
  return sprite;
}

export function unitArt(store: TextureStore, def: UnitDef, enemy: boolean, resolution: number): UnitArt {
  const variant = enemy ? AssetVariant.Enemy : AssetVariant.Player;
  const sprite = painted(def, enemy ? Mode.Enemy : Mode.Player, resolution);
  const texture = store.get(assetKey(AssetFolder.Units, def.id, variant), () => sprite.canvas);
  return { texture, anchorX: sprite.anchorX, anchorY: sprite.anchorY };
}

export function ringTexture(store: TextureStore, enemy: boolean): Texture {
  const id = enemy ? FxAsset.RingEnemy : FxAsset.RingPlayer;
  return store.get(assetKey(AssetFolder.Fx, id), () => paintBaseRing(enemy ? TEAM_COLOR.enemy : TEAM_COLOR.player, RING_RADIUS));
}

/** Data-URL bust for shop cards, the bench and tooltips. Faces the camera so faces are visible. */
export function unitPortrait(def: UnitDef, background: string): string {
  const key = `${def.id}:${background}`;
  let url = portraits.get(key);
  if (!url) {
    url = paintPortrait(painted(def, Mode.Portrait, 1), background, PORTRAIT_SIZE);
    portraits.set(key, url);
  }
  return url;
}

/** Base ring radius the ring texture was painted at, for scaling to the hex size. */
export const RING_PAINTED_RADIUS = RING_RADIUS;
