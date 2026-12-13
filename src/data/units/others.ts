// Units that are never sold: summons, wave enemies and boss parts.
import { TargetRule as T, type AbilityDef } from '../../core/content/effects';
import { StatKey as S, type BaseStats } from '../../core/content/stats';
import { AttackStyle as St, BodyPlan as B, Extra as X, HeadPart as Hd, UnitRole, WeaponPart as Wp, type RigLook, type UnitDef } from '../../core/content/unit';
import { add, areaEnemies, blind, buff, heal, healBlock, knockback, magic, mul, phys, poison, shield, stun, summon } from '../fx';
import { UnitId as U } from '../ids';
import { Arch, archStats, materialsFrom } from './archetypes';

/** Compact look row: body, head, weapon and style, coloured from two hex colours. */
function look(body: B, head: Hd, weapon: Wp, style: St, primary: string, secondary: string, more: Partial<RigLook> = {}): RigLook {
  return { body, head, weapon, style, materials: materialsFrom(primary, secondary), accent: secondary, extras: [], ...more };
}

function npc(id: string, role: UnitRole, stats: BaseStats, rig: RigLook, ability?: AbilityDef, immobile = false): UnitDef {
  return { id, role, cost: 0, traits: [], stats, ability, look: rig, immobile };
}

const enemy = (id: string, arch: Arch, tier: number, rig: RigLook, ability?: AbilityDef, stats: Partial<BaseStats> = {}): UnitDef =>
  npc(id, UnitRole.Enemy, { ...archStats(arch, tier), ...stats }, rig, ability);

const part = (id: string, stats: BaseStats, rig: RigLook, ability?: AbilityDef): UnitDef => npc(id, UnitRole.BossPart, stats, rig, ability, true);

const SUMMONS: readonly UnitDef[] = [
  npc(U.DrownedCrew, UnitRole.Summon, { ...archStats(Arch.Fighter, 1), hp: 380, attackDamage: 40 }, look(B.Humanoid, Hd.Skull, Wp.Cutlass, St.Melee, '#8FA3B8', '#2C3E50', { extras: [X.Kelp] })),
  npc(U.BrassDrone, UnitRole.Summon, { ...archStats(Arch.Marksman, 1), hp: 300, attackDamage: 35 }, look(B.Fish, Hd.Helm, Wp.None, St.Shoot, '#D9A441', '#6B4A1A', { extras: [X.Fins], scale: 0.9 })),
  npc(U.WeakSpirit, UnitRole.Summon, { ...archStats(Arch.Fighter, 1), hp: 220, attackDamage: 25 }, look(B.Blob, Hd.Jelly, Wp.None, St.Cast, '#E8F4FF', '#9AD8FF', { scale: 0.75 })),
  npc(U.InkSpawn, UnitRole.Summon, { ...archStats(Arch.Fighter, 1), hp: 320, attackDamage: 38 }, look(B.Blob, Hd.Jelly, Wp.None, St.Melee, '#2A2A30', '#3F7CAC', { scale: 0.7 })),
  npc(U.Remora, UnitRole.Summon, { ...archStats(Arch.Fighter, 1), hp: 260, attackDamage: 30 }, look(B.Fish, Hd.Fish, Wp.None, St.Melee, '#2B2F6A', '#B8C8FF', { extras: [X.Fins], scale: 0.7 })),
  npc(U.BrineSpawn, UnitRole.Summon, { ...archStats(Arch.Fighter, 1), hp: 320, attackDamage: 38 }, look(B.Blob, Hd.Jelly, Wp.None, St.Melee, '#8A2A3E', '#E9EEF2', { scale: 0.7 })),
];

