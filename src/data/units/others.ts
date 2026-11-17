// Units that are never sold: summons, wave enemies and boss parts.
import { TargetRule as T, type AbilityDef } from '../../core/content/effects';
import { StatKey as S, type BaseStats } from '../../core/content/stats';
import { BodyShape, Gear, UnitRole, type UnitDef, type UnitLook } from '../../core/content/unit';
import { add, areaEnemies, blind, buff, heal, knockback, magic, mul, phys, poison, shield, stun, summon } from '../fx';
import { UnitId as U } from '../ids';
import { Arch, archStats } from './archetypes';

const ENEMY_TRIM = '#C2364B';

function npc(
  id: string,
  role: UnitRole,
  stats: BaseStats,
  look: Omit<UnitLook, 'trim'> & { trim?: string },
  ability?: AbilityDef,
  immobile = false,
): UnitDef {
  return { id, role, cost: 0, traits: [], stats, ability, look: { trim: ENEMY_TRIM, ...look }, immobile };
}

const enemy = (id: string, arch: Arch, tier: number, look: Omit<UnitLook, 'trim'>, ability?: AbilityDef, stats: Partial<BaseStats> = {}): UnitDef =>
  npc(id, UnitRole.Enemy, { ...archStats(arch, tier), ...stats }, look, ability);

const part = (id: string, stats: BaseStats, look: Omit<UnitLook, 'trim'>, ability?: AbilityDef): UnitDef =>
  npc(id, UnitRole.BossPart, stats, look, ability, true);

const SUMMONS: readonly UnitDef[] = [
  npc(U.DrownedCrew, UnitRole.Summon, { ...archStats(Arch.Fighter, 1), hp: 380, attackDamage: 40 }, { shape: BodyShape.Humanoid, gear: Gear.Sword, primary: '#8FA3B8', secondary: '#2C3E50', trim: '#F2CC6B' }),
  npc(U.BrassDrone, UnitRole.Summon, { ...archStats(Arch.Marksman, 1), hp: 300, attackDamage: 35 }, { shape: BodyShape.Construct, gear: Gear.None, primary: '#D9A441', secondary: '#6B4A1A', trim: '#F2CC6B', scale: 0.7 }),
  npc(U.WeakSpirit, UnitRole.Summon, { ...archStats(Arch.Fighter, 1), hp: 220, attackDamage: 25 }, { shape: BodyShape.Blob, gear: Gear.None, primary: '#E8F4FF', secondary: '#9AD8FF', trim: '#FFFFFF', scale: 0.75 }),
  npc(U.InkSpawn, UnitRole.Summon, { ...archStats(Arch.Fighter, 1), hp: 320, attackDamage: 38 }, { shape: BodyShape.Blob, gear: Gear.None, primary: '#161616', secondary: '#3F7CAC', scale: 0.7 }),
];

