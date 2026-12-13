# Story audit

Checked every story's text and data against `docs/STORY-SPINE.md`, then added the boss branches and the echo choices. Each row is a problem found and what was done.

## Problems found and fixed

| # | Problem | Fix |
| --- | --- | --- |
| 1 | **Duplicate introduction.** "Wick's Lamplighter" (rounds 0-2) and "Wick and the First Beacon" (round 4) both had Wick lighting the first Shallows beacon. The side story also called the speaker "the keeper ... his post" while Wick is "they". | The side story is now **Wick's Reef Errand**: three small reef beacons, lit before the great beacon. The spine beat says the reef is lit and the great beacon went out, with the Kraken circling its rock. The two now read as one thread. |
| 2 | **Sleeper replaced the wrong boss.** The `wake` beat sat on Hadal Trench rounds 11-14, so its `ReplaceBoss` hit stage 2's first boss, Jormungandr, mid-run. The spine says the hidden ending replaces the final boss. | Anchored at stage 2 round 4 (`atRound(1, 3)` plus offset 9), so the wake lands on Quetzalcoatl's round. The test now checks round 24. |
| 3 | **Two final-boss swaps could both fire.** Nothing stopped Tiamat and the Sleeper from both applying a `ReplaceBoss` to the same round. `overrideFor` takes the first match, so the later one would be silently dropped. | New `RunFlag.FinalBossSwapped` plus a `notFlag` requirement. Both swaps set the flag and require it to be unset. Tests cover both orders. |
| 4 | **Mutiny text said the wrong thing.** "Captain" claimed +20% attack speed on the mutineers. The data only applies it to the next boarding (`boardCaptain`). "Mutineers" put −5 Hull in the boarding; the data takes it now. | Outcome texts now match the data. |
| 5 | **Cartographer.** "Deep passage" said "reroll one augment" (the data makes an augment offer). The payoff promised "one new unit family" (the data only unlocks the Atlantis realm). | Both texts now match. |
| 6 | **Storm-Feather "broken".** The title said "broken twice", but the choice had no requirement, so it showed on the first beat. The outcome said "until the boss", while the data is 3 rounds. | `broken` now needs two cracks (`minProgress: 2`). The outcome says 3 rounds. |
| 7 | **Smugglers' Fog.** The payoff said the patrol comes only after buying contraband. Declining still gave the patrol beat. | "Decline" ends the story, and its text says the patrol never comes. |
| 8 | **Pearl Merchant length** said "2 rounds". The visits are 3 rounds apart (offsets 3 and 6). | Length is now "2 visits, 3 rounds apart". |
| 9 | **Sleeper length and payoff** said "Whole stage" and "stage boss". | Length "Trench to the storm"; payoff and wake text say final boss. |
| 10 | **Chapter 4 text** said captains "carried Wick's lamp into the dream". The gate is an unlock owned or earned, not carrying the lamp. | Text now says "had Wick's lamp, lent or remembered". |
| 11 | **No cross-story consequences.** `picked` only reads the same story, so no later story could react to an earlier choice. | Added memory flags (`SongOwed`, `BellRung`, `TideOath`, set by choices) and five echo choices that read them, plus `WickLamp` in the Tiamat story. |

## Checked and left as they are

- Siren's Bargain "singBack": Siren Emblem has `emblemTrait: Siren`, so "+1 Siren" is correct.
- World Serpent Scale (+60 armour, +30 resist) and the Sleeper's Eye (prismatic) match the data.
- Whalefall, Bell of Ys, Hollow Wager, Coral Witch, Choir Below, Corra, Isk, Letters, Cook: outcome texts match their data. Lengths match their offsets.
- Wick Deep is anchored on stage round 2, the last round before the Trench segment, so "the lip of the Trench" fits.
- Wick Mythic is anchored on stage 3 round 7, one round before the storm guardian. The spine doc said round 4+; the code is kept.
- Lamplighter unlock is granted by both the reef errand and Wick's `lend` choice. It is idempotent, so this is harmless.

## Known caveats (not changed)

- **Echo choices are visible but locked, not hidden.** A flag gate shows the choice with a "Needs ..." line (e.g. "Needs a debt from the sirens"). Hiding it would change the flag-gate behaviour that the test "keeps the later Wick beats" pins.
- **Shed Skin's boss flags** (`BossHaste`, `BossMissingPart`, `BossBonusItems`) apply to whichever boss is on the round. After Leviathan replaces Jormungandr, the haste still applies to Leviathan. The text says "the boss", so this is accurate, but it may be a surprise.
- **Balance of new boss swaps** is not tuned by hand. The new branches appear in 37-44% of runs; `npm run balance` is at 47.5% (target 30-50%).
