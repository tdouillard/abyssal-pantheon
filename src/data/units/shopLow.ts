// Shop units of cost 1 and 2.
import { TargetRule as T } from '../../core/content/effects';
import { StatKey as S } from '../../core/content/stats';
import { BodyPlan, Extra, HeadPart, WeaponPart, type UnitDef } from '../../core/content/unit';
import { add, areaEnemies, buff, heal, knockback, magic, mul, phys, poison, shield, stun } from '../fx';
import { TraitId as Tr, UnitId as U } from '../ids';
import { Arch, shopUnit } from './archetypes';

export const SHOP_UNITS_LOW: readonly UnitDef[] = [
  // Cost 1
  shopUnit(U.ReefWarden, 1, [Tr.CoralGuard, Tr.Tidecaller], Arch.Tank, {
    target: T.Self,
    effects: [shield([250, 375, 600], 4), areaEnemies(1, stun(1))],
  }, { look: { extras: [Extra.Carapace, Extra.ClawOffhand, Extra.Pauldrons] } }),
  shopUnit(U.KelpStalker, 1, [Tr.Abyssal, Tr.AncientSerpent], Arch.Fighter, {
    target: T.CurrentTarget,
    effects: [phys([140, 210, 340], 1)],
  }),
  shopUnit(U.TideAcolyte, 1, [Tr.Tidecaller, Tr.Spirit], Arch.Mage, {
    target: T.CurrentTarget,
    effects: [magic([200, 300, 470])],
  }, { look: { head: HeadPart.Jelly } }),
  shopUnit(U.BrassTinker, 1, [Tr.MechDiver, Tr.CoralGuard], Arch.Tank, {
    target: T.Self,
    effects: [shield([180, 270, 430], 4), buff([add(S.Armor, 40)], 4)],
  }),
  shopUnit(U.SquallScout, 1, [Tr.Storm, Tr.MechDiver], Arch.Marksman, {
    target: T.CurrentTarget,
    effects: [areaEnemies(1, magic([110, 165, 260]))],
  }),
  shopUnit(U.DrownedSquire, 1, [Tr.DrownedKnight, Tr.Abyssal], Arch.Bruiser, {
    target: T.Self,
    effects: [heal([150, 225, 360]), buff([mul(S.AttackDamage, 0.3)], 4)],
  }, { look: { body: BodyPlan.Humanoid, weapon: WeaponPart.Cutlass, extras: [Extra.Kelp, Extra.Pauldrons] } }),
  shopUnit(
    U.EelWhelp,
    1,
    [Tr.AncientSerpent, Tr.Leviathankin],
    Arch.Bruiser,
    { target: T.CurrentTarget, effects: [poison([45, 70, 110], 4)] },
    { look: { body: BodyPlan.Serpent, weapon: WeaponPart.None, extras: [Extra.Fins] } },
  ),
  shopUnit(U.ShellSinger, 1, [Tr.Siren, Tr.CoralGuard], Arch.Support, {
    target: T.LowestHpAlly,
    effects: [heal([170, 255, 410])],
  }),
  shopUnit(
    U.WispLantern,
    1,
    [Tr.Spirit, Tr.Storm],
    Arch.Mage,
    { target: T.LowestHpEnemy, effects: [magic([180, 270, 420])] },
    { look: { body: BodyPlan.Blob, weapon: WeaponPart.None, extras: [] } },
  ),
  shopUnit(U.PearlDiver, 1, [Tr.MechDiver, Tr.Tidecaller], Arch.Marksman, {
    target: T.CurrentTarget,
    effects: [phys([40, 60, 100], 1.6)],
  }, { look: { extras: [Extra.Tanks] } }),
  // Cost 2
  shopUnit(U.CoralKnight, 2, [Tr.CoralGuard, Tr.DrownedKnight], Arch.Tank, {
    target: T.Self,
    effects: [areaEnemies(1, stun(1.25), magic([100, 150, 250]))],
  }),
  shopUnit(U.StormCaller, 2, [Tr.Storm, Tr.Tidecaller], Arch.Mage, {
    target: T.DensestEnemy,
    effects: [areaEnemies(1, magic([190, 285, 460]))],
  }),
  shopUnit(U.BrineKnight, 2, [Tr.DrownedKnight, Tr.Leviathankin], Arch.Bruiser, {
    target: T.CurrentTarget,
    effects: [phys([180, 270, 430], 0.5)],
  }),
  shopUnit(U.SirenApprentice, 2, [Tr.Siren, Tr.Spirit], Arch.Mage, {
    target: T.CurrentTarget,
    effects: [stun(1.5), magic([150, 225, 360])],
  }),
  shopUnit(U.DepthCharger, 2, [Tr.MechDiver, Tr.Storm], Arch.Marksman, {
    target: T.FarthestEnemy,
    effects: [areaEnemies(1, phys([160, 240, 400])), knockback(1)],
  }),
  shopUnit(
    U.Mirelurker,
    2,
    [Tr.Abyssal, Tr.Leviathankin],
    Arch.Tank,
    { target: T.Self, effects: [heal(0, 0.2), buff([add(S.Resist, 40)], 5)] },
    { look: { body: BodyPlan.Brute, head: HeadPart.Shark, weapon: WeaponPart.Claws, extras: [Extra.Spikes] } },
  ),
  shopUnit(U.ViperPriest, 2, [Tr.AncientSerpent, Tr.Spirit], Arch.Support, {
    target: T.DensestEnemy,
    effects: [areaEnemies(1, poison([35, 55, 90], 5))],
  }),
  shopUnit(U.Harpooner, 2, [Tr.Abyssal, Tr.MechDiver], Arch.Marksman, {
    target: T.FarthestEnemy,
    effects: [phys([60, 90, 150], 2), stun(0.75)],
  }),
  shopUnit(U.TideDancer, 2, [Tr.Tidecaller, Tr.Siren], Arch.Fighter, {
    target: T.Self,
    effects: [buff([mul(S.AttackSpeed, 0.6)], 4), shield([120, 180, 300], 4)],
  }),
  shopUnit(U.GhostCorsair, 2, [Tr.Spirit, Tr.DrownedKnight], Arch.Fighter, {
    target: T.LowestHpEnemy,
    effects: [phys([220, 330, 520], 0.5)],
  }),
];
