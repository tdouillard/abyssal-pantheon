# Changelog

One version per change that players can notice, newest first. A feature bumps the minor version (0.x.0), a fix bumps the
patch version (0.x.y). Documentation, CI, tests and other internal changes have no version. The version at the top is the
one in `package.json`, `package-lock.json` and `desktop/package.json`; the app shows it in the footer of the title screen.

Versions before 0.12.0 were numbered afterwards from the commit history. `package.json` said 0.1.0 from the first commit
until then, and the title screen's version was a hand-copied constant that had to be kept in step by hand.

## 0.13.0 - 2026-12-28

### Minor Changes

- The version opens a What's new panel with the changes of each version.

## 0.12.0 - 2026-12-27

### Minor Changes

- The version shown on the title screen is read from `package.json`, so it always matches the release.

## 0.11.0 - 2026-12-21

### Minor Changes

- The browser tab has a new icon, and shared links show a banner, a title and a description. (`bd6b986`)

## 0.10.0 - 2026-12-14

### Minor Changes

- The reward and epilogue screens use the story-scene look. (`bf9486e`)
- The Sleeper has a closed eye and Scylla has a new matriarch head. (`bf9486e`)

## 0.9.2 - 2026-12-14

### Patch Changes

- Glowing marks on units are softer, so they no longer look like fuzzy squares. (`ed8ddb8`)

## 0.9.1 - 2026-12-14

### Patch Changes

- Quetzalcoatl's waves deal more damage, which makes its fight harder. (`65fdb94`)

## 0.9.0 - 2026-12-14

### Minor Changes

- The title screen is set over the Tidehaven harbour. (`3472366`)
- Boss fights open with an entrance cinematic and a banner for each new phase. (`3472366`)
- In boss arenas the background life and the faded unit glow are hidden. (`3472366`)
- The captain's log has a chronicle of the voyage. (`3472366`)

## 0.8.0 - 2026-12-14

### Minor Changes

- The Kraken fights in a painted arena, and the board is see-through in boss rounds. (`4925bb8`)
- The harbour reacts to touch: gulls scatter, the water ripples, the lamps flicker and the bell rings. (`4925bb8`)
- Ambient events pass by the harbour, and story visitors come ashore. (`4925bb8`)

## 0.7.0 - 2026-12-14

### Minor Changes

- The cabin is replaced by the Tidehaven harbour, a painted town with the crew on the quay. (`f5fa14d`)
- Story vignettes play as full-screen scenes with dialogue and choices. (`f5fa14d`)
- Three story branches unlock alternate bosses: Scylla, Leviathan and Tiamat. (`f5fa14d`)

## 0.6.0 - 2026-12-12

### Minor Changes

- In-game buttons are bigger. (`4812920`)
- The codex and the team planner have trait and cost filters, and the planner has a button to load a team. (`4812920`)
- Story choices show their outcomes on the cards. (`4812920`)

## 0.5.2 - 2026-12-12

### Patch Changes

- Fixes a rendering crash when the window is resized or a unit dies. (`ca527bc`)

## 0.5.1 - 2026-12-12

### Patch Changes

- Fixes the animated overlay on the ship deck. (`5ced838`)

## 0.5.0 - 2026-12-12

### Minor Changes

- Stories are longer. (`5e84325`)
- The cabin is a living pixel scene, with the crew talking. (`5e84325`)
- Backdrops and the deck are more detailed and animated, with pixel UI frames. (`5e84325`)
- New orchestral music and a biome soundscape. (`5e84325`)

## 0.4.2 - 2026-12-09

### Patch Changes

- The defeat screen always shows when the run ends. (`94743ed`)

## 0.4.1 - 2026-12-09

### Patch Changes

- Fixes a rendering crash in battle. (`55d876f`)

## 0.4.0 - 2026-12-09

### Minor Changes

- A cabin lobby with a window onto the deck, and a captain's log to choose the route. (`e3112e0`)
- Between fights the ship deck replaces the caves, and the landfall shows the world before the fight. (`e3112e0`)
- Keys B (deck), C (cabin) and J (captain's log). (`e3112e0`)

## 0.3.0 - 2026-12-09

### Minor Changes

- A team planner and a codex overlay, usable during combat. (`f72c22a`)
- The shop cards show their cost colour, trait chips and owned copies. (`f72c22a`)
- The bench sits above the shop, and items can be removed to the inventory and dragged between units. (`f72c22a`)
- The next round's gold is previewed, with an income breakdown. (`f72c22a`)
- The turn time limit is off by default, and the Ready button is used instead. (`f72c22a`)

## 0.2.0 - 2026-12-09

### Minor Changes

- Story scenes with choices, pixel-art units and backgrounds, with visual filters, and new UI screens. (`c2e96ef`)

## 0.1.0 - 2026-11-17

### Minor Changes

- The first playable slice: the shop, gold and interest, merging, traits, items, auto-battle combat, runs and stories, with painted rendering, UI screens, audio and a balance simulator. (`f7dff65`)
