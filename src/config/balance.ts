// Economy and progression balance values. Tune these with `npm run balance`.

export const BOARD = {
  cols: 7,
  playerRows: 4,
  totalRows: 8,
  benchSize: 9,
  shopSize: 5,
  maxItemsPerUnit: 3,
} as const;

export const ECONOMY = {
  startGold: 4,
  startHull: 100,
  baseIncome: 5,
  winBonus: 1,
  interestPerGold: 10,
  interestCap: 5,
  rerollCost: 2,
  xpCost: 4,
  xpPerPurchase: 4,
  xpPerRound: 2,
  maxLevel: 9,
  startLevel: 1,
} as const;

/** Streak length -> bonus gold. The last entry applies to every longer streak. */
export const STREAK_BONUS: ReadonlyArray<readonly [minStreak: number, gold: number]> = [
  [2, 1],
  [4, 2],
  [6, 3],
];

/** XP needed to go from level N to N+1, indexed by N. Index 0 is unused. */
export const XP_TO_NEXT: readonly number[] = [0, 2, 2, 6, 10, 20, 36, 56, 80];

/** Shop odds per level (index = level), as weights for unit costs 1 to 5. */
export const SHOP_ODDS: ReadonlyArray<readonly number[]> = [
  [100, 0, 0, 0, 0],
  [100, 0, 0, 0, 0],
  [100, 0, 0, 0, 0],
  [75, 25, 0, 0, 0],
  [55, 30, 15, 0, 0],
  [45, 33, 20, 2, 0],
  [30, 40, 25, 5, 0],
  [19, 30, 35, 15, 1],
  [16, 20, 35, 25, 4],
  [9, 15, 30, 30, 16],
];

/** Copies of each unit in the shared pool, indexed by cost. */
export const POOL_COPIES: readonly number[] = [0, 22, 18, 16, 10, 9];

export const MERGE = {
  copiesToMerge: 3,
  maxStar: 3,
} as const;

/** Units of star level N are worth this many 1-star copies, indexed by star. */
export const COPIES_PER_STAR: readonly number[] = [0, 1, 3, 9];

/** Stat multiplier for HP and attack damage, indexed by star. */
export const STAR_SCALE: readonly number[] = [1, 1, 1.8, 3.24];

export const HULL_DAMAGE = {
  /** Base loss per stage index (0-based) when a round is lost. */
  perStage: [3, 6, 9] as readonly number[],
  perSurvivor: 2,
  /** Boss rounds hit harder so they cannot be ignored. */
  bossBase: 18,
  maxPerRound: 28,
} as const;

export const AUGMENT = {
  choices: 3,
  /** Tier weights (silver, gold, prismatic) per stage index. */
  tierWeights: [
    [70, 28, 2],
    [35, 50, 15],
    [15, 50, 35],
  ] as ReadonlyArray<readonly number[]>,
} as const;

export const DRIFT = {
  choices: 5,
  /** Unit cost offered per stage index. */
  costByStage: [2, 3, 4] as readonly number[],
} as const;

/** Route choice per leg: rounds a leg spans, headings offered, odds one is uncharted, and tries to find distinct ones. */
export const HEADING = {
  legRounds: 2,
  maxOptions: 3,
  unchartedChance: 0.35,
  attempts: 12,
} as const;

export const STORY = {
  maxPerRun: 6,
  /** Progress at which the Sleeper can be woken. */
  madnessFull: 3,
} as const;

/** Voyage journal: the oldest entries drop first past the cap (a 25-round run stays far below it). */
export const JOURNAL = {
  maxEntries: 240,
} as const;

/** Story spine: one Wick beat per zone, plus a final chapter for the hidden ending. */
export const SPINE = {
  /** Wick beats, one per zone; chapter n lands in stage n - 1. */
  zoneChapters: 3,
  /** Chapter number set by the hidden ending. */
  hiddenChapter: 4,
} as const;

export const META = {
  pearlsPerRound: 2,
  pearlsPerBoss: 10,
  pearlsForVictory: 30,
} as const;

/** Heuristics of the headless balance bot. */
export const BOT = {
  /** Gold kept back for interest once the early rounds are over. */
  reserve: 10,
  reserveFromRound: 4,
  /** Level the bot aims for: base + round / step. */
  levelBase: 3,
  levelFromRound: 2,
  levelStep: 3,
  rerollAbove: 30,
  benchSellAt: 8,
  benchKeep: 6,
  /** Board columns filled centre-first. */
  columnOrder: [3, 2, 4, 1, 5, 0, 6] as readonly number[],
} as const;

export const TIDE_POWER = {
  usesPerRun: 1,
  healPct: 0.25,
  stunTicks: 30,
} as const;
