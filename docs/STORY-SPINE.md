# Story Spine (GATE 1 draft)

One through-line over the 3 zones and the 10 side stories. Design only: no code or data is changed here. Ids are real ones from `src/data/ids.ts`, `src/data/stories.ts` and `src/data/unlocks.ts`.

## 1. Recurring character: Wick, the Lamplighter

Built on the existing Lamplighter story (`StoryId.Lamplighter`, unit `UnitId.Lamplighter`). Wick is a lantern-keeper who is trying to relight the old beacon chain from the surface down to the Sleeper's Threshold, because something below is dreaming the sea dark. They appear once per zone:

| Zone | Where | Wick's role |
| --- | --- | --- |
| 1 Shallows (boss Kraken) | Lamplighter story, `WorldId.SunlitShallows` | Asks for gold to light the first beacon. Hands the captain a lamp. |
| 2 Deep (boss Jormungandr) | Stage 2 round 3, the lip of the Trench (`wickAt(1, 2)`) | Their beacon gutters near the Whalefall and Sleeper's Dream. They warn that sleeping things answer light. |
| 3 Mythic (boss Quetzalcoatl) | Stage 3 round 8, one round before the storm guardian (`wickAt(2, 7)`) | Last beacon, lit on the storm peak. The lamp shows what the Sleeper is. |

Zone 1 opens with the **reef errand** (`StoryId.Lamplighter`, rounds 0-2): Wick lights three small reef beacons. The spine's chapter 1 (round 4) is the sequel: the great beacon went out and the Kraken ate its light.

Wick is not a unit in the shop. They are a narrator beat that frames the spine. The unit unlock `unlockLamplighter` only records that the captain met them.

## 2. Questions per zone and which boss answers them

| Zone | Question raised | Answered by |
| --- | --- | --- |
| 1 Shallows | Why is the light failing in water this shallow? | **Kraken** (`bossKraken`): it ate the first beacon. Answer: the dark is moving up, not down. |
| 2 Deep | What are the cults and the dreaming below paying tribute to? | **Jormungandr** (`bossJormungandr`): the serpent sheds skin each cycle; its coils are what the cult feeds. Answer: something older sleeps under it. |
| 3 Mythic | Who lit the sky and who is dreaming the sea? | **Quetzalcoatl** (`bossQuetzalcoatl`, the final scripted boss): the storm is a guardian that was holding the dream shut. Beating it opens the sky. Normal ending. |

The Sleeper (`BossId.Sleeper`, `bossSleeper`) is never the final round of the normal path. It is the hidden ending (section 4).

## 3. Flags and unlocks: where they pay off

Only flags/unlocks with a spine role are listed. `RunFlag` ids are from `src/core/content/story.ts`.

| Story | Reads / writes | Pays off in the spine |
| --- | --- | --- |
| Lamplighter | writes `RunFlag.RevealNextWave`, `progress`, unlock `unlockLamplighter` | Zone 1: Wick exists in this run and later runs. Required for the true ending (section 4). |
| Bell of Ys | unlock `unlockRealmYs`, relic `ysBell`, `OutcomeKind.Realm` | Zone 2: the drowned city rang the first alarm. Codex chapter "The Bell". |
| Mutiny | writes `RunFlag.TraitCostPenalty`, `TraitBonus` (Mech Diver), `EnemyAttackSpeed` | Zone 2: Brass Nautilus crew say who sealed the trench. Flavour on Jormungandr's cult. |
| Siren's Bargain | writes `LoseBestItem`, `hull`, picked-choice echo | Zone 1 to 2: the price of a deal. Echo at +3 rounds pays or punishes. |
| Poseidon's Vault | reads `progress` (`StoryTrigger.EliteFlawless`), writes `BossHp`, unlock `RealmVault` wave | Zone 2: the keys open the trident that hurts Quetzalcoatl. |
| Whalefall | writes `InterestCap`, Bone Eater fight | Zone 2: resources spent before the Trench. Tempo vs economy before Jormungandr. |
| Cartographer | writes `SkipWave`, `ExtraElite`, unlock `unlockAtlantis`, `Realm` | Run-long: charts fill the codex and open Atlantis, Wick's origin. |
| Shed Skin | writes `BossHaste`, `BossBonusItems`, `BossMissingPart` (`leftCoil`), item `worldSerpentScale` | Zone 2: tunes the Jormungandr fight. The answer to question 2 depends on this choice. |
| Storm-Feather Pilgrim | writes `CarrierHaste`, `StormCurse`, reads `StoryTrigger.CarrierDied` | Zone 3: how clean the Quetzalcoatl fight is. Storm Emblem item. |
| Sleeper's Dream | reads/writes `progress` (madness, `STORY.madnessFull = 3`), `UpgradeAugment`, `MaxHull`, `ReplaceBoss`, unlock `unlockSleeperEnding` | Hidden ending (section 4). |

