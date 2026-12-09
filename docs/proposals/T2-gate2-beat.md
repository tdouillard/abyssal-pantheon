# T2 GATE 2: one spine beat, Wick in zone 1 (proposal only, no code changed)

## 1. Why it needs new kinds

- The old Lamplighter story is a random side story: world anchor, picked by `scheduleStories`, capped by `STORY.maxPerRun = 2`.
- Wick's spine beat must appear every run, at a fixed round. Today `AnchorKind.Run` gives `anchor = 0`, so `offset` is already an absolute round index. Cartographer uses offsets 2, 6, 11 and 18.
- Proposal: spine beat 1 sits at round index 4 (stage-round 1-5). Zone 1 has rounds 1-1 to 1-8 and the Kraken boss at the end. Index 4 has no interlude (the augment is on index 3) and no clash with Cartographer.
- The beat is narrator-only (no shop unit). It tells the player who Wick is and sets `meta.chapter`.

## 2. The StoryDef entry (real format of `src/data/stories.ts`)

```ts
// in StoryId (src/data/ids.ts): WickShallows: 'wickShallows'
{
  id: StoryId.WickShallows,
  icon: '🏮',
  accent: '#FFB347',
  gradient: ['#0E5C6B', '#1FA7A8'],
  anchor: { kind: AnchorKind.Run },
  spine: { chapter: 1 },
  beats: [
    beat(4, [
      choice('lend', [gold(-LAMP_PRICE), flag(RunFlag.WickLamp, 1), { kind: O.Chapter, amount: 1 }, { kind: O.Unlock, unlockId: UnlockId.Lamplighter }], {
        requires: { minGold: LAMP_PRICE },
      }),
      choice('listen', [{ kind: O.Chapter, amount: 1 }]),
      choice('wave', [flag(RunFlag.ExtraElite, 1, 1)]),
    ]),
  ],
},
```

- `lend`: pays the 4 gold and gets Wick's lamp. `RunFlag.WickLamp` records that the lamp is held (it is read at the Trench and Storm beats). It also writes `unlockLamplighter`, which the hidden ending needs.
- `listen`: free. The chapter counter still goes up, but the lamp is not lent and there is no unlock.
- `wave`: the player brushes Wick off. No chapter progress, one extra elite for a round.

## 3. i18n keys (convention of `src/i18n/en/stories.ts`)

```ts
[S.WickShallows]: {
  title: 'Wick and the First Beacon',
  zone: 'Shallows',
  length: '1 round',
  hook: 'A lantern-keeper drifts alongside, asking where the light went.',
  payoff: 'Chapter 1 of the Wick spine. Meeting Wick can unlock the Lamplighter unit.',
  beats: [
    'Wick rows up in a boat with a dead lamp. They say the dark is rising, not sinking, and the first beacon went out last night.',
  ],
  choices: {
    lend: ['Lend your gold', '−4 gold. Wick lights the beacon and gives you the lamp. Unlocks the Lamplighter for later runs.'],
    listen: ['Just listen', 'Wick tells the whole story. Chapter 1 recorded. No cost.'],
    wave: ['Wave them off', 'Wick rows away. +1 elite next round.'],
  },
},
```

The `StoryText` shape is unchanged. Codex chapter text goes in `src/i18n/en/codex.ts` (T2 follow-up, not in this beat).

## 4. Additive type changes (`src/core/content/story.ts`)

```ts
export const OutcomeKind = { ...existing, Chapter: 'chapter' } as const;
// AmountKinds gains typeof OutcomeKind.Chapter (amount = chapter number reached)

export const RunFlag = { ...existing, WickLamp: 'wickLamp' } as const;

export const StoryTrigger = { ...existing } as const;   // no change

export interface StoryDef {
  ...existing;
  /** Marks a spine story: always scheduled, exempt from STORY.maxPerRun. */
  readonly spine?: { readonly chapter: number };
}

export interface ChoiceRequirement {
  ...existing;
  /** Meta unlock that must be owned before the choice shows (the hidden-ending gate). */
  readonly unlock?: string;
}
```

- **`AnchorKind`:** no new kind. `Run` already works with absolute `offset`. A new `StageRound` kind is not needed unless we want offsets written as stage and round pairs (see Q1).
- **`scheduleStories`:** schedule spine stories first, ignoring the cap, then the random ones.
- **`applyOutcomes`:** `Chapter` sets `state.chapter = max(state.chapter, amount)`. At run end `bankRun` copies it to `meta.chapter` as `max`.
- **`choiceAvailable`:** needs `meta.unlocks` to check `unlock`. It would need an extra parameter (`ownedUnlocks`). This is used for `wake` in `sleepersDream`, which should add `requires: { unlock: UnlockId.Lamplighter }`.
- **Persistence:** `meta.chapter` (number) in `src/platform/schemas.ts`, defaulting to 0. This is a zod `.default(0)`, so no real migration is needed.
- **T1 validator:** needs to know about `spine` (every chapter 1-3 exists once and lands in the right zone) and `Chapter` outcomes (chapters are monotonic).

## Open questions

1. Use `AnchorKind.Run` with an absolute round index (current proposal), or add `StageRound` (`{ stage, round }`) so offsets stay valid if zone length changes? (Recommendation: add `StageRound` before beats 2 and 3.)
2. Should Wick's later beats auto-skip if the player chose `wave` here, or still appear? (Recommendation: still appear, narrated by the `meta.chapter` counter.)
3. Is `unlockLamplighter` gated behind paying 4 gold in `lend` acceptable, since `listen` gives no unlock?
4. The existing `Lamplighter` side story stays as is and also grants `unlockLamplighter`. Should it be folded into the spine beat?
