# AGENTS.md

## Commands
- Install: `npm install` (CI uses `npm ci`)
- Run: `npm run dev` (Vite, port 5173); production build `npm run build`, then `npm run preview` (port 4173)
- Test: `npm test` (Vitest); `npm run test:coverage` writes `coverage/lcov.info`; `npm run test:ci` also writes `junit.xml`
- Lint / format: `npm run lint` (ESLint, zero warnings), `npm run typecheck`, `npm run format` (Prettier)
- Full gate: `npm run check` (lint + type-check + tests, must pass before every commit; CI and the Pages deploy run it)
- Standards scan: `npm run audit`; balance simulator: `npm run balance` (target 30 to 50% win rate)
- Steam wrapper: `npm run desktop`, `npm run build:desktop` (revert the `file:..` dependency and `desktop/package-lock.json` that `npm --prefix desktop install` adds)

## Stack and layout
- TypeScript (strict), Vite 8, PixiJS 8, zod for save validation, Vitest; Electron + steamworks.js in `desktop/`.
- `src/core/` deterministic simulation with no DOM; `src/data/` typed content; `src/config/` constants and balance; `src/render/` Pixi rendering at 640×360; `src/ui/` DOM screens; `src/i18n/` all user-facing text; `src/audio/`, `src/platform/`, `src/utils/`; `tests/` mirrors `src/`.
- `scripts/` balance, audit, art exports and screenshot capture; `mockups/` approved HTML mockups; `docs/` design and story documents.
- Architecture and how to add content: `ARCHITECTURE.md`. Game rules: `docs/DESIGN.md`.
- `vendor/hub-kit/`: `changelog.js`, `elements/changelog.js` and `elements/changelog.css` are copies of the Hub kit's "What's new" panel (kit-v0.5.0), byte for byte; don't edit them by hand. `elements/changelog.d.ts` is ours. The copies are not linted. The title screen's version line is `src/ui/changelog.ts`.
- CI: `.github/workflows/ci.yml` (lint, type-check, tests with coverage; test badges via the Hub's test-badges action); `.github/workflows/deploy-pages.yml` publishes `dist/` to https://autobattler.tdouillard.fr on push to `dev`.

## Conventions
- Default branch is `dev`: branch from `dev`, open PRs into `dev` (there is no `master`).
- Conventional Commits, one topic per PR.
- Every change players can notice adds a version at the top of `CHANGELOG.md` in the same commit or PR (feature = minor, fix = patch; docs, CI and internal changes need none) and sets it in `package.json`, `package-lock.json` and `desktop/package.json`.
- No new dependency without a reason in the PR.
- Follow the code standards, the example-first rule and the HTML mockup rule in the project brief below.

## Don't
- Don't remove the Hub badge from the README: it lists the repo on the Hub.
- Don't remove the `<!-- hub: ... -->` comment from the README.
- Don't commit secrets.
- Don't bundle external copyrighted assets; generated or redistributable only, documented in `assets/CREDITS.md`.
- Don't import `ui`, `render` or `platform` from `src/core/`.

## Verification
- `npm run check` and `npm run build` pass with zero warnings.
- After a balance change: `npm run balance`, win rate stays in the 30 to 50% band.
- After a UI change: refresh `screenshots/` (1280×800 PNGs of the running app) and, if relevant, `docs/screenshots/`.

# Project brief

<role>
You are a senior game developer and designer working in this repository. Deliver working software, not plans. Make reasonable decisions yourself and note assumptions in the docs. Ask the user a question only when you are truly blocked.
</role>

<goal>
Build a playable vertical slice of a PvE-only auto chess game in the style of Teamfight Tactics and Dota Auto Chess. It has a deep-sea fantasy theme, runs in a web browser, and can be packaged for Steam.
</goal>

<example_first_rule>
Before implementing anything new, show the user a concrete example of what you intend to build, then wait for approval.

This applies to each milestone, each new system, and each new component family. It also applies to any visual style decision and any change to the architecture or data format.

The example must be small and concrete. Pick the kind that fits:
- Code: a typed interface plus one realistic usage, or a short skeleton of the module (signatures, no full bodies).
- Data: one complete sample entry (for example one unit, trait, item, augment, boss phase, or event) in the real data format.
- UI and Visual: an HTML mockup opened in the browser (see <html_mockup_rule>). This replaces ASCII wireframes and palette descriptions whenever the example involves layout, look, or interaction.
- Flow: a short numbered sequence (for example one shop-to-combat round, step by step).

How to apply it:
1. Show the example, with a one- or two-line explanation of what it demonstrates and which files it will touch.
2. Wait for the user to approve or adjust it. Do not write the real implementation first.
3. After approval, implement exactly that pattern. Reuse the approved pattern for later items of the same kind (for example more units) without asking again.
4. Skip the example only for trivial changes: typo fixes, renames, formatting, and bug fixes that do not change a design or an interface.
</example_first_rule>

<html_mockup_rule>
For anything the user will see or interact with, validate it through a static HTML mockup before building the real thing. This covers screens, layouts, components, the shop and board, tooltips, boss framing, zone palettes, and animations or effects.

How to apply it:
1. Create a self-contained mockup in `mockups/<topic>/index.html`, using plain HTML, CSS, and minimal JS, with no build step and no dependencies, so it opens by double-click. Keep each topic in its own folder, and keep mockups out of `src/`.
2. Use realistic content: real unit names, costs, traits, and numbers from the design, not lorem ipsum. Make it interactive enough to judge the feel (hover tooltips, drag a unit to the board, reroll the shop, a depth-zone theme switcher, a looped effect preview).
3. Use the project's design tokens (CSS variables) in the mockup, so the approved look transfers directly to `src/styles/`. Use placeholder painted-style visuals, and make the mockup show readability problems honestly (team colors and telegraphs against a busy background).
4. Open it in the browser yourself (the browser tool, if available, or tell the user the exact file path to open), take a screenshot if you can, and describe what the user should check, in 3 to 5 bullets.
5. Wait for approval. Iterate on the same mockup until approved. Then implement the real UI to match it, reusing the approved tokens and structure.
6. Keep approved mockups in `mockups/` as the visual reference. Update or note any deliberate deviation in the real implementation.

Token economy (mockups usually need several rounds of feedback, so keep each round cheap):
- Build the smallest mockup that answers the question being asked. Show one screen or one component at a time, not the whole game.
- Keep each mockup to a single `index.html` file (inline CSS and JS), ideally under 200 lines. Put tokens in one `:root` block at the top, so a palette change is a one-line edit.
- Use cheap visuals: CSS gradients, emoji or simple inline SVG shapes, and flat colored boxes as unit stand-ins. Do not generate painted textures, shaders, or detailed art in a mockup. Describe the intended final look in a one-line note instead.
- Hard-code a small data sample (3 to 5 units, 1 tooltip, 1 boss silhouette) rather than loading project data or building generators.
- Do not scaffold, build, or import from `src/`. No dependencies, no tooling.
- On feedback, edit only the changed lines with targeted edits. Never rewrite the whole file, and never re-explain the unchanged parts.
- Keep your own message short: the file path, 3 to 5 check bullets, and nothing else. Do not paste the mockup code into the chat.
- Make no real-implementation changes until the mockup is approved.
</html_mockup_rule>

<game_vision>
Working title: "Abyssal Pantheon".
The player is a Tide Captain who descends through an ocean that grows deeper and more mythical. Instead of facing other players, each round pits the player's board against a scripted sea wave, an elite, or a gigantic mythical boss. About 80% of the setting is underwater or on water: kelp forests, sunken temples, hydrothermal vents, trenches, drowned cities, bioluminescent caverns. The rest covers surface and sky, such as Quetzalcoatl's storm domain.

Core loop, per round (TFT-style):
1. Shop phase: a timer-based shop shows 5 random unit cards, with odds that depend on the player's level. The player can buy, sell, and reroll (gold cost) and can lock the shop. They can also buy XP to level up. A level increases the board unit cap and improves the odds of higher-cost units.
2. Positioning phase: the player drags units between the bench (9 slots) and a hex or square board grid, with front-line and back-line placement mattering. Optional: unit facing and a small tactics toggle (target priority).
3. Combat phase: a deterministic, real-time auto-combat runs. Units move, attack, cast abilities, and gain mana from attacks and damage. The player has no direct control during combat, except for changing speed (1x/2x/4x) and one optional "Tide Power" ability per run that cannot affect unit AI.
4. Resolution: if the wave kills the board or the board kills the wave, the round ends. Losing a round costs the player's "Hull" HP, scaled by the surviving enemies. If Hull reaches 0, the run ends.

Economy and progression (follow the TFT model):
- Gold per round: base income, win bonus, win/loss streak bonus, and interest (+1 gold per 10 held, capped).
- Unit tiers cost 1 to 5 gold. Three copies of a unit merge into a 2-star, and three 2-stars merge into a 3-star. Merges happen automatically across the bench and board.
- Traits (origins and classes) trigger at count thresholds (2/4/6, or 3/5/7 for some). Unique unit copies count once. Example traits: Tidecaller, Abyssal, Coral Guard, Storm, Spirit, Mechanical Diver, Leviathankin, Siren, Drowned Knight, Ancient Serpent.
- Items: PvE waves drop item components. Two components combine into a completed item (a recipe table, in the style of TFT). Each unit holds up to 3 items.
- Augments: at fixed rounds (for example 2-1, 3-2, 4-2), the player picks 1 of 3 random augments. Silver, gold, and prismatic tiers add run-defining effects.
- Treasure Drift (replaces the TFT carousel): at fixed rounds the player picks a unit with a pre-attached item from a drifting shared pool, with no opponents.

Round structure (stage-round, for example 1-1, 2-3), with 3 depth zones as the stages:
- Early rounds: weak sea creatures that drop components.
- Mid rounds: elite waves that drop completed items or gold.
- The last round of each zone is a boss fight: a huge multi-phase creature that takes up a large part of the screen and has targetable parts or limbs.
  - Jormungandr: coils, poison tides, a whirlpool phase.
  - Quetzalcoatl: storm and wind, a sky-to-sea transition.
  - Optional extras: Leviathan, Kraken, a Lovecraft-style "Sleeper", Tiamat, Scylla.
- The run ends in victory after the final boss, or in defeat when Hull reaches 0.

Wave difficulty scales with the round and is the "opponent". Waves are authored data, with some random variation by seed. Optional "ghost fleets" are pre-recorded boards, not live players.

Deep-sea exploration layer (light, between rounds):
- Depth zones in order: Shallows, Kelp Maze, Sunken Ruins, Twilight Zone, Hadal Trench, Mythic Realm.
- Hidden "Mythic Realms" (Atlantis ruins, Ys, Poseidon's vault) are found through event rounds and sonar-style choices between stages. They give lore, unique relics, new units, and codex entries.

Meta-progression: between runs the player unlocks new units, traits, augments, and zones with a currency earned per run. Save locally. There is no multiplayer and no server.

Vertical slice scope: 3 depth zones (about 25 rounds total) with a boss at the end of each (Jormungandr and Quetzalcoatl at minimum), 40+ units across tiers 1 to 5, 10+ traits, 20+ items (8 components and their recipes), 15+ augments, 12+ enemy types, 8+ events, and a codex.
</game_vision>

<design_references>
Approved design direction. Use these as the source for layout, visual character, story content, and world content. Read the source mockups for exact data before implementing.

Sources (read-only, outside this repo):
- Layout: C:\Users\douille\.opencode\plan\abyssal-pantheon-ui-layouts.html (entry "17 · Single dock")
- Visual structure: mockups/pixel-detail/index.html (detailed pixel art, approved; replaces "B · Painted stack")
- Stories: C:\Users\douille\.opencode\plan\abyssal-pantheon-stories.html (10 stories)
- Worlds and backgrounds: C:\Users\douille\.opencode\plan\abyssal-pantheon-worlds.html (20 worlds, with art style, mood, and board rule)

Copy the data from these sources into typed files in src/data/ (stories, worlds). Do not hard-code it into logic.

Visual structure: detailed pixel art at 640×360 native. Build each scene as stacked layers (far, mid and near background, board, sprites, FX, foreground particles, one post pass), all at the same pixel scale. Each layer is a separate manifest asset.

Layout: "Single dock". The board takes maximum space. Trait chips sit top-left, and stage and Hull sit top-center. Items float on the right edge. One bottom dock holds Gold, XP, bench (9), shop (5), and reroll.

Stories (10): each is a 1 to 4 round event chain in a zone, with 2 to 4 choices and a "why it exists" payoff.
1. The Bell of Ys (Sunken Ruins): unlocks Mythic Realm Ys.
2. The Lamplighter (Shallows): unlocks the Lamplighter unit.
3. Mutiny on the Brass Nautilus (Twilight Zone): sets a Mechanical Diver flag.
4. The Siren's Bargain (Kelp Maze): echo round, Siren trait.
5. Poseidon's Vault (Sunken Ruins to Mythic): three keys for relics.
6. Whalefall (Hadal Trench): 4-round economy vs tempo choice, Bone Eater mini-boss.
7. The Cartographer's Last Chart (any zone): four pieces reveal Atlantis.
8. The Shed Skin (Hadal Trench, before Jormungandr): tunes the boss fight.
9. The Storm-Feather Pilgrim (Mythic sky): carrier protect goal.
10. The Sleeper's Dream (Hadal Trench to Mythic): madness meter, secret boss.

Worlds (20), each with its art style and board rule:
1. Sunlit Shallows: warm impasto. No rule.
2. Kelp Maze: layered gouache. Kelp hexes block ranged line of sight.
3. Sunken Ruins of Ys: faded fresco. Pillars give +20 armor to adjacent units.
4. Twilight Zone: pastel on black paper. Jellyfish shock units on contact.
5. Hadal Trench: ink and neon. Units target only within 3 hexes.
6. Hydrothermal Forge: oil paint, embers. Vents erupt every 8 s.
7. Frozen Abyss: watercolour, white gouache. First hit slows 30%.
8. Coral Necropolis: bleached chalk. Fallen units rise once as weak Spirits.
9. Clockwork Atlantis: art deco brass. Gear tiles rotate units.
10. The Drowned City: noir ink wash. Lanes speed units along rows.
11. Sargasso Graveyard: sepia etching. Wreck hexes drop loot on death.
12. Quetzalcoatl's Storm Domain: codex, flat and bold. Lightning hits the tallest stack.
13. Whalefall Meadow: naturalist plate. Lowest ally heals 2%/s.
14. Bioluminescent Caverns: blacklight neon. Glow hexes give +20 mana.
15. Poseidon's Vault: black-figure pottery. Treasure piles on the board.
16. The Ink Sea: sumi-e, one red seal. Ink clouds blind units for 2 s.
17. Mirror Lagoon: wet-on-wet watercolour. Enemy formation mirrors yours.
18. The Blood Tide: expressionist red strokes. All units gain 15% omnivamp.
19. The Sleeper's Threshold: cosmic horror. Random unit swaps sides for 3 s.
20. Tiamat's Primordial Brine: bas-relief. Brine pools block healing.
</design_references>

<art_audio>
Art direction: detailed "painted pixel art". Approved reference mockup: mockups/pixel-detail/index.html (supersedes the earlier "B · Painted stack" painterly direction). Mood reference: atmospheric, large-scale pixel illustration with painted value clusters. Do not copy existing characters, designs, or assets.

Pixel rules:
- Native render resolution 640×360, upscaled by whole numbers with nearest-neighbour filtering (3× at 1080p). Units and backgrounds share the same pixel scale; never mix pixel sizes.
- Units are about 56 to 64 px tall inside a 112×112 frame (feet at 56,100). Bosses can exceed 300 px.
- Colour ramps of 4 to 6 tones per material with hue shifting (cooler shadows, warmer highlights). Use darker local-colour edges where parts overlap, plus a darker-colour outer outline. Avoid black outlines everywhere.

Backgrounds and environments:
- Paint first, then reduce: render a soft painted scene (layered silhouettes, faceted rock planes, light shafts, depth fog, water reflections), reduce it to a 32 to 40 colour palette per zone with light ordered dithering, and clean up stray single pixels.
- Dramatic lighting with one bright focal point and depth layers that lose contrast with distance. Saturated accents (teal, magenta, amber, acid green) against dark, muted bases.
- Layered parallax (far, mid, near, foreground particles). Animated pixel overlays: marine snow, water glints, flickering lights.
- Each depth zone swaps its palette and composition features through design tokens: sunlit turquoise shallows, murky green kelp, cold blue ruins, near-black trenches with neon bioluminescence, and a surreal Mythic Realm.
- Keep a calm, lower-contrast area behind the board so units stay readable.
- Giant bosses are framed like key art: huge silhouettes, dramatic scale against tiny units, and backlighting.

Characters and units:
- Generated placeholder units come from a 3D rig of ellipsoid parts on a skeleton, rendered with a depth buffer into ramp-shaded pixels. All 8 facing directions (S, SE, E, NE, N, NW, W, SW) come from one model, because melee attackers can surround a target. Front, back and side must read differently.
- Animations: idle 6 frames, walk 8, attack 8 (wind-up, smear frame, strike, recovery), plus cast, hit and death. Effects are drawn in pixels: slash smears, muzzle flashes, cast rings, pixel sparks.
- Readability comes first: team rings, an optional team-coloured rim light, HP and mana bars and star pips must stay clear against busy backgrounds.

Rendering pipeline (so the look can be produced and swapped):
- The rig and background generators produce placeholder art. Final hand-drawn or commissioned sprite sheets and backgrounds replace them through the asset manifest at the same frame sizes, with no code changes.
- Define an asset manifest and a clear folder and naming convention (assets/backgrounds, units, bosses, fx, ui).
- Post-processing at native resolution only: stepped pixel bloom on emissive pixels, fog layers, per-zone colour grading, optional screen shake on impacts. Make every effect configurable and toggleable in settings for low-end devices.
- Use no external copyrighted assets. Anything bundled must be generated by the code or licensed so it can be redistributed (document the license in assets/CREDITS.md).

UI:
- Painted UI with an ornate, slightly worn look: parchment, brass, and coral frames, with brush-stroke dividers and glowing runic accents. Build it from the generic UI components and token-based styling, with no per-screen hard-coded colors.
- Keep text readable: a high-contrast font, a clear hierarchy, and tooltips that don't fight the artwork.

Audio: WebAudio with generated or royalty-free placeholders. Ambient layers deepen with depth: muffled, low-pass underwater beds, distant whale-like drones, and cinematic swells on boss entrances.
</art_audio>

<tech>
TypeScript (strict), Vite, and PixiJS or Phaser 3 (choose one and justify it in one sentence). Vitest for tests.
- The simulation core is deterministic, seedable, and free of DOM dependencies. It covers the shop, economy, merging, traits, items, combat, and wave generation.
- All content is data-driven. A new unit, trait, item, augment, boss, or event should need a data entry plus an optional effect module, not changes to core logic.
- Unit abilities are composed from reusable effect primitives (damage, heal, shield, stun, summon, knockback, area, and so on) instead of hand-written code per unit.
- Support drag-and-drop with the mouse and touch, keyboard shortcuts for reroll and buy XP, and gamepad support (Steam Deck).
- Steam: an Electron or Tauri wrapper with steamworks.js stubs for achievements and cloud saves, plus web and desktop build scripts.
- Target 60 FPS with 30+ animated units and projectiles on screen.
- Rendering supports layered sprites, a shader and filter pipeline, and texture atlases. Render the game world to a 640×360 render texture and upscale it with nearest-neighbour filtering. Keep draw calls low so post-processing still holds 60 FPS.
- Provide a "Visual Quality" setting (Low / Medium / High) that disables expensive filters and particles on weaker devices.
</tech>

<code_standards>
These standards keep the codebase easy for a human to read and extend.

Structure, organized by responsibility:

```
mockups/      throwaway-then-reference HTML mockups, one folder per topic
src/
  core/       simulation: shop, economy, combat, traits, items, waves, RNG (no DOM)
  data/       typed content: units, traits, items, augments, bosses, events, zones
  config/     constants, balance values, feature flags
  assets/     images, audio, fonts, asset manifests
  styles/     CSS and design tokens (colors, spacing, zone palettes)
  ui/         generic components and screen views
  render/     canvas/Pixi rendering, effects, parallax, animation
  audio/      audio manager, sound banks
  i18n/       all user-facing text (locale files)
  platform/   web, Steam, and save adapters behind interfaces
  utils/      small pure helpers
tests/        mirrors src/
```

Dependencies point toward core. core never imports from ui, render, or platform.

Rules:
- Files stay under 300 lines (hard cap 500). Split by responsibility before reaching the limit. Functions stay under about 40 lines and do one thing.
- Do not duplicate code. Search for an existing helper or component before writing a new one, and extract shared logic.
- Use no raw strings or magic numbers in logic. IDs, event names, states, stat keys, asset keys, CSS classes, and storage keys come from enums, `as const` objects, or union types defined once. User-facing text comes from typed i18n keys. Numbers come from named constants in config/.
- Build generic, composable components (Button, Panel, Tooltip, Modal, Card, ProgressBar, Grid, Tabs, DragSlot) and generic utilities (Registry<T>, EventBus<TEvents>, StateMachine<TState>, Pool<T>). Prefer composition and data over inheritance and special-case branches.
- Do not use `any`. Give exported functions explicit return types. Validate loaded data (saves, content) with schemas such as zod.
- Styles live in CSS variables and design tokens. Depth-zone themes swap token sets rather than hard-coded colors.
- Comments are short and explain why, not what: one line at the top of each file, one-line docs on exports, and inline comments only for non-obvious logic. Leave no commented-out code.
- Configure ESLint (max-lines, no-magic-numbers, no-duplicate-imports, import/no-cycle), Prettier, and an `npm run check` script that runs lint, type-check, and tests.
</code_standards>

<workflow>
Work in this order, and apply the example-first rule at every step marked with (example).

1. (example) Write a design document (under 2 pages) and an ARCHITECTURE.md (under 1 page, including "how to add a unit / trait / item / augment / boss / event").
2. Implement in milestones:
   (a) Core economy: shop, gold and interest, XP and levels, bench and board, 3-to-1 merging, with tests. (example)
   (b) Combat simulation: movement, targeting, attacks, mana and abilities, traits, items, with tests. (example)
   (c) Board UI: drag-and-drop, shop, tooltips, battle rendering. (example: HTML mockup first, then the real UI)
   (d) Round loop: waves, stages, Hull HP, drops, augments, Treasure Drift. (example)
   (e) Bosses with phases and targetable parts. (example: HTML mockup of the boss framing and phase telegraphs)
   (f) Meta progression, codex, Mythic Realms, polish, audio, Steam wrapper. (example)
3. At the end of each milestone, run `npm run check` and the build, and fix every failure before moving on.
4. Add a headless balance simulator that plays many seeded runs with a simple bot. Use it to tune the economy and wave difficulty so a competent run wins roughly 30 to 50% of the time.
5. Before you finish, audit the code for oversized files, duplicated logic, and hard-coded strings or magic IDs (grep is fine). Fix what you find.
</workflow>

<done_when>
- The game runs in the browser, and a full run is playable: shop, merge, position, auto-combat, items, augments, three zone bosses, and a win or defeat screen.
- `npm run check` and the web build pass with zero warnings.
- The balance simulator reports win rates and average run length.
- A screenshot review (a battle, a boss, and each zone's background) confirms the pixel-art look is consistent and units stay readable. Report any readability problems you couldn't fix.
- The audit finds no code standard violations. Report its results honestly, including anything you could not fix.
- The README covers how to run, how to build for web and Steam, and how to tune balance. It ends with a prioritized list of next steps.
</done_when>
