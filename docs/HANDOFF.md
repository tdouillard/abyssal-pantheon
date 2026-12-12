# Abyssal Pantheon: handoff for the remaining work

> **Historical.** This describes the project before its first commit. For current work on the story and adventure layer, read [STORY-HANDOFF.md](STORY-HANDOFF.md).

Read `AGENTS.md` first. The user waived the example-first and mockup approval steps ("start implementation without verifying anything with me"). Make decisions yourself and record them in `docs/DESIGN.md`.

## 1. Current state

Everything below exists, type-checks (`npx tsc --noEmit`), lints (`npx eslint . --max-warnings 0`) and passes its tests (`npx vitest run`, 59 tests). Nothing is committed yet (fresh `git init`, no commits).

| Area | Files | Status |
|---|---|---|
| Utils | `src/utils/` (rng, registry, eventBus, stateMachine, pool, hex) | done |
| Config | `src/config/balance.ts`, `combat.ts`, `settings.ts` | done, balance tuned |
| Content schema | `src/core/content/*` | done |
| Core sim | `src/core/{economy,shop,roster,items,traits,meta,bot}.ts`, `src/core/combat/*`, `src/core/run/*` | done |
| Data | `src/data/*` (44 shop units, 16 enemies, 10 boss parts, 4 summons, 10 traits, 47 items, 28 augments/relics, 20 worlds, waves, 4 bosses, 3 stages, 10 stories, unlocks, zod validation in `validate.ts`, bundle in `content.ts`) | done |
| i18n | `src/i18n/index.ts` (`t()` typed, `text.*` helpers), `src/i18n/en/*` | done |
| Render (Pixi v8) | `src/render/*` (scene, layout, postfx shader, backdrop/unit/boss/fx painters, unit view, board view, battle view, particles, textures) | working in the browser |
| Audio | `src/audio/{audio,sounds}.ts` | just rewritten after the user said the ambience was "atrocious" (soft pad, seamless rumble, rare whale calls). **Needs a listening check.** |
| Platform | `src/platform/{save,schemas,platform}.ts` | done |
| UI | `src/ui/*` (app, context, classes, dom, input, describe, components/, game/, screens/) and `src/styles/*.css` | working: title, new run, buy, drag to board, fight |
| Tests | `tests/**` | 59 pass |
| Scripts | `scripts/balance.ts` (works), `scripts/debug-round.ts` (temporary dev helper) | |

Balance today: `npx tsx scripts/balance.ts 200` gives a 38.5% win rate (target 30 to 50%), with an average of about 22.5 rounds.

**Not done yet:** the Electron wrapper (`desktop/`), the docs (`docs/DESIGN.md`, `ARCHITECTURE.md`, `README.md`, `assets/CREDITS.md`, `mockups/README.md`), `scripts/audit.ts`, the full browser playthrough QA, the screenshot review, `npm run build`, and the final audit.

## 2. Rules (from AGENTS.md, enforced by lint)

- TypeScript strict, no `any`. Exported functions need explicit return types. Use `import type` for type-only imports.
- Files under 300 lines (blank lines and comments excluded). Functions around 40 lines or less.
- No magic numbers in `src/core`, `src/ui`, `src/platform`, `src/utils` or `src/app`: put named constants at the top of the file or in `src/config/`. (`src/data`, `src/config`, `src/render`, `src/audio` and `tests` are exempt.)
- No raw strings in logic:
  - CSS classes come from `Cls` in `src/ui/classes.ts`.
  - User text comes from `t('key')` (add keys to `src/i18n/en/ui.ts`) or the `text.*` helpers.
  - Content ids come from `src/data/ids.ts`.
- Core (`src/core`) must never import from `ui`, `render`, `platform` or `data`.
- One-line comment at the top of each file, one-line docs on exports, no commented-out code.
- Edit with targeted edits. Never rewrite large files wholesale.
- After every task, run: `npx tsc --noEmit && npx eslint . --max-warnings 0 && npx vitest run`.

## 3. Remaining tasks, in order

### Task A: verify the in-progress fixes (small)

The last edits were never checked in the browser. These were:

- `src/render/paint/unitShapes.ts`: `modelTop` is now per body shape, so bars sit just above each unit.
- `src/render/unitView.ts`: slimmer bars, star pip anchored to the sprite height.
- Shop-card ellipsis CSS in `src/styles/game.css`.
- aria-labels on board cells, bench slots and shop cards.

Steps:

