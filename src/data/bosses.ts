// The four bosses: body parts on the enemy half of the board and HP-gated phases.
import { TargetRule as T } from '../core/content/effects';
import { StatKey as S } from '../core/content/stats';
import type { BossDef } from '../core/content/wave';
import { HazardPattern as P, HazardSide, type HazardDef } from '../core/content/world';
import { blind, buff, charm, healBlock, knockback, magic, mul, phys, poison, sec, stun, summon } from './fx';
import { BossId, HazardId as H, PartId, UnitId as U } from './ids';

const hz = (id: string, every: number, pattern: P, count: number, effects: HazardDef['effects'], telegraph = 1.25): HazardDef => ({
  id,
  everyTicks: sec(every),
  telegraphTicks: sec(telegraph),
  pattern,
  count,
  side: HazardSide.Player,
  effects,
});

export const BOSSES: readonly BossDef[] = [
  {
    id: BossId.Kraken,
    color: '#7A1F2B',
    accent: '#D7263D',
    partBreakDamage: 0.12,
    parts: [
      { partId: PartId.Core, unitId: U.KrakenHead, col: 3, row: 1, core: true },
      { partId: PartId.LeftTentacle, unitId: U.KrakenTentacle, col: 1, row: 3 },
      { partId: PartId.MidTentacle, unitId: U.KrakenTentacle, col: 3, row: 3 },
      { partId: PartId.RightTentacle, unitId: U.KrakenTentacle, col: 5, row: 3 },
    ],
    phases: [
      { hpBelow: 1, onEnter: [], hazards: [hz(H.KrakenInk, 6, P.Random, 3, [blind(2)])] },
      {
        hpBelow: 0.5,
        onEnter: [{ target: T.Self, effects: [summon(U.InkSpawn, 2)] }],
        hazards: [hz(H.KrakenInk, 5, P.Random, 4, [blind(2)]), hz(H.KrakenSlam, 7, P.Column, 1, [magic(160), knockback(1)])],
      },
    ],
  },
  {
    id: BossId.Jormungandr,
    color: '#1F5A3A',
    accent: '#39FF9E',
    partBreakDamage: 0.1,
    parts: [
      { partId: PartId.Core, unitId: U.JormungandrHead, col: 3, row: 1, core: true },
      { partId: PartId.LeftCoil, unitId: U.JormungandrCoil, col: 1, row: 3 },
      { partId: PartId.RightCoil, unitId: U.JormungandrCoil, col: 5, row: 3 },
      { partId: PartId.Tail, unitId: U.JormungandrTail, col: 6, row: 0 },
    ],
    phases: [
      { hpBelow: 1, onEnter: [], hazards: [hz(H.CoilCrush, 7, P.Column, 1, [magic(200), stun(1)])] },
      { hpBelow: 0.66, onEnter: [], hazards: [hz(H.PoisonTide, 6, P.Row, 1, [poison(70, 4)], 1.5)] },
      {
        hpBelow: 0.33,
        onEnter: [{ target: T.AllEnemies, effects: [stun(1), magic(150)] }],
        hazards: [hz(H.Whirlpool, 5, P.Densest, 7, [magic(260)]), hz(H.PoisonTide, 8, P.Row, 1, [poison(70, 4)], 1.5)],
        partMods: [mul(S.AttackSpeed, 0.3)],
      },
    ],
  },
  {
    id: BossId.Quetzalcoatl,
    color: '#3A2470',
    accent: '#3DF0FF',
    partBreakDamage: 0.1,
    parts: [
      { partId: PartId.Core, unitId: U.QuetzalHead, col: 3, row: 0, core: true },
      { partId: PartId.LeftWing, unitId: U.QuetzalWing, col: 0, row: 2 },
      { partId: PartId.RightWing, unitId: U.QuetzalWing, col: 6, row: 2 },
      { partId: PartId.Tail, unitId: U.QuetzalTail, col: 3, row: 3 },
    ],
    phases: [
      { hpBelow: 1, onEnter: [], hazards: [hz(H.SkyLightning, 5, P.Densest, 1, [magic(300)])] },
      {
        hpBelow: 0.6,
        onEnter: [{ target: T.AllEnemies, effects: [magic(180), knockback(1)] }],
        hazards: [hz(H.Gale, 6, P.Row, 1, [magic(160), knockback(1)]), hz(H.SkyLightning, 6, P.Densest, 1, [magic(300)])],
      },
      {
        hpBelow: 0.25,
        onEnter: [{ target: T.AllEnemies, effects: [stun(1.5)] }],
        hazards: [hz(H.Downpour, 4, P.Column, 2, [magic(220)]), hz(H.SkyLightning, 5, P.Densest, 7, [magic(220)])],
        partMods: [mul(S.AttackSpeed, 0.4)],
      },
    ],
  },
  {
    id: BossId.Sleeper,
    color: '#221238',
    accent: '#B6FF3D',
    partBreakDamage: 0.08,
    parts: [
      { partId: PartId.Core, unitId: U.SleeperEye, col: 3, row: 1, core: true },
      { partId: PartId.LeftTentacle, unitId: U.SleeperTendril, col: 1, row: 2 },
      { partId: PartId.MidTentacle, unitId: U.SleeperTendril, col: 3, row: 3 },
      { partId: PartId.RightTentacle, unitId: U.SleeperTendril, col: 5, row: 2 },
    ],
    phases: [
      { hpBelow: 1, onEnter: [], hazards: [hz(H.DreamGaze, 6, P.Random, 3, [magic(200), blind(2)])] },
      {
        hpBelow: 0.5,
        onEnter: [{ target: T.AllEnemies, effects: [buff([mul(S.AttackSpeed, -0.25)], 6)] }],
        hazards: [hz(H.Madness, 7, P.Random, 2, [charm(3)]), hz(H.DreamGaze, 5, P.Random, 3, [magic(220)])],
        partMods: [mul(S.AttackDamage, 0.3)],
      },
    ],
  },
  {
    id: BossId.Scylla,
    color: '#1F4D4A',
    accent: '#9CFFDD',
    partBreakDamage: 0.12,
    parts: [
      { partId: PartId.Core, unitId: U.ScyllaHag, col: 3, row: 1, core: true },
      { partId: PartId.LeftHound, unitId: U.EelHound, col: 1, row: 3 },
      { partId: PartId.MidHound, unitId: U.EelHound, col: 3, row: 3 },
      { partId: PartId.RightHound, unitId: U.EelHound, col: 5, row: 3 },
    ],
    phases: [
      { hpBelow: 1, onEnter: [], hazards: [hz(H.StraitSnap, 6, P.Column, 1, [phys(170, 0.4), stun(0.5)])] },
      {
        hpBelow: 0.55,
        onEnter: [],
        hazards: [hz(H.StraitSnap, 6, P.Column, 1, [phys(170, 0.4), stun(0.5)]), hz(H.Charybdis, 5, P.Densest, 1, [magic(200), knockback(1)])],
        partMods: [mul(S.AttackSpeed, 0.3)],
      },
    ],
  },
  {
    id: BossId.Leviathan,
    color: '#1B1F4A',
    accent: '#7FB2FF',
    partBreakDamage: 0.1,
    parts: [
      { partId: PartId.Core, unitId: U.LeviathanHead, col: 3, row: 1, core: true },
      { partId: PartId.LeftFin, unitId: U.LeviathanFin, col: 1, row: 3 },
      { partId: PartId.RightFin, unitId: U.LeviathanFin, col: 5, row: 3 },
      { partId: PartId.Tail, unitId: U.LeviathanFluke, col: 6, row: 0 },
    ],
    phases: [
      { hpBelow: 1, onEnter: [], hazards: [hz(H.SonarPulse, 6, P.Random, 4, [blind(2.5)])] },
      {
        hpBelow: 0.66,
        onEnter: [],
        hazards: [hz(H.SonarPulse, 6, P.Random, 3, [blind(2.5)]), hz(H.TidalWave, 6, P.Row, 1, [magic(200), knockback(1)], 1.5)],
      },
      {
        hpBelow: 0.3,
        onEnter: [
          { target: T.AllEnemies, effects: [stun(1)] },
          { target: T.Self, effects: [summon(U.Remora, 2)] },
        ],
        hazards: [hz(H.SwallowCrush, 5, P.Densest, 1, [magic(260)]), hz(H.TidalWave, 7, P.Row, 1, [magic(200), knockback(1)], 1.5)],
        partMods: [mul(S.AttackDamage, 0.2)],
      },
    ],
  },
  {
    id: BossId.Tiamat,
    color: '#5A1A2A',
    accent: '#FFD9C9',
    partBreakDamage: 0.1,
    parts: [
      { partId: PartId.Core, unitId: U.TiamatHeart, col: 3, row: 1, core: true },
      { partId: PartId.SaltHead, unitId: U.SaltHead, col: 1, row: 3 },
      { partId: PartId.SweetHead, unitId: U.SweetHead, col: 5, row: 3 },
      { partId: PartId.BrineCoil, unitId: U.BrineCoil, col: 3, row: 3 },
    ],
    phases: [
      {
        hpBelow: 1,
        onEnter: [],
        hazards: [hz(H.SaltBrine, 5, P.Row, 1, [poison(70, 4)], 1.5), hz(H.SweetBrine, 5, P.Row, 1, [magic(240), healBlock(4)], 1.5)],
      },
      {
        hpBelow: 0.6,
        onEnter: [{ target: T.Self, effects: [summon(U.BrineSpawn, 2)] }],
        hazards: [hz(H.SaltBrine, 5, P.Row, 1, [poison(70, 4)], 1.5), hz(H.SweetBrine, 5, P.Row, 1, [magic(240), healBlock(4)], 1.5)],
      },
      {
        hpBelow: 0.25,
        onEnter: [{ target: T.AllEnemies, effects: [magic(200)] }],
        hazards: [hz(H.PrimordialTide, 5, P.Densest, 7, [magic(340)]), hz(H.SaltBrine, 6, P.Row, 1, [poison(70, 4)], 1.5)],
        partMods: [mul(S.AttackSpeed, 0.4)],
      },
    ],
  },
];
