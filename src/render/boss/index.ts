// Paints a boss arena's three native-size layers (back, body, glow); each boss has a painter, with a generic fallback.
import type { BossDef } from '../../core/content/wave';
import { BossId } from '../../data/ids';
import { hashString, makeCanvas, paintRng } from '../color';
import { generic } from './generic';
import { jormungandr } from './jormungandr';
import { kraken } from './kraken';
import { leviathan } from './leviathan';
import { bossPalette } from './palette';
import { quetzalcoatl } from './quetzalcoatl';
import { scylla } from './scylla';
import { sleeper } from './sleeper';
import { tiamat } from './tiamat';
import type { ArenaEnv, BossPainter } from './types';

/** The three layers of one boss arena, all at native size. */
export interface BossArena {
  /** Opaque arena background that replaces the world backdrop during a boss round. */
  readonly back: HTMLCanvasElement;
  /** The colossal boss on a transparent layer. */
  readonly body: HTMLCanvasElement;
  /** Emissive marks only (eyes, runes, veins) on a transparent layer, pulsed additively. */
  readonly glow: HTMLCanvasElement;
}

const PAINTERS: Partial<Record<string, BossPainter>> = {
  [BossId.Kraken]: kraken,
  [BossId.Jormungandr]: jormungandr,
  [BossId.Quetzalcoatl]: quetzalcoatl,
  [BossId.Sleeper]: sleeper,
  [BossId.Scylla]: scylla,
  [BossId.Leviathan]: leviathan,
  [BossId.Tiamat]: tiamat,
};

/** Paints the arena for a boss at a native size. Deterministic per boss id, so a painted file can replace it. */
export function paintBossArena(boss: BossDef, width: number, height: number): BossArena {
  const back = makeCanvas(width, height);
  const body = makeCanvas(width, height);
  const glow = makeCanvas(width, height);
  const painter = PAINTERS[boss.id] ?? generic;
  const shared = bossPalette(boss);
  const env: ArenaEnv = {
    width,
    height,
    boss,
    palette: painter.tune ? painter.tune(shared) : shared,
    rng: paintRng(hashString(boss.id)),
    back: back.ctx,
    body: body.ctx,
    glow: glow.ctx,
  };
  painter.back(env);
  painter.body(env);
  painter.glow(env);
  return { back: back.canvas, body: body.canvas, glow: glow.canvas };
}