1. Run `npm run dev` (Vite, port 5173). A dev server may already be running from the previous session.
2. Open http://localhost:5173 and click **New Descent**.
3. Buy a unit (click a shop card), drag it from the bench onto a board hex, then click **Fight!**.
4. Check all of these:
   - HP bars sit just above heads.
   - Shop cards fit inside the dock.
   - There are no console warnings.
5. Change the speed to 4x and let the round finish. Confirm that:
   - the result banner appears;
   - the next round starts;
   - the augment modal opens at round 1-4 (index 3);
   - Treasure Drift opens at round 1-6.

### Task B: full-run QA in the browser (medium)

Play, or script with synthetic pointer events, at least through the first boss (Kraken, round 1-8). Verify and fix:

- Choice modals (augment, drift, story, carrier) close after a pick and the plan phase continues.
- Items: drag an item from the right rail onto a unit. Two components must combine.
- Selling: dragging a unit over the shop area shows the red sell zone, and dropping it there sells the unit.
- Keyboard shortcuts work: D, F, L, Space, E, S, T, 1 to 5, Esc.
- Plan timer: auto-fight at 0. It can be disabled in Settings.
- The boss round shows:
  - the boss key-art silhouette;
  - a boss banner;
  - phase pips;
  - red telegraph hexes before hazards strike.
- Reloading the page mid-run: **Continue Run** on the title screen resumes from the saved plan phase.
- The end screen shows pearls. The Pearl Shrine can buy unlocks. The codex fills with seen units and worlds.
- Settings: switching Quality between Low, Medium and High re-renders with no errors. Post-processing and particle toggles work.
- Window resize: the board, cells and HUD realign.

Known gaps to fix if they show up:

- `BattleView.relayout()` does not reposition plan units. `GameScreen.sync()` calls `showPlan` afterwards, which should cover it.
- Resized backdrops are stretched rather than repainted. Acceptable.

### Task C: audio listening check (small)

Ask the user to confirm the new ambience is acceptable. If it still bothers them:

- Lower `AMBIENT.padGain` and `AMBIENT.rumbleGain` in `src/audio/sounds.ts`, or the `musicVolume` default in `src/config/settings.ts`.
- Do not reintroduce sawtooth voices or looped buffers without a crossfade.

### Task D: Steam desktop wrapper (medium)

Create `desktop/` (it is excluded from lint and tsconfig). Do not run `npm install` inside it. Document the steps instead.

- `desktop/package.json`: name `abyssal-pantheon-desktop`, `main: main.cjs`.
  - Scripts: `start: electron .`, `dist: electron-builder`.
  - devDependencies: `electron`, `electron-builder`. Dependency: `steamworks.js`.
  - electron-builder config: `files` includes `../dist/**` copied as `app/`, plus targets for win, linux and mac.
- `desktop/main.cjs`:
  - Creates a 1600×900 `BrowserWindow` with `contextIsolation: true` and `preload: preload.cjs`.
  - Loads `../dist/index.html` (or `app/index.html` when packaged).
  - Wraps `require('steamworks.js').init(APP_ID)` in try/catch. Use App ID 480 (Spacewar) as the placeholder and note it.
  - Handles IPC channels `steam:achievement`, `steam:cloudWrite` and `app:quit`. If Steam is unavailable, they become no-ops.
- `desktop/preload.cjs`: `contextBridge.exposeInMainWorld('abyssalSteam', { activateAchievement, cloudWrite, quit })`, each calling `ipcRenderer.invoke`. This matches the `SteamBridge` interface in `src/platform/platform.ts`.
- `vite.config.ts` already uses `base: './'`. The `package.json` scripts `desktop` and `build:desktop` already exist.

### Task E: docs (medium)

Each doc must follow its stated length limit.

- **`docs/DESIGN.md`** (under 2 pages): vision, round loop, economy numbers (link to `src/config/balance.ts`), stage and round table (25 rounds; augments at index 3, 9, 17; drift at 5 and 12; bosses at 7, 15, 24), traits, items, augments, worlds and board rules, bosses, stories, meta progression. Also list these assumptions:
  - Enemy waves are hidden during planning unless revealed (bosses are always shown).
  - The Lamplighter story's first beat is narrative-only.
  - Tide Power heals allies 25% and stuns enemies, once per run.
  - Bloom is faked with additive glows instead of a separate pass.
  - eslint is pinned to v9.
  - `no-magic-numbers` is not applied to data, config, render or audio.
