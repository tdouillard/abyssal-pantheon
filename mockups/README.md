# Mockups and design references

The approved design references live outside this repository, in `C:\Users\douille\.opencode\plan\`:

- `abyssal-pantheon-ui-layouts.html`: layout "17 · Single dock". Used for the board, top HUD and bottom dock.
- `abyssal-pantheon-sprite-stack-alternatives.html`: visual structure "B · Painted stack". Superseded by the pixel-art direction below.
- `abyssal-pantheon-stories.html`: the 10 event chains. Copied into `src/data/stories.ts`.
- `abyssal-pantheon-worlds.html`: the 20 worlds with art style and board rule. Copied into `src/data/worlds.ts`.

In this repository:

- `unit-rig/index.html`: first pixel-art rig test (320x180, 4 facings). Superseded by `pixel-detail`.
- `unit-profile/index.html`, `bench/index.html`, `item-forge/index.html`: **approved**. Implemented in `src/ui/game/profile.ts`, `dock.ts` (bench) and `itemRail.ts` / `forge.ts`.
- `pixel-detail/index.html`: **approved** art direction. 640x360 native, units about 64 px in a 112x112 frame, 8 facings, paint-then-reduce backdrop. `src/render/pixel/` implements it.
- `round-board/index.html`, `round-dock/index.html`, `team-planner/index.html`: **approved** round readability pass. Always-on segmented HP and mana bars with item and trait icons, larger 2★/3★ units with auras, attack-range highlight on selection, item remove and unit-to-unit item moves; bench above the shop, sell zone on the shop, cost-coloured shop cards with trait icons, owned and planned (❤) highlights, next-round gold preview, turn timer off by default; full codex and team planner (9-unit plan on a 7×4 board, live traits, usable during combat). Unit portraits in `portraits/` are exported from the game's shop crop (`render/unitArt.ts`).

- `ship-cabin/index.html` + `log.html`: **approved** voyage layer. The cabin lobby (window onto the board on deck, captain's log on the desk, heading pin), the log book with the sketch map and heading choice, and the deck frames (`deck-plan.png`, `deck-clean.png`) captured from the real game with only the ground swapped. Implemented in `src/ui/game/cabin.ts`, `voyageView.ts`, `captainLog.ts`, `sketchMap.ts` and `src/render/pixel/deck*.ts`.
- `sea-chart/index.html` (node map) and `sonar-descent/index.html` (free-roam sonar cross-section): **rejected** explorations, kept for reference. The node graph survives only as the hidden heading options behind the log.

## Deviations from the approved references

- The dock height is scaled to the viewport height rather than fixed. Everything else follows "Single dock".
- The game keeps the hex board (the pixel-detail mockup showed squares). Units face the nearest of 8 directions.
- The game backdrop uses one cave composition for every world, with a per-motif landmark (bell tower, spires, vents, coral and so on) and colours taken from the world's palette. Shallow worlds get a reflective water floor; deeper ones a silt floor with kelp.
- Stat and effect descriptions are one line each, coloured and iconed by kind (life, attack, speed, magic, armor, resist and so on: `src/ui/statLines.ts`). The item-forge mockup still shows them as one line joined by dots.
- The profile layout (side panel or modal) is a remembered setting toggled from the profile header, not a top-bar switch.
- Below twice the design size (1280x720), the upscale factor is fractional, so pixels can be slightly uneven.

Any new mockup goes in `mockups/<topic>/index.html`, one folder per topic, with no build step and no dependencies.
