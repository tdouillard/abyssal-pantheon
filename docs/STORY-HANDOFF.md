# Handoff: the story-driven adventure layer

Context for the next agent improving storytelling, adventure and discovery. The later pass on story length, the living cabin, pixel art, backgrounds and music is summarised in `docs/IMPROVEMENT-PLAN.md`. Read `AGENTS.md` (rules), `ARCHITECTURE.md` (code map) and `docs/DESIGN.md` (rules of play) first. State as of commit `2f02c31` on `dev` (the default branch, deployed at https://autobattler.tdouillard.fr).

## 1. The goal the user set

The user felt the game "still feels like any PvP autobattler" and asked for more emphasis on **storytelling, adventure and discovery**. Decisions the user made along the way, which are final:

- **No visible node map.** A Slay-the-Spire node road was rejected as too generic (`mockups/sea-chart/`). The route graph exists but stays hidden behind the captain's log.
- **No pursuer or time pressure.** A boss that hunts you and a free-roam sonar map were rejected (`mockups/sonar-descent/`): "it should be an adventure, you should explore, discover".
- **The board view stays exactly the battle view.** Between fights the board stands on the ship's deck. Same units, layout and HUD; only the ground changes.
- **A cabin lobby between fights** (from the user's own sketch): the board seen through the cabin window, the captain's log on the desk.
- Implementation was done by Haiku subagents with fixed interfaces. That works well when each brief names exact files, APIs and insertion anchors.

## 2. What exists (the voyage layer)

| Piece | Files | Notes |
|---|---|---|
| Route choice (core) | `src/core/run/headings.ts`, `RunState.heading` in `state.ts`, `Run.chooseHeading`, `HEADING` in `src/config/balance.ts` | At each 2-round leg start (`beginRound`), up to 3 `HeadingOption`s `{ worldId, waveIds, storyIds, uncharted }`. Option 0 = planned course, auto-taken at `startCombat`. Legs stop at world-segment boundaries and before boss or override rounds. Picking rewrites `route`/`waves` for the leg; an unstarted world-anchored story outside the chosen world is marked done (skipped). Not a `Pending`: shopping stays open. Tests: `tests/core/headings.test.ts`. |
| Cabin lobby | `src/ui/game/cabin.ts`, `cabinWall.ts`, `src/ui/cabinClasses.ts`, `src/styles/cabin.css` | SVG wall with a transparent arched window over the Pixi canvas. Pin note, status line, "new entry" tag. CSS and SVG, not pixel art yet. |
| View flow | `src/ui/game/voyageView.ts` (Cabin, Deck, Field), wired from `gameScreen.ts` | Every round opens in the Cabin. B = deck, C = cabin, J = log, Space = landfall then fight (`PACING.landfallSeconds`). World name, palette, zone audio and enemies are hidden until landfall. |
| Captain's log | `src/ui/game/captainLog.ts` (modal), `sketchMap.ts` (SVG chart), `logText.ts` (pure text logic, tested in `tests/ui/logText.test.ts`), `src/ui/logClasses.ts`, `src/styles/log.css`, text in `src/i18n/en/log.ts` | Entry from the last `RoundReport`, headings as compass lines + rumours (wave, elite, story, uncharted). A Spirit unit on the board = lookout, giving clear hints. API: `openCaptainLog(ctx, run, report, onClose(pick))`. |
| Ship deck render | `src/render/deckMode.ts`, `src/render/pixel/deck*.ts`, `src/config/deck.ts`, manifest key `backgrounds/deck@WxH` | `BattleView.setDeck(on)`. A painted PNG can replace it through `PAINTED_FILES`. |
| Approved mockups | `mockups/ship-cabin/index.html`, `log.html`, `deck-plan.png` | Visual reference for the cabin and log. |

## 3. The story system it sits on (already rich)

- **Stories** are data: `src/data/stories/spine.ts` (Wick, 3 chapters + hidden ending) and `side.ts` (10 side stories), built with helpers in `helpers.ts` (`beat`, `choice`, `gold`, `hull`, `flag`). Types in `src/core/content/story.ts`: `StoryDef { anchor, beats[], triggers?, spine? }`, `StoryBeat { offset, choices[], auto?, needsCarrier?, speaker? }`, `StoryChoice { id, requires?, outcomes[], ends? }`.
- **Anchors** (`AnchorKind`): `World` (first route round in those worlds), `Boss`, `Run`, `StageRound`. Scheduling: `scheduleStories` in `src/core/run/stories.ts` at run creation. Spine stories are always scheduled; side stories fill up to `STORY.maxPerRun` (2).
- **Outcomes** (`OutcomeKind`): gold, hull, maxHull, components, completed items, item, unit, relic, relic choice, augment choice, fight (with win/lose outcomes), flag, unlock, lose best item, upgrade augment, interest cap, progress, realm, replace boss, chapter. Applied in `src/core/run/outcomes.ts`.
- **Requirements** (`ChoiceRequirement`): min/max progress, trait count, min gold, previously picked choice, meta unlock, active run flag.
- **Run flags** (`RunFlag`) are what other systems read: reveal next wave, extra elite, enemy attack speed, trait cost/bonus, boss HP/haste/missing part/bonus items, skip wave, storm curse, carrier haste, Wick's lamp.
- **Text**: `src/i18n/en/stories.ts` (`StoryText { title, zone, length, hook, payoff, beats[], choices{ id: [label, outcome] } }`), speakers in `src/data/speakers.ts` + portraits in `src/render/pixel/portraits/`, chapters in `src/i18n/en/chapters.ts`.
- **Presentation**: `src/ui/game/storyScene.ts` (typed text, portrait, choices, backlog), `choices.ts` (augments, drift). End-of-run recap in `src/ui/game/voyage.ts`. Story spine design: `docs/STORY-SPINE.md`.
- **Adding a story**: see the table in `ARCHITECTURE.md` ("Event (story)").

## 4. Known gaps (good starting points)

1. **Headings are thin in zone 1.** Single-world pools give two courses to the same world with the same wave kind; the labels then only differ by direction (`optionLabels` in `logText.ts`).
2. **Headings do not change difficulty yet.** The balance bot (`src/core/bot.ts`, `npm run balance`) always takes option 0 (37.5% win rate, 22.3 rounds). Elite or uncharted courses are not yet a measured risk/reward.
3. **Destinations are only fights.** No haven (shop, repair), wreck (salvage), or realm destinations behind headings; mythic realms are reached only through story outcomes (`OutcomeKind.Realm`).
4. **Stories are not steerable on purpose.** `HeadingOption.storyIds` shows a hook, but only for world-anchored stories already scheduled. There is no way to seek out a story or follow a rumour across legs.
5. **Story beats on a leg's first round play before the heading choice** (they are queued in `beginRound`, the heading is chosen afterwards in the cabin).
6. **The log has no memory.** It shows only the last round. No past pages, no record of choices, discoveries, or the voyage so far (the end-of-run recap in `voyage.ts` is separate).
7. **After a reload** the log date reads "Departure", because the last `RoundReport` is not saved.
8. **Cabin is not pixel art**, and the cabin has room for more objects (relic shelf, pinned codex chart, crew portraits) that could carry discovery.
9. **The screenshot script `capture.mjs` predates the cabin** (it lands in the cabin). Use `voyage.mjs` (section 6) for the voyage flow.

## 5. Suggested direction (proposed earlier, not yet approved)

From the brainstorm with the user. Each item needs the AGENTS.md example-first step: show a data sample or an HTML mockup and wait for approval.

- **Make headings matter**: let the bot try other headings in the simulator, then tune elite and uncharted courses.
- **Voyage destinations**: haven, wreck and realm courses behind headings, written as data, with rumours in the log.
- **Rumours that persist**: hooks carried across legs, so the player can follow a story (for example the Bell of Ys) on purpose.
- **A log with pages**: past entries, choices made, discoveries; chart fragments that fill a persistent world map across runs.
- **Crew identity**: named recruits with quirks, veterans that remember events, short cabin scenes between two crew members.
- **World reacts to choices**: consequences visible in later backgrounds and waves (for example the Brass Nautilus appears if the mutineers were spared).
- **Bestiary by observation**: enemy and boss details hidden until met or scouted.

## 6. How to work and verify

- Rules: strict TS, no `any`, no magic numbers or raw strings in logic (config, `Cls`, i18n, ids), files under 300 lines, functions about 40 lines, one-line file header. `npm run check` (lint with 0 warnings, type-check, 305 tests), `npm run audit` (0 findings today), `npx vite build`.
- Mockups go in `mockups/<topic>/index.html` (one file, no dependencies). The user likes short messages: the file path plus 3 to 5 things to check.
- To check the real game end to end: start `npx vite --port 5199 --strictPort`, build a save with `npx tsx scripts/capture-shots/states.ts <dir>` (`battle.json` sits on round 1-3, which offers a heading), then `URL=http://localhost:5199/ node scripts/capture-shots/voyage.mjs <dir>/battle.json <outDir>`. It saves cabin, log, picked heading, pinned cabin, deck, landfall and fight PNGs and prints page errors. Stop only the processes you started (by PID).
- Branches: work on `dev` (the default branch); pushing `dev` deploys GitHub Pages.
