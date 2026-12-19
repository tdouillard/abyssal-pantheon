# Abyssal Pantheon

[![Hub](https://img.shields.io/badge/listed%20on-Hub-5b6cff)](https://hub.tdouillard.fr/)

A PvE-only deep-sea auto chess game in the style of Teamfight Tactics and Dota Auto Chess, with a voyage layer on top. You are a Tide Captain sailing down through three depth zones. Between fights you walk the harbour town of Tidehaven, write the captain's log and choose where to steer. Each landfall pits your crew against a sea wave, an elite or a mythical boss. It runs in the browser and can be packaged for Steam.

Live build: https://autobattler.tdouillard.fr

## How a round plays

1. **Tidehaven.** After every fight the camera pulls back into the harbour town on a titan turtle's back. Your crew stand on the quay, and the moored ship takes you to the deck. The next fight site is still unknown.
2. **Captain's log.** The book on the desk holds an entry about the last fight, a chronicle of the voyage and a hand-drawn chart. At the start of each 2-round leg it offers up to three headings: a direction toward a world, described only by crew rumours. A Spirit unit on your board acts as lookout and turns rumours into clear hints.
3. **On deck.** Look through the window to manage your crew: shop, reroll, buy XP, merge 3 copies into stars, equip items and place units on the hex grid chalked on the deck.
4. **Landfall and fight.** Fight swaps the deck for the real world, with its board rule, palette and enemies. Boss rounds open with an entrance cinematic and a phase banner. Then a deterministic auto-battle plays out. Losing costs Hull. Hull at 0 ends the run.

Augments, Treasure Drift, story beats and the boss fights punctuate the 25 rounds. Full rules: [docs/DESIGN.md](docs/DESIGN.md).

## What is in the slice

- **Tidehaven hub.** A painted panorama per mood, with a crew on the quay and hotspots for the ship, the hall, the bell and the statues. Things react when you touch them: gulls scatter, the water ripples where you poke it, lamps flicker, the bell rings, ambient events pass by, and story visitors come ashore.
- **Story vignette.** Ten stories, each a 1 to 4 round chain in a zone, play as a full-screen scene with a pixel plate, typed dialogue and a backlog. Each choice lists its consequences as chips (gold, Hull, unlocks, flags).
- **Boss branches.** Three stories unlock alternate bosses that swap a stage boss: a strait toll (Scylla), a whale-song (Leviathan) and a brine offer (Tiamat). The branches live in `src/data/stories/branches.ts`, and the consistency pass is in [docs/STORY-AUDIT.md](docs/STORY-AUDIT.md).
- **Seven bosses.** The zone bosses are Kraken, Jormungandr and Quetzalcoatl. The Sleeper is a secret boss from its story. Scylla, Leviathan and Tiamat are the story-unlocked alternates. Each has a painted arena in three layers (back, body and glow) and a multi-phase fight with targetable parts.
- **Boss entrance.** A cinematic entrance, then a phase banner as each phase begins.
- **Captain's log.** A book with the last entry, a chronicle of chapters, tales, bosses, relics and the voyage, and a sketch chart for picking a heading. The voyage journal records rounds and story beats as it goes.
- **Title screen.** New Descent, Pearl Shrine, Codex and Settings, over the Tidehaven panorama.

## Screenshots

Current build (1280×720, captured from the dev server):

| | |
|---|---|
| ![Title screen over Tidehaven](docs/screenshots/title.png) | ![Tidehaven at dusk, with the crew on the quay and the moored ship](docs/screenshots/hub-dusk.png) |
| The title screen, with New Descent, Pearl Shrine, Codex and Settings. | The hub at dusk: the crew on the quay and the moored ship. |
| ![A story vignette: Wick, the Lamplighter, with lendable choices and their consequence chips](docs/screenshots/story-vignette.png) | ![The Kraken boss arena, with its phase bar and the crew fighting under the tentacles](docs/screenshots/boss-kraken-arena.png) |
| A story vignette. Each choice lists its gold, flags and unlocks before you pick it. | The Kraken, the first zone boss, in its painted arena (phase 1, Ink Tide). |
| ![The captain's chronicle, with chapters, tales, bosses and a day-by-day voyage strip](docs/screenshots/log-chronicle.png) | |
| The chronicle page of the captain's log: chapters, tales, bosses and the voyage so far. | |

Earlier captures, for comparison:

| | |
|---|---|
| ![The cabin, with the crew on deck seen through the window](docs/screenshots/voyage-cabin.png) | ![The captain's log, with a heading picked on the sketch chart](docs/screenshots/voyage-log.png) |
| ![Managing the board on the ship deck](docs/screenshots/voyage-deck.png) | ![Landfall reveals the world before the fight](docs/screenshots/voyage-landfall.png) |
| ![Live combat](docs/screenshots/battle-mid.png) | ![Jormungandr boss fight](docs/screenshots/boss-jormungandr-fight.png) |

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
| Story scene: 1 to 9, arrows, Space | Pick a choice, move focus, finish the line. L opens the backlog. |
| Gamepad (Steam Deck) | Stick or D-pad moves focus, A selects, B cancels, X rerolls, Y buys XP, LB locks, RB changes speed, Start fights, Select uses Tide Power. The hub's hotspots, log and back button are focusable. |

Settings hold the plan timer, visual quality (Low / Medium / High), separate toggles for post-processing, particles and impact flashes, four audio volumes, and skip-text-animation. Combat feel (shake, hit-stop) is tuned in `src/config/feel.ts`.

## Project layout

```
src/core/     simulation, no DOM: shop, economy, combat, traits, items, run flow, journal, headings (route choice), RNG
src/data/     typed content: units, traits, items, augments, bosses, stages, stories (and branches), worlds
src/config/   balance, combat, deck art and settings constants
src/i18n/     all user-facing text
src/render/   Pixi rendering at 640x360 native; pixel-art generators (render/pixel), the Tidehaven hub (render/hub),
              boss arenas (render/boss) and their layer (bossLayer.ts), deck mode, FX, post-processing
src/ui/       DOM screens and components: title, game screen, cabin, captain's log, story scene, boss intro, HUD, dock
src/audio/    procedural ambience and sound effects
src/platform/ saves (zod-validated) and platform adapters (web, Steam)
scripts/      balance simulator, standards audit, art and hub and boss exports, screenshot capture
mockups/      approved HTML mockups used as visual references
desktop/      Electron wrapper for Steam
tests/        mirrors src/
```

Code architecture, the hub and boss module maps, and how to add a unit, trait, item, augment, boss or story: [ARCHITECTURE.md](ARCHITECTURE.md). This session's report: [docs/SESSION-REPORT.md](docs/SESSION-REPORT.md). Story spine: [docs/STORY-SPINE.md](docs/STORY-SPINE.md). Continuing the story and adventure layer: [docs/STORY-HANDOFF.md](docs/STORY-HANDOFF.md). Art QA: [docs/ART-REPORT.md](docs/ART-REPORT.md). Agent instructions: [AGENTS.md](AGENTS.md).

## Balance tuning

```bash
npm run balance            # seeded bot runs (200 seeds); prints win rate, average length, where runs end
npx tsx scripts/balance.ts 300     # a larger sample, same output
```

The target is a 30 to 50% win rate. The current result over 300 seeds is **44.3%**, with an average run of 23.5 rounds and 73 Hull left on wins. The default 200-seed run gives 44.0%. The bot always holds the planned course (heading option 0). Change one knob at a time, then rerun.

The last change was one value: Quetzalcoatl's round scale in `src/data/stages.ts` went from damage 2.5 to 2.8. Before it, 300 seeds gave 50.3%, just over the ceiling.

| Knob | Where | Effect |
|---|---|---|
| Enemy HP and damage per round | `hpScale`, `damageScale` in `src/data/stages.ts` | Wave difficulty |
| Boss waves | `src/data/bosses.ts`, `src/data/waves.ts` | Boss strength and phases |
| Income, interest, rerolls, XP | `ECONOMY` in `src/config/balance.ts` | Economy pace |
| Shop odds per level | `SHOP_ODDS`, `POOL_COPIES` in `src/config/balance.ts` | What the shop offers |
| Hull loss | `HULL_DAMAGE` in `src/config/balance.ts` | How forgiving a lost round is |
| Leg length, number of headings, uncharted chance | `HEADING` in `src/config/balance.ts` | How often and how widely the player steers |
| Journal length | `JOURNAL` in `src/config/balance.ts` | How much the captain's log remembers |
| Combat tuning | `src/config/combat.ts` | Tick rate, ranges, mana |

## Development tools

```bash
npm test                              # tests only
npm run audit                         # standards scan: file and function size, raw classes, untranslated text
npx tsx scripts/export-hub.ts         # hub previews, one per mood plus hover and reaction states, to out/hub/*.png
npx tsx scripts/export-boss.ts        # every boss arena (back, body and glow composited) to out/boss/<id>.png (needs Chrome)
npm run art:report                    # export generated art and write docs/ART-REPORT.md (needs Python 3.10+ with Pillow; set ART_PYTHON if needed)
```

`npm test` checks every backdrop and boss against the art budgets only when `out/art/stats.json` exists (`npm run art:export`, needs Edge or Chrome). Without it those tests are skipped, not failed. The run tests that play bot runs have a 30 s timeout, since a bot run takes about 1.5 s.

Screenshots: the capture scripts drive the running dev server with headless Chrome over the DevTools protocol. Start `npm run dev` (port 5199 is used here), then:

```bash
npx tsx scripts/capture-shots/states.ts out/st-docs          # saved-run states (battle, boss0..2, wick, recap, voyage)
URL=http://localhost:5199/ SLOW=2.5 CDP_PORT=9571 node scripts/capture-shots/voyage.mjs out/st-docs/boss0.json out/shots/boss
URL=http://localhost:5199/ node scripts/capture-shots/storyVignette.mjs out/st-docs/wick.json out/shots/story
CDP_PORT=9563 node scripts/capture-shots/logPages.mjs out/st-docs/voyage.json out/shots/log
```

`voyage.mjs` walks cabin, log, heading, deck, landfall and fight. `boss0.json` is the Kraken at round 7. Pick the best frames and copy them into `docs/screenshots/`.

## Deploy

**Web (GitHub Pages).** Every push to `master` runs `.github/workflows/deploy-pages.yml`: `npm ci`, `npm run check`, `npm run build`, then publishes `dist/` to https://autobattler.tdouillard.fr. `public/CNAME` holds the domain (a CNAME to `tdouillard.github.io`). One-time setup: Settings → Pages → Source "GitHub Actions", set the custom domain, enable "Enforce HTTPS".

**Steam (Electron).** The wrapper in `desktop/` loads `dist/` and talks to Steam through steamworks.js.

```bash
npm run desktop          # build, install desktop/ dependencies, and launch
npm run build:desktop    # build and package with electron-builder into desktop/out/
```

Before release: replace the placeholder App ID `480` in `desktop/main.cjs`, create achievements in Steamworks matching `Achievement` in `src/platform/platform.ts`, and confirm the installed steamworks.js API (`achievement.activate`, `cloud.writeFile`). Without Steam running the game still works; achievements and cloud saves become no-ops.

## License

Code is the project's own. Third-party libraries: PixiJS (MIT) and zod (MIT). See [assets/CREDITS.md](assets/CREDITS.md).

## Known issues

- **Sleeper and Scylla arenas are weaker** than the other boss arenas. The Kraken is the reference.
- **Hub water cost.** The hub's per-frame water work costs about 2 to 4 ms. Not yet measured on a real GPU at each quality level.
- **Title mount delay** on the dev server: the title takes a few seconds to mount after load. The production build was not timed.
- **APP_VERSION** in `src/config/app.ts` is a hand-copied `0.1.0` and must match `package.json` by hand.
- **Duplicated boss eye helpers.** Three `eyeGlow` variants (`boss/shapes.ts`, `boss/eyes.ts`, `boss/head.ts`) differ in pupil shape; merging them changes the look, so it is left for a deliberate pass.
- **Similar headings in zone 1.** Single-world pools can offer two courses to the same world with the same wave kind; their labels then differ only by direction.
- **Log date after a reload.** Without the last round's report (after reloading a save) the log's date line reads "Departure".
- **Story beats before the heading.** A story beat on the first round of a leg still plays before the player chooses where to sail.
- **Rare side stories.** Letters in the Ice, the Coral Witch and Captain Hollow trigger in 5 to 13% of runs because their worlds are rare picks.
- Window resize was not checked in browser QA. Saves are written at each plan or choice start, so a reload mid-fight resumes at that plan.
- The ambience has not been signed off by ear (`AMBIENT` in `src/audio/sounds.ts`). Units are generated pixel rigs without dedicated hit, death or cast animations.
- The bundle is split: `pixi` (587 kB, 170 kB gzipped) and the app (757 kB, 259 kB gzipped). The split is set in `vite.config.ts`, which keeps the build free of chunk warnings.

## Next steps (priority order)

1. **Merge the boss eye helpers** into one parameterised glow, then compare the three existing arenas against their captures for visible change.
2. **Sleeper and Scylla arena pass.** Bring them up to the Kraken and Jormungandr standard, using the boss export script.
3. **Real-GPU FPS and hub water cost** with the new life layer, deck animation, boss arenas and hub water, at Low / Medium / High and on Steam Deck.
4. **Listening pass on the music and ambience.** The orchestral engine (`src/audio/music/`, tracks in `src/data/musicTracks.ts`) and the biome soundscape were written without a listening check: tune levels, envelopes and reverb by ear.
5. **Hand-drawn crew sprites for the hub.** The hub's crew actors (`src/render/hub/actors/`) are primitive-built placeholders; replace them with sprite art at the same size (about 68 px).
6. **Make headings matter.** Let the bot try other headings in the balance simulator, then tune elite and uncharted courses.
7. **Balance after the story pass.** Re-check the win rate after any story or boss change; the band is 30 to 50%.
8. **Rare side stories.** Add a rumour or heading that steers toward the Ice, the Coral Witch and Captain Hollow.
9. **APP_VERSION from package.json**, with a Vite `define`, so the version has one source.
10. **Gamepad.** A spatial navigator for the hex board.
11. **Hand-drawn art through the manifest** for unit and boss sprite sheets (slicing loader in `render/pixel/spriteCache.ts`).
12. **Localization.** All text is in `src/i18n/en/`; add locale files with the same keys.
