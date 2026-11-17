// Meta-progression unlocks. Cost 0 means the unlock is earned only through a story.
import { UnlockKind, type UnlockDef } from '../core/content/story';
import { AugmentId, BossId, UnitId, UnlockId, WorldId } from './ids';

export const UNLOCKS: readonly UnlockDef[] = [
  { id: UnlockId.Lamplighter, kind: UnlockKind.Unit, targetId: UnitId.Lamplighter, cost: 0 },
  { id: UnlockId.RealmYs, kind: UnlockKind.Realm, targetId: WorldId.SunkenRuins, cost: 0 },
  { id: UnlockId.Atlantis, kind: UnlockKind.Realm, targetId: WorldId.ClockworkAtlantis, cost: 0 },
  { id: UnlockId.SleeperEnding, kind: UnlockKind.Codex, targetId: BossId.Sleeper, cost: 0 },
  { id: UnlockId.Ironclad, kind: UnlockKind.Unit, targetId: UnitId.Ironclad, cost: 60 },
  { id: UnlockId.StormSerpent, kind: UnlockKind.Unit, targetId: UnitId.StormSerpent, cost: 90 },
  { id: UnlockId.GoldenTide, kind: UnlockKind.Augment, targetId: AugmentId.GoldenTide, cost: 50 },
  { id: UnlockId.PantheonsFavor, kind: UnlockKind.Augment, targetId: AugmentId.PantheonsFavor, cost: 100 },
];
