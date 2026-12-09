# Abyssal Pantheon: design

A PvE-only auto chess vertical slice. The player is a Tide Captain descending through three depth zones. Each round pits the captain's board against an authored sea wave, an elite, or a boss. Numbers below come from `src/config/balance.ts` and `src/data/`; change them there, not here.

## Round loop

0. **Cabin (lobby).** Every round opens in the captain's cabin. The board is seen through the observation window, standing on the ship's deck: the next fight site is not known yet. The desk holds the **Captain's Log**: a dated entry about the last fight and a hand-drawn sketch map. At the start of each 2-round leg (`HEADING` in `src/config/balance.ts`) the log offers up to 3 **headings**: compass directions toward a world, described only by crew rumours (wave, elite, story hook, or a blank uncharted area). A Spirit unit on the board acts as lookout and turns rumours into clear hints. Picking a heading rewrites the world and wave for the leg's rounds (`src/core/run/headings.ts`). Option 0 is always the course planned at run creation, and it is taken automatically if the player fights without choosing. Steering away from a world-anchored story that has not started skips it.
1. **Plan (on deck).** Click the window (B) to manage the board on deck: buy from a 5-card shop, sell, reroll, lock, buy XP, and place units on the 7×4 player half (bench of 9). Each unit holds up to 3 items. A plan timer (60 s) fights automatically at 0. It can be turned off in Settings. C returns to the cabin, J opens the log.
2. **Landfall and fight.** Fight swaps the deck for the real world (its board rule, palette and enemies appear), then deterministic real-time combat runs (`src/core/combat`). The player can only change speed (1×/2×/4×) and use Tide Power once per run.
3. **Resolve.** Win or lose, the round pays gold. A loss costs Hull. Hull at 0 ends the run.

Interlude rounds open a choice modal before planning: augments, Treasure Drift (a unit with a pre-attached item), story beats, or the Feather carrier.

## Economy

| Item | Value (`balance.ts`) |
|---|---|
| Start gold / Hull | 4 / 100 |
| Base income, win bonus | 5, +1 |
| Interest | 1 gold per 10 held, cap 5 |
| Streak bonus | 2 wins +1, 4 wins +2, 6 wins +3 |
| Reroll / Buy XP | 2 gold / 4 gold (+4 XP) |
| XP per level | 2, 2, 6, 10, 20, 36, 56, 80 (levels 1 to 9) |
| Merge | 3 copies → ★2, 3 × ★2 → ★3 (stats ×1.8, ×3.24) |
| Hull loss | 3 / 6 / 9 by stage, +2 per surviving enemy, max 28. Boss base 18. |

Shop odds per level and pool copies per cost tier are in `SHOP_ODDS` and `POOL_COPIES`.

## Stages and rounds (25 rounds)

| Stage | Rounds (index) | Content | Boss (index) |
|---|---|---|---|
| 1 Shallows | 0 to 7 | Sunlit Shallows, then Kelp Maze, Sargasso, Coral Necropolis or Mirror Lagoon, then Ink Sea | Kraken (7) |
| 2 Ruins to Trench | 8 to 15 | Twilight Zone, Drowned City or Sunken Ruins, then Hadal Trench | Jormungandr (15) |
| 3 Mythic | 16 to 24 | Frozen Abyss, Whalefall Meadow, Bioluminescent Caverns, then Storm Domain | Quetzalcoatl (24) |

The Sleeper is a secret boss, reached through The Sleeper's Dream story.

- Augment choices at indices 3, 9 and 17 (3 random offers, tiered silver/gold/prismatic).
- Treasure Drift at indices 5 and 12.
- Enemy HP and damage multipliers are per round (`hpScale`, `damageScale` in `src/data/stages.ts`).

## Traits, units, items

- **Traits** (10): Tidecaller, Abyssal, Coral Guard, Storm, Spirit, Mechanical Diver, Leviathankin, Siren, Drowned Knight, Ancient Serpent. Thresholds in `src/data/traits.ts`.
- **Units**: about 44 shop units across tiers 1 to 5, plus enemy units, summons, and boss parts. Stats and abilities are data entries built from effect primitives (`src/core/content/effects.ts`).
- **Items**: 8 components combine in pairs into completed items (47 items total, `src/data/items.ts`). Waves drop components, elites drop completed items or gold.
- **Augments and relics**: 28 entries (`src/data/augments.ts`).

## Worlds and board rules

Each world has a painted style and a board rule (`src/data/worlds.ts`). Examples: Kelp Maze blocks ranged line of sight; Sunken Ruins gives adjacent units +20 armor; Hadal Trench targets only within 3 hexes; Vents erupt every 8 s; Ink Sea blinds units for 2 s. The full list of 20 is in the worlds design reference (see `mockups/README.md`).

## Bosses

Four bosses: Kraken, Jormungandr, Quetzalcoatl, and the secret Sleeper. Each has phases with pips, targetable parts, and hazards that show red telegraph hexes before they strike.

## Stories

Ten event chains (1 to 4 rounds, 2 to 4 choices each). Each has a "why it exists" payoff (for example, the Bell of Ys unlocks Mythic Realm Ys). Story progress lives in `StoryProgress` and flags in `RunState`.

## Meta progression

Runs end with pearls: `META.pearlsPerRound` per round won, `META.pearlsPerBoss` per boss killed, and `META.pearlsForVictory` on a win (`pearlsEarned` in `src/core/run/rounds.ts`). The Pearl Shrine spends pearls on unlocks: units, worlds, augments. The Codex records seen units, traits, items, augments, worlds, bosses and stories. Progress is saved locally (`abyssal.meta.v1`).

## Assumptions

- Enemy compositions are hidden during planning ("composition unknown"). Bosses are always shown.
- The Lamplighter story's first beat is narrative only, with no mechanical effect.
- Tide Power heals allies 25% and stuns enemies. It can be used once per run.
- Bloom is faked with additive glow sprites. There is no separate bloom pass.
- ESLint is pinned to v9 (the flat config and `typescript-eslint` 8 require it).
- `no-magic-numbers` is not applied to `src/data`, `src/config`, `src/render`, `src/audio` or tests. Those folders hold tuning values by design.
- The run is saved at each plan or choice start. A reload mid-fight resumes at the last plan start.
- Steam achievement IDs are placeholders (`ACH_*` in `src/platform/platform.ts`) until the Steamworks dashboard is configured.

## Known gaps

- Hand-painted art is not yet in the pipeline. Every visual is generated at runtime (see `assets/CREDITS.md`).
- Music is procedural ambience only. The current bed has not been checked by ear (see README).
- Gamepad support covers the action buttons and spatial focus, not a hex-grid navigator.
