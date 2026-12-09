// zod schemas for everything loaded from storage: settings, meta progress and the saved run.
import { z } from 'zod';
import { DEFAULT_SETTINGS, ProfileLayout, Quality } from '../config/settings';
import { Phase, PendingKind, RunOutcome } from '../core/run/state';

const ids = z.array(z.string());
const int = z.number().int();

export const settingsSchema = z.object({
  quality: z.enum([Quality.Low, Quality.Medium, Quality.High]),
  masterVolume: z.number().min(0).max(1),
  musicVolume: z.number().min(0).max(1),
  ambienceVolume: z.number().min(0).max(1).default(DEFAULT_SETTINGS.ambienceVolume),
  sfxVolume: z.number().min(0).max(1),
  postfx: z.boolean(),
  particles: z.boolean(),
  impactFlashes: z.boolean(),
  planTimer: z.boolean(),
  profileLayout: z.enum([ProfileLayout.Panel, ProfileLayout.Modal]).default(ProfileLayout.Panel),
  skipTextAnimation: z.boolean().default(DEFAULT_SETTINGS.skipTextAnimation),
});

export const metaSchema = z.object({
  pearls: int.min(0),
  unlocks: ids,
  codex: z.object({ units: ids, worlds: ids, bosses: ids, stories: ids, chapters: ids.default([]) }),
  runs: int.min(0),
  victories: int.min(0),
  bestRound: int.min(0),
  chapter: int.min(0).default(0),
});

const unitSchema = z.object({ uid: int, defId: z.string(), star: int.min(1), items: ids });
const outcomeList = z.array(z.unknown());

const pendingSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal(PendingKind.Augment), options: ids, relic: z.boolean() }),
  z.object({ kind: z.literal(PendingKind.Drift), options: z.array(z.object({ unitId: z.string(), itemId: z.string() })) }),
  z.object({ kind: z.literal(PendingKind.Story), storyId: z.string(), beat: int, choiceIds: ids, auto: z.boolean() }),
  z.object({ kind: z.literal(PendingKind.Carrier), storyId: z.string() }),
]);

export const runSchema = z.object({
  seed: z.number(),
  rngState: z.object({ shop: z.number(), loot: z.number(), combat: z.number(), events: z.number() }),
  roundIndex: int.min(0),
  phase: z.enum([Phase.Choice, Phase.Plan, Phase.Combat, Phase.Result, Phase.Ended]),
  outcome: z.enum([RunOutcome.Victory, RunOutcome.Defeat]).nullable(),
  gold: int.min(0),
  xp: int.min(0),
  level: int.min(1),
  hull: z.number(),
  maxHull: z.number(),
  streak: int,
  bench: z.array(unitSchema.nullable()),
  board: z.array(z.object({ unit: unitSchema, col: int, row: int })),
  plan: z.array(z.object({ defId: z.string(), col: int, row: int })).default([]),
  shop: z.object({ slots: z.array(z.string().nullable()), locked: z.boolean(), freeRerolls: int }),
  pool: z.record(z.string(), int),
  inventory: ids,
  augments: ids,
  interestCapBonus: int,
  tidePowerUses: int,
  flags: z.record(z.string(), z.object({ value: z.number(), untilRound: z.number(), ref: z.string().optional() })),
  route: ids,
  waves: ids,
  heading: z
    .object({
      legRounds: z.array(int),
      options: z.array(z.object({ worldId: z.string(), waveIds: ids, storyIds: ids, uncharted: z.boolean() })),
    })
    .nullable()
    .default(null),
  stories: z.array(
    z.object({ storyId: z.string(), beatRounds: z.array(int), progress: int, picks: z.record(z.string(), int), carrierUid: int.nullable(), done: z.boolean() }),
  ),
  chapter: int.min(0).default(0),
  overrides: z.array(z.object({ roundIndex: int, waveId: z.string(), worldId: z.string().optional(), win: outcomeList, lose: outcomeList })),
  pending: z.array(pendingSchema),
  nextUid: int,
  unlocked: ids,
  earnedUnlocks: ids,
  stats: z.object({ roundsWon: int, roundsLost: int, bossesKilled: int, goldEarned: int, storiesSeen: ids, chaptersSeen: ids.default([]) }),
});