const ENEMIES: readonly UnitDef[] = [
  enemy(U.ReefCrab, Arch.Tank, 1, look(B.Crab, Hd.Crab, Wp.Claws, St.Melee, '#E0563A', '#7A2414', { scale: 0.85 })),
  enemy(U.NeedleFish, Arch.Marksman, 1, look(B.Fish, Hd.Eel, Wp.None, St.Shoot, '#9AD8FF', '#2C6E91', { extras: [X.Fins], scale: 0.75 })),
  enemy(U.StingJelly, Arch.Mage, 1, look(B.Blob, Hd.Jelly, Wp.None, St.Cast, '#FF7BD5', '#7DF9FF'), { target: T.CurrentTarget, effects: [magic(150), stun(0.5)] }),
  enemy(U.KelpCreeper, Arch.Bruiser, 1, look(B.Serpent, Hd.Eel, Wp.None, St.Melee, '#2F6B45', '#D7F25C', { extras: [X.Kelp] }), { target: T.CurrentTarget, effects: [poison(30, 4)] }),
  enemy(U.DrownedRaider, Arch.Fighter, 2, look(B.Humanoid, Hd.Skull, Wp.Cutlass, St.Melee, '#5E7A78', '#2A3F42', { extras: [X.Kelp, X.Cape] }), { target: T.CurrentTarget, effects: [phys(120, 0.5)] }),
  enemy(U.RaiderHarpooner, Arch.Marksman, 2, look(B.Humanoid, Hd.Skull, Wp.Harpoon, St.Shoot, '#5E7A78', '#8A6A3A', { extras: [X.Kelp] }), { target: T.FarthestEnemy, effects: [phys(140), stun(0.5)] }),
  enemy(U.MoraySentinel, Arch.Bruiser, 2, look(B.Serpent, Hd.Eel, Wp.None, St.Melee, '#4FA3A0', '#0F2A1C', { extras: [X.Fins] }), { target: T.CurrentTarget, effects: [phys(160, 0.6)] }),
  enemy(U.AnglerLurker, Arch.Fighter, 3, look(B.Fish, Hd.Angler, Wp.None, St.Melee, '#1E3B5C', '#39FF9E', { extras: [X.Fins] }), { target: T.LowestHpEnemy, effects: [phys(200, 0.6)] }),
  enemy(U.SiltGolem, Arch.Tank, 3, look(B.Brute, Hd.Knight, Wp.Claws, St.Melee, '#8A6A3A', '#2E2114', { extras: [X.Spikes, X.Pauldrons], scale: 1.15 }), { target: T.Self, effects: [shield(400, 4), areaEnemies(1, stun(1))] }),
  enemy(U.ChoirSinger, Arch.Support, 3, look(B.Robed, Hd.Siren, Wp.Staff, St.Cast, '#9AD8FF', '#F2E6A8'), { target: T.DensestEnemy, effects: [areaEnemies(1, stun(1), magic(120))] }),
  enemy(U.TideWraith, Arch.Mage, 3, look(B.Blob, Hd.Jelly, Wp.None, St.Cast, '#9CD62E', '#4A2F7A'), { target: T.CurrentTarget, effects: [magic(260), blind(1.5)] }),
  enemy(U.SerpentCultist, Arch.Support, 3, look(B.Robed, Hd.Eel, Wp.Staff, St.Cast, '#39D98A', '#0A1A12'), { target: T.LowestHpAlly, effects: [heal(280)] }),
  enemy(U.StormHawk, Arch.Marksman, 4, look(B.Fish, Hd.Fish, Wp.None, St.Cast, '#3DF0FF', '#6B4FC4', { extras: [X.Fins, X.Crest] }), { target: T.RandomEnemy, effects: [magic(240)] }),
  enemy(U.JadeGuardian, Arch.Tank, 4, look(B.Brute, Hd.Knight, Wp.Trident, St.Melee, '#2DE0C0', '#1A0F33', { extras: [X.Shield, X.Pauldrons, X.Crest], scale: 1.15 }), { target: T.Self, effects: [shield(600, 5), buff([add(S.Resist, 40)], 5)] }),
  enemy(U.BoneEater, Arch.Bruiser, 5, look(B.Fish, Hd.Shark, Wp.None, St.Melee, '#F2E3D5', '#39FF9E', { extras: [X.Spikes], scale: 1.4 }), { target: T.Self, effects: [areaEnemies(1, phys(300, 1)), heal(0, 0.15)] }, { hp: 4200 }),
  enemy(U.VaultSentinel, Arch.Tank, 4, look(B.Brute, Hd.Knight, Wp.Trident, St.Melee, '#E0A458', '#1B2A6B', { extras: [X.Pauldrons, X.Crest], scale: 1.2 }), { target: T.CurrentTarget, effects: [phys(220, 1), knockback(1)] }),
];

const CORE: BaseStats = { hp: 6000, attackDamage: 110, attackSpeed: 0.55, range: 3, armor: 50, resist: 50, maxMana: 120, startMana: 30 };
const LIMB: BaseStats = { hp: 1800, attackDamage: 80, attackSpeed: 0.7, range: 2, armor: 40, resist: 30, maxMana: 100, startMana: 0 };

