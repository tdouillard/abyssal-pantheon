# Abyssal Pantheon

A PvE-only deep-sea auto chess game in the style of Teamfight Tactics and Dota Auto Chess. You are a Tide Captain descending through three depth zones. Each round pits your board against a sea wave, an elite, or a boss. It runs in the browser and can be packaged for Steam.

## Screenshots

Planning on Sunlit Shallows, with the bench, shop and dock visible:

![Planning phase on Sunlit Shallows](docs/screenshots/battle-plan.png)

Mid-battle, with trait chips, Hull, and the sea wave on the board:

![Live combat on Sunlit Shallows](docs/screenshots/battle-mid.png)

Jormungandr, the World-Serpent (Hadal Trench boss), with the phase bar and Next Coil Crush timer:

![Jormungandr boss fight](docs/screenshots/boss-jormungandr-fight.png)

A story choice in Coral Necropolis, with the speaker portrait and the Backlog button:

![Story choice scene](docs/screenshots/story-choices.png)

Regenerate them with `npm run dev` running, then the steps in [Regenerate screenshots](#regenerate-screenshots).

Design: [docs/DESIGN.md](docs/DESIGN.md). Story spine: [docs/STORY-SPINE.md](docs/STORY-SPINE.md). Art QA report: [docs/ART-REPORT.md](docs/ART-REPORT.md). Code layout and how to add content: [ARCHITECTURE.md](ARCHITECTURE.md). Agent instructions: [AGENTS.md](AGENTS.md).

## Requirements

- A current Node.js LTS (22 or later recommended)
- npm

## Run

```bash
npm i
npm run dev        # Vite dev server on http://localhost:5173
```

## Build

```bash
npm run build      # type-check, then production build into dist/
npm run preview    # serve dist/ locally
```

The web build is static and uses relative paths (`base: './'`). Serve `dist/` over HTTP. Opening `index.html` straight from the file system may be blocked by the browser because it loads module scripts.

## Deploy (GitHub Pages)

Every push to `master` runs `.github/workflows/deploy-pages.yml`: `npm ci`, `npm run check`, `npm run build`, then it publishes `dist/` to GitHub Pages at https://autobattler.tdouillard.fr. You can also start it by hand from the Actions tab.

- `public/CNAME` holds the custom domain, and Vite copies it into `dist/`.
- DNS: `autobattler.tdouillard.fr` is a CNAME to `tdouillard.github.io`.
- One-time setup: in the repo's Settings → Pages, set Source to "GitHub Actions", set the custom domain, and turn on "Enforce HTTPS" once the certificate has been issued.

## Steam (Electron wrapper)

The wrapper lives in `desktop/`. It loads `dist/` in an Electron window and talks to Steam through steamworks.js.

```bash
npm run desktop          # build, install desktop/ dependencies, and launch
npm run build:desktop    # build, install desktop/ dependencies, and package with electron-builder
```

Before you release:

1. Replace the placeholder App ID `480` (Valve's Spacewar test app) with your own in `desktop/main.cjs` (`STEAM_APP_ID`).
2. Run Steam on the machine you test with. Without Steam the game still runs. Achievements and cloud saves become no-ops.
3. Create the achievement IDs in the Steamworks dashboard. They must match `Achievement` in `src/platform/platform.ts`.
4. Electron and electron-builder versions are pinned as caret ranges in `desktop/package.json`. Confirm the installed `steamworks.js` API (`achievement.activate`, `cloud.writeFile`) against its README before shipping.

Packaged output goes to `desktop/out/`, which is git-ignored.

## Regenerate screenshots

The capture script drives the dev server with `playwright-core` and a local Chrome or Edge. It writes to `docs/screenshots/` at 1280×720.

```bash
npx tsx scripts/capture-shots/states.ts <outDir>     # saved-run states for each shot
PW=<path to playwright-core> BROWSER=<path to chrome or msedge> \
  STATES=<outDir> node scripts/capture-shots/capture.mjs
```

## Tests and checks

```bash
npm run check      # lint + type-check + Vitest (must pass with zero warnings)
npm test           # tests only
npm run audit      # code-standards scan: file size, function size, raw classes, untranslated text
npm run art:report # export generated art and write docs/ART-REPORT.md (palette, stray pixels, readability)
```

`art:report` needs Python 3.10+ with Pillow. If `python` on your PATH is not that interpreter, point `ART_PYTHON` at one (for example a venv):

```bash
ART_PYTHON=.venv/bin/python npm run art:report
```

`npm test` checks every backdrop and boss against the art budgets only when `out/art/stats.json` exists (run `npm run art:export` first; it needs Edge or Chrome). Without it those 46 tests are skipped, not failed.

## Balance tuning

```bash
npm run balance -- 300     # seeded bot runs; prints win rate, average length, where runs end
```

The target is a 30 to 50% win rate. The current result (200 seeds) is 38.5% with an average run of 22.5 rounds. Change one knob at a time, then rerun.

| Knob | Where | Effect |
|---|---|---|
| Enemy HP and damage per round | `hpScale`, `damageScale` in `src/data/stages.ts` | Wave difficulty |
| Boss waves | `src/data/bosses.ts`, `src/data/waves.ts` | Boss strength and phases |
| Income, interest, rerolls, XP | `ECONOMY` in `src/config/balance.ts` | Economy pace |
| Shop odds per level | `SHOP_ODDS`, `POOL_COPIES` in `src/config/balance.ts` | What the shop offers |
| Hull loss | `HULL_DAMAGE` in `src/config/balance.ts` | How forgiving a lost round is |
| Combat tuning | `src/config/combat.ts` | Tick rate, ranges, mana |

## Controls

- **Mouse and touch:** drag units between bench, board and shop. Drop on the red sell zone to sell. Click a unit and then a target to move it without dragging.
- **Keyboard:**

  | Key | Action |
  |---|---|
  | D | Reroll |
  | F | Buy XP |
  | L | Lock shop |
  | 1 to 5 | Buy shop card |
  | E | Sell the selected unit (click a unit to select it first) |
  | S | Cycle speed (1×, 2×, 4×) |
  | T | Tide Power |
  | Space | Fight (on a focused button, presses that button) |
  | Tab, Enter | Move focus, press focused button |
  | Esc | Close modal, or clear selection, or open Menu |

- **Gamepad (Steam Deck):** the left stick or D-pad moves focus. A selects. B cancels. X rerolls. Y buys XP. LB locks. RB changes speed. Start fights. Select uses Tide Power.

Plan timer and visual quality (Low / Medium / High) are in Settings. Post-processing (stepped pixel bloom, fog, per-zone grading), particles and impact flashes can be toggled separately for weaker devices. Combat "feel" (screen shake, hit-stop on crits and boss part breaks) follows the impact-flash and reduced-motion settings; tune it in `src/config/feel.ts`. Audio has separate master, music, ambience and SFX volumes, and ambience ducks while a story scene is open. Skip-text-animation shows story text at once.

## Project layout

```
src/core/     simulation: shop, economy, combat, traits, items, waves, RNG (no DOM)
src/data/     typed content: units, traits, items, augments, bosses, stages, stories, worlds
src/config/   balance values, combat constants, settings defaults
src/i18n/     all user-facing text
src/render/   Pixi rendering at 640x360 native, pixel-art generators (render/pixel), FX, post-processing
src/ui/       DOM screens and components
src/audio/    procedural ambience and sound effects
src/platform/ save and platform adapters (web, Steam)
scripts/      balance.ts (simulator) and audit.ts (standards scan)
desktop/      Electron wrapper for Steam
tests/        mirrors src/
```

## Known issues

- Window resize was not checked in the browser QA. It was not testable through the available browser tooling.
- The ambience has been reworked (soft pad, low rumble, rare whale calls) but has not been signed off by ear. Tune `AMBIENT` in `src/audio/sounds.ts` or `musicVolume` in `src/config/settings.ts` if it grates.
- Units are generated pixel rigs: readable, but plainer than hand-drawn sprites. Hit, death and dedicated cast animations are not in yet (casts reuse the attack).
- Saves are written at each plan or choice start. A reload during a fight resumes at the start of that plan.
- The main bundle is about 565 kB minified (175 kB gzipped). The chunk-size warning limit is raised to 900 kB in `vite.config.ts`.

## Next steps (priority order)

1. **Allocation hot spots.** Pre-warm the sprite cache and cache `Scene.drawLamps` (the largest remaining allocators).
2. **Real-GPU FPS measurement of postfx.** Measure on real hardware, not software rendering, at Low / Medium / High.
3. **Story presentation.** Per-story pixel portraits and speaker names. Same-run lamp for the hidden ending decision.
4. **Rim light 1px all-round.** The team rim light is not yet a full 1px outline on every facing.
5. **Ambience beds for the other 15 worlds.** Only some worlds have their own bed.
6. **Hand-drawn art through the manifest.** Backdrops and boss art: put PNGs under `public/assets/<folder>/` and list their keys in `PAINTED_FILES` (see ARCHITECTURE.md). Unit sprite sheets (112x112 frames, 8 facings) still need a loader that slices them in `render/pixel/spriteCache.ts`.
7. **More enemy variety.** Add enemy units and waves for the empty rounds. Enemies are the main readability risk.
8. **Real music.** Replace the procedural ambience with licensed or commissioned tracks, and keep the low-pass underwater mix.
9. **Hex-grid UX for gamepad.** Add a spatial navigator for the board, not just the bench and dock.
10. **Review leftovers.** The boss unit's head sits under the top-centre HUD caption (Quetzalcoatl fight). The small chips under units during a fight are intended (they show the planned formation for the next round, tooltip "next round"), and an empty bench just means every unit is on the board; consider hiding the chips when they sit on top of a live unit if playtests find them confusing.
11. **Localization.** All text is already in `src/i18n/en/`. Add locale files that match the same keys.
12. **Performance profiling on Steam Deck.** Measure at 30+ animated units and check the Medium quality preset.

## License

Code is the project's own. Third-party libraries: PixiJS (MIT) and zod (MIT). See [assets/CREDITS.md](assets/CREDITS.md).