const ENEMIES: readonly UnitDef[] = [
  enemy(U.ReefCrab, Arch.Tank, 1, { shape: BodyShape.Beast, gear: Gear.None, primary: '#E0563A', secondary: '#7A2414', scale: 0.85 }),
  enemy(U.NeedleFish, Arch.Marksman, 1, { shape: BodyShape.Beast, gear: Gear.None, primary: '#9AD8FF', secondary: '#2C6E91', scale: 0.75 }),
  enemy(U.StingJelly, Arch.Mage, 1, { shape: BodyShape.Blob, gear: Gear.None, primary: '#FF7BD5', secondary: '#7DF9FF' }, { target: T.CurrentTarget, effects: [magic(150), stun(0.5)] }),
  enemy(U.KelpCreeper, Arch.Bruiser, 1, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#2F6B45', secondary: '#D7F25C' }, { target: T.CurrentTarget, effects: [poison(30, 4)] }),
  enemy(U.DrownedRaider, Arch.Fighter, 2, { shape: BodyShape.Humanoid, gear: Gear.Sword, primary: '#5E7A78', secondary: '#2A3F42' }, { target: T.CurrentTarget, effects: [phys(120, 0.5)] }),
  enemy(U.RaiderHarpooner, Arch.Marksman, 2, { shape: BodyShape.Humanoid, gear: Gear.Bow, primary: '#5E7A78', secondary: '#8A6A3A' }, { target: T.FarthestEnemy, effects: [phys(140), stun(0.5)] }),
  enemy(U.MoraySentinel, Arch.Bruiser, 2, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#4FA3A0', secondary: '#0F2A1C' }, { target: T.CurrentTarget, effects: [phys(160, 0.6)] }),
  enemy(U.AnglerLurker, Arch.Fighter, 3, { shape: BodyShape.Beast, gear: Gear.Lantern, primary: '#1E3B5C', secondary: '#39FF9E' }, { target: T.LowestHpEnemy, effects: [phys(200, 0.6)] }),
  enemy(U.SiltGolem, Arch.Tank, 3, { shape: BodyShape.Construct, gear: Gear.None, primary: '#8A6A3A', secondary: '#2E2114', scale: 1.15 }, { target: T.Self, effects: [shield(400, 4), areaEnemies(1, stun(1))] }),
  enemy(U.ChoirSinger, Arch.Support, 3, { shape: BodyShape.Robed, gear: Gear.Staff, primary: '#9AD8FF', secondary: '#F2E6A8' }, { target: T.DensestEnemy, effects: [areaEnemies(1, stun(1), magic(120))] }),
  enemy(U.TideWraith, Arch.Mage, 3, { shape: BodyShape.Blob, gear: Gear.None, primary: '#B6FF3D', secondary: '#4A2F7A' }, { target: T.CurrentTarget, effects: [magic(260), blind(1.5)] }),
  enemy(U.SerpentCultist, Arch.Support, 3, { shape: BodyShape.Robed, gear: Gear.Staff, primary: '#39D98A', secondary: '#0A1A12' }, { target: T.LowestHpAlly, effects: [heal(280)] }),
  enemy(U.StormHawk, Arch.Marksman, 4, { shape: BodyShape.Beast, gear: Gear.None, primary: '#3DF0FF', secondary: '#6B4FC4' }, { target: T.RandomEnemy, effects: [magic(240)] }),
  enemy(U.JadeGuardian, Arch.Tank, 4, { shape: BodyShape.Construct, gear: Gear.Shield, primary: '#2DE0C0', secondary: '#1A0F33', scale: 1.15 }, { target: T.Self, effects: [shield(600, 5), buff([add(S.Resist, 40)], 5)] }),
  enemy(U.BoneEater, Arch.Bruiser, 5, { shape: BodyShape.Beast, gear: Gear.None, primary: '#F2E3D5', secondary: '#39FF9E', scale: 1.4 }, { target: T.Self, effects: [areaEnemies(1, phys(300, 1)), heal(0, 0.15)] }, { hp: 4200 }),
  enemy(U.VaultSentinel, Arch.Tank, 4, { shape: BodyShape.Construct, gear: Gear.Trident, primary: '#E0A458', secondary: '#1B2A6B', scale: 1.2 }, { target: T.CurrentTarget, effects: [phys(220, 1), knockback(1)] }),
];

const CORE: BaseStats = { hp: 6000, attackDamage: 110, attackSpeed: 0.55, range: 3, armor: 50, resist: 50, maxMana: 120, startMana: 30 };
const LIMB: BaseStats = { hp: 1800, attackDamage: 80, attackSpeed: 0.7, range: 2, armor: 40, resist: 30, maxMana: 100, startMana: 0 };

const BOSS_PARTS: readonly UnitDef[] = [
  part(U.KrakenHead, { ...CORE, hp: 3800, attackDamage: 85 }, { shape: BodyShape.Beast, gear: Gear.None, primary: '#7A1F2B', secondary: '#D7263D', scale: 1.8 }, { target: T.DensestEnemy, effects: [areaEnemies(1, magic(220), blind(2))] }),
  part(U.KrakenTentacle, { ...LIMB, hp: 1100, attackDamage: 60 }, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#7A1F2B', secondary: '#E9E4D8', scale: 1.3 }, { target: T.CurrentTarget, effects: [phys(140), knockback(1)] }),
  part(U.JormungandrHead, CORE, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#1F5A3A', secondary: '#39FF9E', scale: 2 }, { target: T.DensestEnemy, effects: [areaEnemies(1, poison(80, 4), magic(200))] }),
  part(U.JormungandrCoil, LIMB, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#1F5A3A', secondary: '#0A1A12', scale: 1.5 }, { target: T.Self, effects: [areaEnemies(1, phys(180), stun(1))] }),
  part(U.JormungandrTail, { ...LIMB, range: 3 }, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#1F5A3A', secondary: '#B6FF3D', scale: 1.2 }, { target: T.FarthestEnemy, effects: [phys(200), knockback(1)] }),
  part(U.QuetzalHead, { ...CORE, hp: 8000, attackDamage: 130, range: 4 }, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#3DF0FF', secondary: '#FFD23F', scale: 2 }, { target: T.AllEnemies, effects: [magic(160)] }),
  part(U.QuetzalWing, { ...LIMB, hp: 2400, range: 3 }, { shape: BodyShape.Beast, gear: Gear.None, primary: '#2DE0C0', secondary: '#6B4FC4', scale: 1.5 }, { target: T.RandomEnemy, effects: [magic(220), knockback(1)] }),
  part(U.QuetzalTail, { ...LIMB, hp: 2000 }, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#FFD23F', secondary: '#3A2470', scale: 1.2 }, { target: T.Self, effects: [buff([mul(S.AttackSpeed, 0.5)], 5)] }),
  part(U.SleeperEye, { ...CORE, hp: 10000, attackDamage: 140, range: 5 }, { shape: BodyShape.Blob, gear: Gear.None, primary: '#B6FF3D', secondary: '#4A2F7A', scale: 2.2 }, { target: T.RandomEnemy, effects: [magic(300), stun(1)] }),
  part(U.SleeperTendril, { ...LIMB, hp: 2600 }, { shape: BodyShape.Serpent, gear: Gear.None, primary: '#FF3DCB', secondary: '#221238', scale: 1.4 }, { target: T.Self, effects: [summon(U.InkSpawn, 1)] }),
];

export const OTHER_UNITS: readonly UnitDef[] = [...SUMMONS, ...ENEMIES, ...BOSS_PARTS];
