// The twenty worlds: palette tokens, background motif and board rule (copied from the worlds mockup).
import { StatKey as S } from '../core/content/stats';
import {
  FeatureKind as F,
  HazardPattern,
  HazardSide,
  Motif as M,
  RuleKind as R,
  type BoardRule,
  type HazardDef,
  type WorldDef,
} from '../core/content/world';
import { add, blind, buff, magic, mul, sec, stun } from './fx';
import { HazardId, UnitId, WorldId as W, type WorldId } from './ids';
import { gradeOf } from './worldGrades';

const hazard = (id: string, every: number, telegraph: number, pattern: HazardPattern, count: number, effects: HazardDef['effects']): BoardRule => ({
  kind: R.Hazard,
  hazard: { id, everyTicks: sec(every), telegraphTicks: sec(telegraph), pattern, count, side: HazardSide.Both, effects },
});

type Row = [id: string, motif: M, palette: [string, string, string, string, string], depth: number, rule: BoardRule, realm?: boolean];

const ROWS: Row[] = [
  [W.SunlitShallows, M.Coral, ['#BDF3E4', '#1FA7A8', '#0E5C6B', '#FFB347', '#FF6F91'], 0.05, { kind: R.None }],
  [W.KelpMaze, M.Kelp, ['#7FB77E', '#2F6B45', '#0F2A1C', '#D7F25C', '#FF9E57'], 0.2, { kind: R.Features, feature: F.Kelp, count: 6, value: 0 }],
  [W.SunkenRuins, M.Ruins, ['#8FC3E0', '#2C6E91', '#102B45', '#F2E6A8', '#9AD8FF'], 0.4, { kind: R.Features, feature: F.Pillar, count: 4, value: 20 }],
  [W.TwilightZone, M.Jelly, ['#2B3F7A', '#141B3A', '#070A1C', '#7DF9FF', '#FF7BD5'], 0.55, hazard(HazardId.Jellyfish, 4, 1, HazardPattern.Random, 3, [magic(110), stun(0.5)])],
  [W.HadalTrench, M.Spires, ['#1E3B5C', '#0C1A2B', '#05070D', '#39FF9E', '#C13CFF'], 0.85, { kind: R.RangeCap, range: 3 }],
  [W.HydrothermalForge, M.Vents, ['#5A2A1A', '#2A1410', '#0D0706', '#FF6A1F', '#FFD23F'], 0.7, hazard(HazardId.Vent, 8, 1.5, HazardPattern.Marked, 4, [magic(260)])],
  [W.FrozenAbyss, M.Ice, ['#E6F7FF', '#7FC4E0', '#1B4A6B', '#B8F2FF', '#FF8FB1'], 0.6, { kind: R.FirstHit, effects: [buff([mul(S.AttackSpeed, -0.3), mul(S.MoveSpeed, -0.3)], 3)] }],
  [W.CoralNecropolis, M.Bones, ['#F2E3D5', '#C9A9A0', '#4A3340', '#FF5E7E', '#7FE0D0'], 0.3, { kind: R.Revive, unitId: UnitId.WeakSpirit }],
  [W.ClockworkAtlantis, M.Ruins, ['#6FD6C8', '#1F7A78', '#0C2F33', '#F2CC6B', '#FF8A3D'], 0.9, { kind: R.Features, feature: F.Gear, count: 6, value: 0 }, true],
  [W.DrownedCity, M.Spires, ['#5E7A78', '#2A3F42', '#0E171A', '#FFB84D', '#6FE3FF'], 0.5, { kind: R.RowLanes, moveSpeedBonus: 0.6 }],
  [W.SargassoGraveyard, M.Ship, ['#D9C9A0', '#8A6A3A', '#2E2114', '#E0563A', '#8FD0B0'], 0.1, { kind: R.Features, feature: F.Wreck, count: 6, value: 0 }],
  [W.StormDomain, M.Pyramid, ['#6B4FC4', '#3A2470', '#1A0F33', '#3DF0FF', '#FFD23F'], 0, hazard(HazardId.Lightning, 6, 1.25, HazardPattern.Densest, 1, [magic(280)])],
  [W.WhalefallMeadow, M.Bones, ['#F5C6D0', '#6A7FB0', '#141C3A', '#FFE08A', '#FF7A9E'], 0.75, { kind: R.HealLowest, everyTicks: sec(1), pctMaxHp: 0.02 }],
  [W.BioluminescentCaverns, M.Coral, ['#1A2150', '#141A42', '#05061A', '#00F5D4', '#F15BB5'], 0.8, { kind: R.Features, feature: F.Glow, count: 6, value: 20 }],
  [W.PoseidonsVault, M.Ruins, ['#E0A458', '#1B2A6B', '#0A1030', '#F2CC6B', '#E8552D'], 1, { kind: R.Features, feature: F.Treasure, count: 4, value: 0 }, true],
  [W.InkSea, M.Tentacle, ['#E9E4D8', '#8C8A84', '#161616', '#D7263D', '#3F7CAC'], 0.35, hazard(HazardId.InkCloud, 5, 1, HazardPattern.Random, 4, [blind(2)])],
  [W.MirrorLagoon, M.Jelly, ['#FFD6E8', '#B8A9F0', '#3B2F7A', '#FFF3B0', '#7DE2D1'], 0.15, { kind: R.Mirror }],
  [W.BloodTide, M.Kelp, ['#E8806E', '#6A1B3A', '#1A0610', '#FFD23F', '#4DE1C1'], 0.65, { kind: R.GlobalMods, mods: [add(S.Omnivamp, 15)] }],
  [W.SleepersThreshold, M.Tentacle, ['#4A2F7A', '#221238', '#0A0612', '#B6FF3D', '#FF3DCB'], 0.95, { kind: R.Charm, everyTicks: sec(6), durationTicks: sec(3) }],
  [W.TiamatsBrine, M.Vents, ['#E3C98A', '#3F8F8A', '#1F2E2B', '#2DE0C0', '#E26D3D'], 0.9, { kind: R.Features, feature: F.Brine, count: 5, value: 0 }],
];

/** Text lives at `world.<id>.name|style|mood|rule`. */
export const WORLDS: readonly WorldDef[] = ROWS.map(([id, motif, [top, mid, base, accentA, accentB], depth, rule, realm]) => ({
  id,
  motif,
  palette: { top, mid, base, accentA, accentB },
  grade: gradeOf(id as WorldId),
  depth,
  rule,
  realm,
}));
