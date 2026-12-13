# Abyssal Pantheon

A PvE-only deep-sea auto chess game in the style of Teamfight Tactics and Dota Auto Chess, with a voyage layer on top. You are a Tide Captain sailing down through three depth zones. Between fights you sit in your cabin, write the captain's log and choose where to steer. Each landfall pits your crew against a sea wave, an elite or a mythical boss. It runs in the browser and can be packaged for Steam.

Live build: https://autobattler.tdouillard.fr

## How a round plays

1. **Cabin.** After every fight the camera pulls back into Tidehaven, the harbour town on a titan turtle's back. Your crew stand on its quay, and the moored ship (B) takes you to the deck. The next fight site is still unknown.
2. **Captain's log.** The book on the desk holds an entry about the last fight and a hand-drawn chart. At the start of each 2-round leg it offers up to three headings: a direction toward a world, described only by crew rumours (quiet water, something with teeth, a story waiting, or a blank part of the chart). A Spirit unit on your board acts as lookout and turns rumours into clear hints.
3. **On deck.** Look through the window to manage your crew: shop, reroll, buy XP, merge 3 copies into stars, equip items and place units on the hex grid chalked on the deck.
4. **Landfall and fight.** Fight swaps the deck for the real world, with its board rule, palette and enemies, then a deterministic auto-battle plays out. Losing costs Hull. Hull at 0 ends the run.

Augments, Treasure Drift, story beats and three zone bosses (Kraken, Jormungandr, Quetzalcoatl) punctuate the 25 rounds. Full rules: [docs/DESIGN.md](docs/DESIGN.md).

## Screenshots