- **`ARCHITECTURE.md`** (under 1 page, repo root):
  - The layer diagram: core ← data, ui and render; core is pure and injected with `Content`.
  - The Run facade (`src/core/run/run.ts`).
  - The combat event stream feeding `BattleView`.
  - The asset manifest (`src/assets/manifest.ts`, `public/assets/<folder>/<id>-<variant>.png`, the `PAINTED_FILES` list).
  - **How to add** a unit, trait, item, augment, boss and event (story), naming the exact files: `src/data/ids.ts`, the data table, the i18n file, and that the tests check completeness.
- **`README.md`**: replace the current file. Cover:
  - Running: `npm i`, `npm run dev`.
  - The web build: `npm run build`, output in `dist/`.
  - Steam: `npm run build:desktop`, the steamworks App ID, and installing inside `desktop/`.
  - Tests: `npm run check`.
  - Balance tuning: `npm run balance -- 300`, then which knobs to change (`src/data/stages.ts` hpScale/damageScale, `src/config/balance.ts`, `HULL_DAMAGE`).
  - Controls: mouse/touch, keyboard, gamepad.
  - End with a **prioritized next-steps list**:
    1. Hand-painted art through the manifest.
    2. More enemy variety.
    3. Real music.
    4. Hex-grid UX for gamepad.
    5. Localization.
    6. Performance profiling on Steam Deck.
- **`assets/CREDITS.md`**: all visuals and audio are generated procedurally at runtime by this code. No third-party assets are bundled. Fonts are system serif. Name the libraries and licenses: PixiJS (MIT), zod (MIT).
- **`mockups/README.md`**: the approved design references live in `C:\Users\douille\.opencode\plan\` (the ui-layouts "17 · Single dock", sprite-stack "B · Painted stack", stories and worlds files). Deviations: none intended, except that the dock height is now viewport-scaled.

### Task F: audit script and final audit (medium)

Create `scripts/audit.ts`, run with `tsx`, Node APIs only. It walks `src/` and reports:

- Files over 300 non-blank lines.
- Functions over 60 lines. A rough regex heuristic is fine.
- Raw `className =` / `classList.add('...')` string literals in `src/ui`.
- Quoted English sentences in `src/ui` or `src/render` that do not go through `t()`. Heuristic: a string literal with a space and a capital letter, excluding imports and CSS colors.
- Duplicated `PORTRAIT_BG` constants. They currently exist in 4 UI files: move the constant to one place (e.g. export it from `src/render/unitArt.ts`) and import it.

Steps:

1. Fix what the audit finds.
2. Delete `scripts/debug-round.ts`, or keep it and document it in the README.
3. Run `npm run check` and `npm run build`. Both must pass with zero warnings.
4. If Vite warns about chunk size, it is already raised to 900 kB. Otherwise split the Pixi chunk with `build.rollupOptions.output.manualChunks`.

### Task G: screenshot review and final report (small)

Take screenshots of:

- a battle;
- a boss fight. Jump there by editing `localStorage['abyssal.run.v1']` to set `roundIndex` to 7, or play there;
- each zone's background (Shallows, Hadal Trench, Storm Domain).

Report readability problems honestly, e.g. enemy beasts are simple blobs and damage numbers are hard to read on bright backgrounds.

Then write the final summary to the user:

- what works;
- balance numbers from `npm run balance -- 200`;
- the audit results;
- known issues.

## 4. Useful facts

- Board: 7 columns × 8 rows, odd-r hex. Player half is combat rows 4 to 7, and the player's local row 0 is combat row 4 (the front line). Enemy rows are 0 to 3, with row 3 the enemy front.
- `Run` API: `buy`, `sell`, `reroll`, `buyXp`, `toggleLock`, `move`, `equip`, `choose`, `startCombat`, `finishCombat`, `next`, `useTidePower`. State is a plain JSON object (`RunState`), saved at each plan or choice start by `GameScreen.enterRound`.
- Storage keys are `abyssal.settings.v1`, `abyssal.meta.v1` and `abyssal.run.v1`, all validated with zod in `src/platform/schemas.ts`.
- Pixi custom filter gotcha: in fragment shaders, uniforms shared with the vertex shader must be declared `highp`, or the program fails to link and the screen goes black.
- Browser tool tips:
  - `tools.browser.evaluate` takes `script` (an expression, no top-level `return`).
  - `wait` needs `condition: "load" | "text" | "textGone"`.
  - Drive drag-and-drop with synthetic `PointerEvent`s: `pointerdown` on the source, then `pointermove` and `pointerup` on `window` at the target's coordinates.
