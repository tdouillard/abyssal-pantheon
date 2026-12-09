// Turns pixel measurements into pass/fail problems against the budgets in config/art.ts.
import { COLOR_BUDGET, MIXED_SCALE_LIMIT, STRAY_LIMIT } from '../config/art';
import type { PixelStats } from './pixelStats';

export const ArtKind = {
  BackgroundFar: 'backgroundFar',
  BackgroundNear: 'backgroundNear',
  Boss: 'boss',
  Unit: 'unit',
} as const;
export type ArtKind = (typeof ArtKind)[keyof typeof ArtKind];

/** One exported asset with its measurements (for units: the worst frame). */
export interface ArtRecord extends PixelStats {
  readonly id: string;
  readonly kind: ArtKind;
  readonly file: string;
  readonly worst?: string;
}

const PERCENT = 100;
const pct = (share: number): string => `${(share * PERCENT).toFixed(1)}%`;

export function colorLimit(kind: ArtKind): number {
  return COLOR_BUDGET[kind];
}

function strayLimit(kind: ArtKind): number {
  return kind === ArtKind.Unit || kind === ArtKind.Boss ? STRAY_LIMIT.sprite : STRAY_LIMIT.background;
}

/** Looser limits for a ratchet: extra colours allowed, and a stray-share ceiling that replaces the target. */
export interface Relax {
  readonly colors: number;
  readonly stray: number;
}
const NO_RELAX: Relax = { colors: 0, stray: 0 };

/** Human-readable problems for one asset; an empty list means it passes. */
export function budgetProblems(kind: ArtKind, stats: PixelStats, relax: Relax = NO_RELAX): string[] {
  const problems: string[] = [];
  const colors = colorLimit(kind) + relax.colors;
  const stray = Math.max(strayLimit(kind), relax.stray);
  if (stats.colors > colors) problems.push(`${stats.colors} colours, budget ${colors}`);
  if (stats.strayShare > stray) problems.push(`stray pixels ${pct(stats.strayShare)}, limit ${pct(stray)}`);
  if (stats.doubledShare > MIXED_SCALE_LIMIT)
    problems.push(
      `mixed pixel scale: ${pct(stats.doubledShare)} of busy tiles are 2x2-doubled, limit ${pct(MIXED_SCALE_LIMIT)}`,
    );
  return problems;
}