| | |
|---|---|
| ![The cabin, with the crew on deck seen through the window](docs/screenshots/voyage-cabin.png) | ![The captain's log, with a heading picked on the sketch chart](docs/screenshots/voyage-log.png) |
| The hub lobby: the crew on the quay, the ship, the captain's hall and the statues. The heading is pinned to the frame. | The captain's log: last entry, headings as rumours, the chosen course inked in red. |
| ![Managing the board on the ship deck](docs/screenshots/voyage-deck.png) | ![Landfall reveals the world before the fight](docs/screenshots/voyage-landfall.png) |
| On deck: same board, units and HUD as in battle, only the ground changes. | Landfall: the world, its rule and the enemies are revealed. |
| ![Live combat](docs/screenshots/battle-mid.png) | ![Jormungandr boss fight](docs/screenshots/boss-jormungandr-fight.png) |
| Live combat on Sunlit Shallows. | Jormungandr, the World-Serpent, with its phase bar. |

## Quick start

Requires Node.js 22 or later and npm.

```bash
npm i
npm run dev        # Vite dev server on http://localhost:5173
npm run check      # lint + type-check + tests (must pass with zero warnings)
npm run build      # type-check, then production build into dist/
npm run preview    # serve dist/ locally
```

The web build is static and uses relative paths (`base: './'`). Serve `dist/` over HTTP; opening `index.html` from the file system may be blocked because it loads module scripts.

## Controls

| Input | Action |
|---|---|
| Mouse / touch | Drag units between bench, board and shop. Drop on the red sell zone to sell. Click a unit, then a target, to move without dragging. |
| B | Look out at the deck (board, bench, shop) |
| C | Back to the cabin |
| J | Open the captain's log |
| D / F / L | Reroll / Buy XP / Lock shop |
| 1 to 5 | Buy a shop card |
| E | Sell the selected unit |
| S | Cycle speed (1×, 2×, 4×) |
| T | Tide Power (once per run) |
| Space | Fight (landfall) |
| Tab, Enter | Move focus, press the focused button |
| Esc | Close a modal, clear the selection, or open the menu |
| Gamepad (Steam Deck) | Stick or D-pad moves focus, A selects, B cancels, X rerolls, Y buys XP, LB locks, RB changes speed, Start fights, Select uses Tide Power. The hub's hotspots, log and back button are focusable. |

Settings hold the plan timer, visual quality (Low / Medium / High), separate toggles for post-processing, particles and impact flashes, four audio volumes, and skip-text-animation. Combat feel (shake, hit-stop) is tuned in `src/config/feel.ts`.

## Project layout

```
src/core/     simulation, no DOM: shop, economy, combat, traits, items, run flow, headings (route choice), RNG
src/data/     typed content: units, traits, items, augments, bosses, stages, stories, worlds
src/config/   balance, combat, deck art and settings constants
src/i18n/     all user-facing text
src/render/   Pixi rendering at 640x360 native, pixel-art generators (render/pixel), deck mode, FX, post-processing
src/ui/       DOM screens and components: game screen, cabin, captain's log, HUD, dock
src/audio/    procedural ambience and sound effects
src/platform/ saves (zod-validated) and platform adapters (web, Steam)
scripts/      balance simulator, standards audit, art export, screenshot capture
mockups/      approved HTML mockups used as visual references
desktop/      Electron wrapper for Steam
tests/        mirrors src/
```

Code architecture and how to add a unit, trait, item, augment, boss or story: [ARCHITECTURE.md](ARCHITECTURE.md). Story spine: [docs/STORY-SPINE.md](docs/STORY-SPINE.md). Continuing the story and adventure layer: [docs/STORY-HANDOFF.md](docs/STORY-HANDOFF.md). Art QA: [docs/ART-REPORT.md](docs/ART-REPORT.md). Agent instructions: [AGENTS.md](AGENTS.md).

## Balance tuning

```bash
npm run balance -- 300     # seeded bot runs; prints win rate, average length, where runs end
```

The target is a 30 to 50% win rate. The current result (200 seeds) is **37.5%**, with an average run of 22.3 rounds and 65 Hull left on wins. The bot always holds the planned course (heading option 0). Change one knob at a time, then rerun.

| Knob | Where | Effect |
|---|---|---|
| Enemy HP and damage per round | `hpScale`, `damageScale` in `src/data/stages.ts` | Wave difficulty |
| Boss waves | `src/data/bosses.ts`, `src/data/waves.ts` | Boss strength and phases |
| Income, interest, rerolls, XP | `ECONOMY` in `src/config/balance.ts` | Economy pace |
| Shop odds per level | `SHOP_ODDS`, `POOL_COPIES` in `src/config/balance.ts` | What the shop offers |
| Hull loss | `HULL_DAMAGE` in `src/config/balance.ts` | How forgiving a lost round is |
| Leg length, number of headings, uncharted chance | `HEADING` in `src/config/balance.ts` | How often and how widely the player steers |
| Combat tuning | `src/config/combat.ts` | Tick rate, ranges, mana |

## Development tools

```bash
npm test           # tests only
npm run audit      # standards scan: file and function size, raw classes, untranslated text
npm run art:report # export generated art and write docs/ART-REPORT.md (needs Python 3.10+ with Pillow; set ART_PYTHON if needed)
```

`npm test` checks every backdrop and boss against the art budgets only when `out/art/stats.json` exists (`npm run art:export`, needs Edge or Chrome). Without it those tests are skipped, not failed.

Screenshots: the capture script drives the dev server with `playwright-core` and a local Chrome or Edge, writing 1280×720 PNGs to `docs/screenshots/`.

```bash
npx tsx scripts/capture-shots/states.ts <outDir>     # saved-run states for each shot
PW=<path to playwright-core> BROWSER=<path to chrome or msedge> \
  STATES=<outDir> node scripts/capture-shots/capture.mjs
```

## Deploy

**Web (GitHub Pages).** Every push to `master` runs `.github/workflows/deploy-pages.yml`: `npm ci`, `npm run check`, `npm run build`, then publishes `dist/` to https://autobattler.tdouillard.fr. `public/CNAME` holds the domain (a CNAME to `tdouillard.github.io`). One-time setup: Settings → Pages → Source "GitHub Actions", set the custom domain, enable "Enforce HTTPS".

**Steam (Electron).** The wrapper in `desktop/` loads `dist/` and talks to Steam through steamworks.js.

```bash
npm run desktop          # build, install desktop/ dependencies, and launch
npm run build:desktop    # build and package with electron-builder into desktop/out/
```

Before release: replace the placeholder App ID `480` in `desktop/main.cjs`, create achievements in Steamworks matching `Achievement` in `src/platform/platform.ts`, and confirm the installed steamworks.js API (`achievement.activate`, `cloud.writeFile`). Without Steam running the game still works; achievements and cloud saves become no-ops.

## Known issues

- **Screenshot script predates the cabin.** `capture.mjs` presses Continue and shoots, which now lands in the cabin; it needs a step through the ship (B) and landfall to reproduce the battle shots.
- **Similar headings in zone 1.** Single-world pools can offer two courses to the same world with the same wave kind; their labels then differ only by direction.
- **Log date after a reload.** Without the last round's report (after reloading a save) the log's date line reads "Departure".
- **Story beats before the heading.** A story beat on the first round of a leg still plays before the player chooses where to sail.
- **Hub art.** The hub (`src/render/hub/`, Tidehaven) is painted in layers that are still being finished. Preview it with `npx tsx scripts/export-hub.ts`.
- Window resize was not checked in browser QA. Saves are written at each plan or choice start, so a reload mid-fight resumes at that plan.
- The ambience has not been signed off by ear (`AMBIENT` in `src/audio/sounds.ts`). Units are generated pixel rigs without dedicated hit, death or cast animations.
- The main bundle is about 700 kB minified (225 kB gzipped); the chunk warning limit is raised to 900 kB in `vite.config.ts`.

## Next steps (priority order)

1. **Listening pass on the music and ambience.** The orchestral engine (`src/audio/music/`, tracks in `src/data/musicTracks.ts`) and the biome soundscape were written without a listening check: tune levels, envelopes and reverb by ear.
2. **Hand-drawn crew sprites for the cabin.** The hub's crew actors (`src/render/hub/actors/`) are primitive-built placeholders; replace them with sprite art at the same size (about 68 px).
3. **Make headings matter.** Let the bot try other headings in the balance simulator, then tune elite and uncharted courses.
4. **Balance after the story pass.** Six side stories per run lifted the bot win rate to 47.5% (top of the 30 to 50% band); trim the most generous outcomes.
5. **Rare side stories.** Letters in the Ice, the Coral Witch and Captain Hollow trigger in 5 to 13% of runs because their worlds are rare picks; add a rumour or heading that steers toward them.
6. **Real-GPU FPS measurement** with the new life layer, deck animation and cabin canvas, at Low / Medium / High and on Steam Deck.
7. **Gamepad.** A spatial navigator for the hex board.
8. **Hand-drawn art through the manifest** for unit sprite sheets (slicing loader in `render/pixel/spriteCache.ts`).
9. **Localization.** All text is in `src/i18n/en/`; add locale files with the same keys.

## License

Code is the project's own. Third-party libraries: PixiJS (MIT) and zod (MIT). See [assets/CREDITS.md](assets/CREDITS.md).