`unlockIronclad`, `unlockStormSerpent`, `unlockGoldenTide`, `unlockPantheonsFavor` are pearl-bought and stay outside the spine.

Story memory (no effect of its own, read by echo choices in later stories): `songOwed` (Siren's Bargain: give or sing back), `bellRung` (Bell of Ys: ring or dive), `tideOath` (Strait of Teeth: pay the tithe). `finalBossSwapped` is set by any swap of the final boss (Sleeper's wake, Tiamat's answer). `ChoiceRequirement.notFlag` makes the two swaps exclusive.

## 3a. Alternate bosses (boss branches)

Each branch swaps one stage boss for an alternate (`OutcomeKind.ReplaceBoss`, which takes the first boss round ahead). The default boss stays when the branch is not taken.

| Stage | Default boss | Alternate | Branch story | Route to it |
| --- | --- | --- | --- | --- |
| 1 Shallows | Kraken | Scylla the Strait-Hag (`SpecialWaveId.BossScylla`) | `StoryId.StraitOfTeeth` (world anchor, Kelp/Sargasso/Mirror/Coral) | Run the teeth, then fight Scylla in the strait. |
| 2 Deep | Jormungandr | Leviathan the Abyssal Whale-Dragon (`BossLeviathan`) | `StoryId.LongSong` (stage 2 round 5) | Follow the line, then answer the song. |
| 3 Mythic | Quetzalcoatl | Tiamat, Mother of the Primordial Brine (`BossTiamat`) | `StoryId.BrineMother` (stage 3 round 2) | Gain progress from the brine, then answer the First Mother. |

The Sleeper's Dream (`BossSleeper`) also replaces the final boss, at stage 3 round 5. It cannot coexist with Tiamat: whichever swap happens first sets `finalBossSwapped`, and the other's choice is hidden.

Speakers added: `ferryman` (the Strait Ferryman), `firstMother` (the First Mother). Both have portraits in `src/render/pixel/portraits/artBranch.ts`.

## 3b. Tidehaven (the hub)

The hub is **Tidehaven**, a floating harbour town lashed to the shell of **Old Carapace**, a titan sea turtle that carries the crew down. It only opens its eye when something below dreams loudly (the Sleeper).

- **Thalassar the Drowned King**, the first Tide Captain the sea crowned, stands in the square. His trident points down the sea-road to the Pantheon.
- **Mother Conch**, a siren whose shell once called ships home to lit harbours. Since the beacons died it only hums.
- **Serpent coils** carved in stone circle the town as a warning of Jormungandr.
- **Wick's beacon chain** runs from the surface to the Threshold and is visible on the horizon. A lit beacon means a spine chapter has been reached.

## 4. Hidden ending: the Sleeper

- Madness meter: `sleepersDream` story progress, raised by `acceptGift` (each accept: `UpgradeAugment`, `MaxHull -10`, `progress`). At `STORY.madnessFull` the `wake` choice appears.
- Normal path: Wick's beacon chain ends at Quetzalcoatl. The sea is quiet, victory screen.
- Hidden path: `wake` triggers `ReplaceBoss` (`bossSleeper`) in place of the final boss. Winning grants `sleepersEye` and `unlockSleeperEnding` (a `Codex` unlock targeting `BossId.Sleeper`).
- Gate: `wake` additionally requires `unlockLamplighter`, either owned from an earlier run (`state.unlocked`) or earned in this run by lending Wick's lamp (`state.earnedUnlocks`). `ChoiceRequirement.unlock` means "owned at run start or earned this run". Otherwise the captain sees the dream but can't hold it.
- Payoff: Wick's lamp goes out and relights from inside. The sea is not saved, it is woken. Epilogue recaps Wick's three beats.

## 5. Carry-over between runs

Existing: `meta.codex.stories` (via `bankRun`), `meta.unlocks`, `meta.runs/victories/bestRound`.

Proposed additions (additive, zod schema plus save migration in `src/platform/schemas.ts`):
- `meta.chapter` (0 to 3): highest spine beat reached. Raised when a zone's Wick beat has been seen: 1 Shallows, 2 Trench, 3 Storm Peak. Chapter 4 = hidden ending seen.
- `codex.chapters: string[]`: one entry per spine chapter, filled when the beat is seen (same `discover` path).
- Effect of the counter: later runs open on a one-line recap of the highest chapter, and Wick's next beat is the current `meta.chapter + 1` so a long run still moves forward.
- Chapter counter never gates basic play, only spine content and the hidden ending.

## Open questions

1. Zone 1's boss is Kraken, not Jormungandr or Quetzalcoatl. Is that fine, or should Kraken be a mini-boss and Jormungandr a Zone 1 answer?
2. Is it acceptable that Wick is a narrator and not a shop unit?
3. Should the hidden ending require `unlockLamplighter` in meta, as proposed?
