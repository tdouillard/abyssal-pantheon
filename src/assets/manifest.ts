// Asset manifest: every visual has a key. Painted files listed here replace the procedural placeholder.
// Convention: public/assets/<folder>/<id>[-<variant>].png, e.g. public/assets/units/reefWarden-player.png

export const AssetFolder = {
  Backgrounds: 'backgrounds',
  Units: 'units',
  Bosses: 'bosses',
  Fx: 'fx',
  Ui: 'ui',
} as const;
export type AssetFolder = (typeof AssetFolder)[keyof typeof AssetFolder];

export const AssetVariant = {
  Far: 'far',
  Mid: 'mid',
  Near: 'near',
  Player: 'player',
  Enemy: 'enemy',
} as const;
export type AssetVariant = (typeof AssetVariant)[keyof typeof AssetVariant];

export const FxAsset = {
  Glow: 'glow',
  Ink: 'ink',
  Smear: 'smear',
  Speck: 'speck',
  Bubble: 'bubble',
  RingPlayer: 'ringPlayer',
  RingEnemy: 'ringEnemy',
} as const;

/**
 * Keys of hand-painted files that exist under public/assets. Empty while the game runs on
 * generated placeholders: add a key here when its PNG lands and no code needs to change.
 */
export const PAINTED_FILES: readonly string[] = [];

export function assetKey(folder: AssetFolder, id: string, variant?: AssetVariant): string {
  return variant ? `${folder}/${id}-${variant}` : `${folder}/${id}`;
}

export function assetUrl(key: string): string {
  return `assets/${key}.png`;
}
