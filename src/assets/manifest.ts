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

export const ArtSourceKind = { Generated: 'generated', Handmade: 'handmade', Licensed: 'licensed' } as const;
export type ArtSourceKind = (typeof ArtSourceKind)[keyof typeof ArtSourceKind];

/** Provenance record for a family of assets (create-game-assets skill: source, licence, checks). */
export interface AssetEntry {
  /** Key pattern: folder plus id glob, e.g. backgrounds/*-far. */
  readonly key: string;
  readonly source: { readonly kind: ArtSourceKind; readonly tool: string };
  readonly licence: string;
  /** True only when machine-learning generation was used; procedural code output is false. */
  readonly aiGenerated: boolean;
  /** Set by `npm run art:report`; false means the family still misses a budget in docs/ART-REPORT.md. */
  readonly technicalChecksPassed: boolean;
}

const REPO_LICENCE = 'Project licence (code-generated, redistributable)';
const generated = (key: string, tool: string, technicalChecksPassed: boolean): AssetEntry => ({
  key,
  source: { kind: ArtSourceKind.Generated, tool },
  licence: REPO_LICENCE,
  aiGenerated: false,
  technicalChecksPassed,
});

/** Every shipped visual family. Replace an entry's kind and licence when a painted file lands in PAINTED_FILES. */
export const ASSET_ENTRIES: readonly AssetEntry[] = [
  generated(`${AssetFolder.Backgrounds}/*-far`, 'src/render/pixel/backdrop/paintBackdrop.ts', false),
  generated(`${AssetFolder.Backgrounds}/*-near`, 'src/render/pixel/backdrop/paintBackdrop.ts', false),
  generated(`${AssetFolder.Backgrounds}/deck@*`, 'src/render/pixel/deckTiles.ts', false),
  generated(`${AssetFolder.Units}/*`, 'src/render/pixel/ (ellipsoid rig rasteriser)', false),
  generated(`${AssetFolder.Bosses}/*`, 'src/render/boss/ (arena painters)', false),
  generated(`${AssetFolder.Fx}/*`, 'src/render/textures.ts', false),
  generated(`${AssetFolder.Ui}/portrait-*`, 'src/render/pixel/portrait.ts, src/render/pixel/portraits/', false),
  generated(`${AssetFolder.Ui}/*`, 'src/render/pixel/itemIcon.ts, src/render/pixel/pixelText.ts', false),
];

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

/**
 * Deck-mode backdrop id: `deck@640x360` for the board, `deck@640x360-boss` when a boss band moves it down.
 * Key: backgrounds/<id>, file: public/assets/backgrounds/<id>.png. A painted file must match computeLayout(width, height, bossBand).
 */
export function deckAssetId(width: number, height: number, bossBand: boolean): string {
  return `deck@${width}x${height}${bossBand ? '-boss' : ''}`;
}
