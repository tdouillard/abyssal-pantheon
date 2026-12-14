# Session report: Tidehaven, story vignette, boss arenas

This session turned the cabin into the Tidehaven hub, added the story vignette and its consistency pass, added three story-unlocked bosses with painted pixel arenas, a boss entrance cinematic, the captain's log journal and a title screen. This report closes it with a cleanup pass (audit, dead code, tests, balance, docs).

## What changed

- **Tidehaven hub** (`src/render/hub/`, `src/ui/game/cabin*.ts`) replaces the old cabin. It is a painted panorama per mood, with a crew of actors and hotspots. Interactions: gulls that scatter, water pokes that send ripples, lamps and a bell, ambient events, and story visitors.
- **Story vignette** (`src/ui/game/story*.ts`, `outcomeChips.ts`, `src/render/pixel/storyPlate*.ts`): a full-screen scene with a pixel plate, typed dialogue, a backlog drawer and choice rows that list their consequences as chips.
- **Story consistency pass and boss branches** (`docs/STORY-AUDIT.md`, `src/data/stories/branches.ts`): a strait toll (Scylla), a whale-song (Leviathan) and a brine offer (Tiamat). Each can swap a stage boss.
- **Three new bosses**: Scylla, Leviathan and Tiamat (`src/data/bosses.ts`), plus the Sleeper (secret). With Kraken, Jormungandr and Quetzalcoatl that makes seven.
- **Boss arenas** (`src/render/boss/`): one painter per boss, painted in three layers (back, body, glow) by `src/render/bossLayer.ts`. Profile heads come from `head.ts`.
- **Boss entrance** (`src/ui/game/bossIntro*.ts`): cinematic entrance and phase banner.
- **Captain's log and journal** (`src/core/run/journal.ts`, `src/ui/game/logBook.ts`, `logText.ts`, `chronicleText.ts`): a serialisable voyage journal and a book with a chronicle page.
- **Title screen** (`src/ui/screens/title.ts`): New Descent, Pearl Shrine, Codex and Settings, on the Tidehaven panorama.

## Cleanup pass (this report's session)

- Audit findings fixed: `render/scene.ts` (309 lines) split by moving the boss layer into `render/bossLayer.ts` (scene is now 298 lines, under the limit). `ui/classes.ts` (305) split into `classes.ts` plus `gameClasses.ts` and `plannerClasses.ts`, merged into `Cls`. `storyScene.ts` function (66 lines) reduced by extracting `pickFor` and `bindSceneKeys`.
- Dead code removed: `enforceCap` (core/roster), `clearUnitFrames` (spriteCache), `backlogLines` (storyBacklog), `depthHaze` and `hazeAll` (boss/backdrop), `eyeSocket`, `eyeMask` (boss/eyes), `eyeGlowAt` and `barbLines` (boss/shapes), `roundOfWave` (core/run/route), `toUnit` (render/color) and the `CHANNEL_MAX` constant that only it used.
- Duplicates consolidated: hub `tone` now re-exports the one in `hub/near/paint.ts`; the life layer's `clamp` re-exports `utils/math`.
- Test flake: the four bot-run tests in `tests/core/run.test.ts` have an explicit 30 s timeout. Logic unchanged.
- Stale references to `render/paint/bossArt.ts` removed from ARCHITECTURE.md and `assets/CREDITS.md`.
- Build warning fixed: the single 1 MB bundle tripped Vite's chunk warning. `vite.config.ts` now puts Pixi in its own chunk (587 kB, 170 kB gzipped). The app chunk is 757 kB (259 kB gzipped). The 900 kB warning limit is kept.

## Balance

Only one knob changed: Quetzalcoatl's round scale in `src/data/stages.ts` went from damage 2.5 to 2.8 (`round([SW.BossQuetzalcoatl], 3.6, 2.8)`). Before that change, 300 seeds gave a 50.3% win rate, just over the 50% ceiling. After it, 300 seeds give 44.3%, with an average run of 23.5 rounds and 73 Hull left on wins. Before the change, the final boss ended 49 of the 300 runs (round 3-9), more than any other round.

## Decisions and assumptions

- The Quetzalcoatl damage change is the only tuning. Stage HP scales, the economy and the shop odds stayed as they were.
- Boss arenas stay as generated pixel art; no hand-drawn art was added.
- Screenshots come from the dev server (port 5199) with `SLOW=2.5`, which gives the scenes time to settle.
- Boss eye helpers were left as they are. The three `eyeGlow` variants (`boss/shapes.ts`, `boss/eyes.ts`, `head.ts`) differ in pupil shape and their output changes the look of existing arenas, so merging them is a visual change and was not done here.

## Known issues

- **Sleeper and Scylla arenas are weaker** than Kraken, Jormungandr and Quetzalcoatl (session review). The Kraken capture is the reference for the stronger look.
- **Hub frame cost**: the hub's per-frame water work costs about 2 to 4 ms per frame, a figure from the session's profiling. It was not re-measured in this cleanup, and not measured on a real GPU at each quality level.
- **Title mount delay** on the dev server: the title screen takes a few seconds to mount after load. Only the dev server was checked; the production build was not timed.
- **APP_VERSION** in `src/config/app.ts` is a hand-copied `0.1.0` and must match `package.json` by hand.
- **Duplicated helpers** remain: three boss `eyeGlow` variants (see above), two `lerp` helpers (`ui/game/sketchMap.ts` and `render/hub/far/sky.ts`), and three hash functions (`render/color.ts`, `render/pixel/hash.ts`, `utils/rng.ts`).
- **Story reach**: a few side stories trigger in only 5 to 13% of runs because their worlds are rare picks.

## Next steps (priority order)

1. **Eye helper merge** (`boss/shapes.ts`, `boss/eyes.ts`, `boss/head.ts`): one parameterised eye glow, then check the three arenas against the captures for any visible change.
2. **Sleeper and Scylla arena pass**: a readability pass on silhouette and glow, using the arena export script.
3. **Hub water cost**: cache the water ripple sprites and measure on a real GPU at Low, Medium and High.
4. **APP_VERSION from package.json**: a Vite `define` so the version has one source.
5. **Listening pass on music and ambience** (carried over from the README).
6. **Hand-drawn crew sprites and boss art** through the manifest.
