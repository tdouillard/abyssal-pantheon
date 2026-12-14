# Credits and licenses

## Visuals

All backgrounds, units, bosses, FX, particles and UI ornaments are generated at runtime by code in `src/render/pixel/`, `src/render/boss/` and `src/render/bossLayer.ts` and `src/render/textures.ts`. No image files are bundled. The pixel-art look comes from a small software rasteriser (ellipsoid rigs, hue-shifted colour ramps, outlines) and a paint-then-quantise backdrop generator, all written in this repository.

Provenance per asset family lives in `src/assets/manifest.ts` (`ASSET_ENTRIES`: `source.kind` is `generated`, `handmade` or `licensed`, plus licence and `aiGenerated`). Current entries, all `generated` by code in this repository:

| Family | Generator | `aiGenerated` |
|---|---|---|
| `backgrounds/*-far`, `backgrounds/*-near` | `src/render/pixel/backdrop/` | no |
| `backgrounds/deck@*` (ship deck, sea and chalk grid) | `src/render/pixel/deckTiles.ts` and `deck*.ts` | no |
| `units/*` | `src/render/pixel/` (ellipsoid rig) | no |
| `bosses/*` (arena back, body and glow layers) | `src/render/boss/` painters, `src/render/bossLayer.ts` | no |
| `fx/*` | `src/render/textures.ts` | no |
| `ui/portrait-*` (24x24 story speakers) | `src/render/pixel/portrait.ts`, `src/render/pixel/portraits/` (shape ops painted through the colour ramps) | no |
| `backgrounds/hub*` (Tidehaven panorama and near layers) | `src/render/hub/` | no |
| `ui/story-plate*` (story vignette scene plates) | `src/render/pixel/storyPlate*.ts` | no |
| `ui/*` | `src/render/pixel/itemIcon.ts`, `pixelText.ts` | no |

Steam AI-content survey: no image, audio or text asset is produced by a machine-learning model; every pixel comes from deterministic procedural code. The source code itself was written with AI coding assistants, which the developer must decide how to declare on the Steam page. This is not legal advice. Budget status per asset is in `docs/ART-REPORT.md`.

Hand-drawn replacements can be added later under `public/assets/` (see ARCHITECTURE.md). Each one must be documented here with its author and license before it ships.

## Audio

All sound effects and ambience are synthesised with the Web Audio API in `src/audio/`. No audio files are bundled.

## Fonts

No font files are bundled. Text uses the system serif stack, Palatino Linotype / Book Antiqua / Palatino / Georgia (`src/styles/tokens.css`). Canvas labels use Georgia (`src/render/fx.ts`, `src/render/unitView.ts`).

## Third-party libraries

| Library | Use | License |
|---|---|---|
| PixiJS (`pixi.js`) | Rendering | MIT |
| zod | Save and content validation | MIT |
| steamworks.js | Steam bridge in `desktop/` only | MIT |
| Electron | Desktop wrapper in `desktop/` only | MIT |

Build and test tools (Vite, Vitest, TypeScript, ESLint, Prettier, tsx, electron-builder) are not shipped to players.

## Tooling (not shipped)

Agent skills installed under `.claude/skills/` for development assistance only. They are not bundled in any build. Source: https://github.com/gamedev-skills/awesome-gamedev-agent-skills (main branch). Licence: Apache-2.0.

| Skill | Source path |
|---|---|
| create-game-assets | skills/disciplines/create-game-assets |
| pixijs-rendering | skills/web-engines/pixijs-rendering |
| shader-programming | skills/disciplines/shader-programming |
| game-feel | skills/disciplines/game-feel |
| performance-optimization | skills/disciplines/performance-optimization |
| game-ui-ux | skills/disciplines/game-ui-ux |
| dialogue-systems | skills/disciplines/dialogue-systems |
| roguelike | skills/genres/roguelike |
| visual-novel | skills/genres/visual-novel |
| game-docs | skills/workflows/game-docs |
| audio-design | skills/disciplines/audio-design |