const BOSS_PARTS: readonly UnitDef[] = [
  part(U.KrakenHead, { ...CORE, hp: 3800, attackDamage: 85 }, look(B.Blob, Hd.Jelly, Wp.None, St.Cast, '#7A1F2B', '#D7263D', { extras: [X.Spikes], scale: 1.8 }), { target: T.DensestEnemy, effects: [areaEnemies(1, magic(220), blind(2))] }),
  part(U.KrakenTentacle, { ...LIMB, hp: 1100, attackDamage: 60 }, look(B.Serpent, Hd.Eel, Wp.None, St.Melee, '#7A1F2B', '#E9E4D8', { scale: 1.3 }), { target: T.CurrentTarget, effects: [phys(140), knockback(1)] }),
  part(U.JormungandrHead, CORE, look(B.Serpent, Hd.Shark, Wp.None, St.Cast, '#1F5A3A', '#39FF9E', { extras: [X.Fins, X.Crest], scale: 2 }), { target: T.DensestEnemy, effects: [areaEnemies(1, poison(80, 4), magic(200))] }),
  part(U.JormungandrCoil, LIMB, look(B.Serpent, Hd.Eel, Wp.None, St.Melee, '#1F5A3A', '#0A1A12', { extras: [X.Spikes], scale: 1.5 }), { target: T.Self, effects: [areaEnemies(1, phys(180), stun(1))] }),
  part(U.JormungandrTail, { ...LIMB, range: 3 }, look(B.Serpent, Hd.Eel, Wp.None, St.Melee, '#1F5A3A', '#B6FF3D', { scale: 1.2 }), { target: T.FarthestEnemy, effects: [phys(200), knockback(1)] }),
  part(U.QuetzalHead, { ...CORE, hp: 8000, attackDamage: 130, range: 4 }, look(B.Serpent, Hd.Shark, Wp.None, St.Cast, '#3DF0FF', '#FFD23F', { extras: [X.Crest, X.Fins], scale: 2 }), { target: T.AllEnemies, effects: [magic(160)] }),
  part(U.QuetzalWing, { ...LIMB, hp: 2400, range: 3 }, look(B.Fish, Hd.Fish, Wp.None, St.Cast, '#2DE0C0', '#6B4FC4', { extras: [X.Fins], scale: 1.5 }), { target: T.RandomEnemy, effects: [magic(220), knockback(1)] }),
  part(U.QuetzalTail, { ...LIMB, hp: 2000 }, look(B.Serpent, Hd.Eel, Wp.None, St.Melee, '#FFD23F', '#3A2470', { extras: [X.Crest], scale: 1.2 }), { target: T.Self, effects: [buff([mul(S.AttackSpeed, 0.5)], 5)] }),
  part(U.SleeperEye, { ...CORE, hp: 10000, attackDamage: 140, range: 5 }, look(B.Blob, Hd.Jelly, Wp.None, St.Cast, '#B6FF3D', '#4A2F7A', { scale: 2.2 }), { target: T.RandomEnemy, effects: [magic(300), stun(1)] }),
  part(U.SleeperTendril, { ...LIMB, hp: 2600 }, look(B.Blob, Hd.Jelly, Wp.None, St.Melee, '#2A2A30', '#3F7CAC', { scale: 0.7 }), { target: T.Self, effects: [summon(U.InkSpawn, 1)] }),
  part(U.ScyllaHag, { ...CORE, hp: 4200, attackDamage: 85 }, look(B.Robed, Hd.Hood, Wp.None, St.Cast, '#1F4D4A', '#D9CBA3', { extras: [X.Kelp, X.Cape], scale: 1.9 }), { target: T.DensestEnemy, effects: [areaEnemies(1, magic(220), stun(1))] }),
  part(U.EelHound, { ...LIMB, hp: 1100, attackDamage: 70, attackSpeed: 0.8 }, look(B.Serpent, Hd.Eel, Wp.None, St.Melee, '#2F6F66', '#E4DCC4', { extras: [X.Spikes], scale: 1.25 }), { target: T.CurrentTarget, effects: [phys(130), poison(40, 3)] }),
  part(U.LeviathanHead, CORE, look(B.Fish, Hd.Shark, Wp.None, St.Cast, '#1B1F4A', '#E8E4F2', { extras: [X.Fins, X.Crest], scale: 2.2 }), { target: T.DensestEnemy, effects: [areaEnemies(1, phys(160, 0.5), knockback(1))] }),
  part(U.LeviathanFin, { ...LIMB, hp: 1800 }, look(B.Fish, Hd.Fish, Wp.None, St.Melee, '#1B1F4A', '#7FB2FF', { extras: [X.Fins], scale: 1.4 }), { target: T.CurrentTarget, effects: [phys(170, 0.6)] }),
  part(U.LeviathanFluke, { ...LIMB, hp: 2000, range: 3 }, look(B.Serpent, Hd.Fish, Wp.None, St.Melee, '#1B1F4A', '#7FB2FF', { extras: [X.Crest], scale: 1.3 }), { target: T.FarthestEnemy, effects: [phys(200), knockback(1)] }),
  part(U.TiamatHeart, { ...CORE, hp: 8000, attackDamage: 130, range: 4 }, look(B.Serpent, Hd.Shark, Wp.None, St.Cast, '#5A1A2A', '#FFD9C9', { extras: [X.Crest, X.Spikes], scale: 2 }), { target: T.AllEnemies, effects: [magic(160)] }),
  part(U.SaltHead, { ...LIMB, hp: 2400, range: 3 }, look(B.Serpent, Hd.Shark, Wp.None, St.Cast, '#E9EEF2', '#B9C7D6', { extras: [X.Spikes], scale: 1.5 }), { target: T.CurrentTarget, effects: [phys(160, 0.5), poison(50, 4)] }),
  part(U.SweetHead, { ...LIMB, hp: 2400, range: 3 }, look(B.Serpent, Hd.Jelly, Wp.None, St.Cast, '#8A2A3E', '#FFD9C9', { scale: 1.5 }), { target: T.RandomEnemy, effects: [magic(180), healBlock(3)] }),
  part(U.BrineCoil, { ...LIMB, hp: 2000 }, look(B.Serpent, Hd.Eel, Wp.None, St.Melee, '#5A1A2A', '#E9EEF2', { extras: [X.Spikes], scale: 1.5 }), { target: T.CurrentTarget, effects: [phys(160, 0.6), knockback(1)] }),
];

export const OTHER_UNITS: readonly UnitDef[] = [...SUMMONS, ...ENEMIES, ...BOSS_PARTS];
