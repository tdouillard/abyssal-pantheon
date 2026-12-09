// Shop units of cost 3, 4 and 5, including story and meta unlocks.
import { TargetRule as T } from '../../core/content/effects';
import { StatKey as S } from '../../core/content/stats';
import { BodyPlan, Extra, HeadPart, WeaponPart, type UnitDef } from '../../core/content/unit';
import { add, areaAllies, areaEnemies, buff, heal, knockback, magic, mana, mul, phys, poison, shield, stun, summon, trueDamage } from '../fx';
import { TraitId as Tr, UnitId as U, UnlockId } from '../ids';
import { Arch, shopUnit } from './archetypes';

export const SHOP_UNITS_HIGH: readonly UnitDef[] = [
  // Cost 3
  shopUnit(
    U.LeviathanCalf,
    3,
    [Tr.Leviathankin, Tr.Tidecaller],
    Arch.Tank,
    { target: T.Self, effects: [shield([300, 450, 750], 4), areaEnemies(1, magic([150, 225, 400]), knockback(1))] },
    { look: { body: BodyPlan.Fish, head: HeadPart.Shark, weapon: WeaponPart.None, extras: [Extra.Fins], scale: 1.15 } },
  ),
  shopUnit(
    U.ThunderRay,
    3,
    [Tr.Storm, Tr.Abyssal],
    Arch.Fighter,
    { target: T.Self, effects: [areaEnemies(1, magic([220, 330, 550]))] },
    { look: { body: BodyPlan.Fish, weapon: WeaponPart.None, extras: [Extra.Fins] } },
  ),
  shopUnit(U.BrassDiver, 3, [Tr.MechDiver, Tr.DrownedKnight], Arch.Bruiser, {
    target: T.Self,
    effects: [shield([350, 500, 850], 5), buff([mul(S.AttackDamage, 0.4)], 5)],
  }),
  shopUnit(U.SirenEnchantress, 3, [Tr.Siren, Tr.Tidecaller], Arch.Mage, {
    target: T.DensestEnemy,
    effects: [areaEnemies(1, stun(1.5), magic([180, 270, 450]))],
  }),
  shopUnit(U.SeaWitch, 3, [Tr.Abyssal, Tr.AncientSerpent], Arch.Mage, {
    target: T.CurrentTarget,
    effects: [magic([320, 480, 800]), buff([mul(S.Resist, -0.4)], 5)],
  }),
  shopUnit(U.CoralShaper, 3, [Tr.CoralGuard, Tr.Spirit], Arch.Support, {
    target: T.AllAllies,
    effects: [shield([180, 270, 450], 4)],
  }),
  shopUnit(U.DrownedCaptain, 3, [Tr.DrownedKnight, Tr.Storm], Arch.Fighter, {
    target: T.CurrentTarget,
    effects: [phys([80, 120, 200], 2.2)],
  }),
  shopUnit(U.SerpentOracle, 3, [Tr.AncientSerpent, Tr.Siren], Arch.Support, {
    target: T.LowestHpAlly,
    effects: [heal([300, 450, 750]), mana(20)],
  }),
  shopUnit(U.AbyssGunner, 3, [Tr.Abyssal, Tr.MechDiver], Arch.Marksman, {
    target: T.Self,
    effects: [buff([mul(S.AttackSpeed, 0.8)], 4)],
  }),
  shopUnit(
    U.Lamplighter,
    3,
    [Tr.Spirit, Tr.CoralGuard],
    Arch.Support,
    { target: T.AllAllies, effects: [heal([120, 180, 300]), buff([mul(S.AttackSpeed, 0.2)], 4)] },
    { unlockId: UnlockId.Lamplighter, look: { weapon: WeaponPart.Lantern, extras: [Extra.Cape] } },
  ),
  shopUnit(
    U.AtlanteanSentinel,
    3,
    [Tr.MechDiver, Tr.CoralGuard],
    Arch.Tank,
    { target: T.Self, effects: [shield([400, 600, 1000], 5), areaAllies(1, buff([add(S.Armor, 30)], 5))] },
    { unlockId: UnlockId.Atlantis, look: { head: HeadPart.Knight, weapon: WeaponPart.Trident, extras: [Extra.Shield, Extra.Pauldrons, Extra.Crest] } },
  ),
  // Cost 4
  shopUnit(
    U.StormTitan,
    4,
    [Tr.Storm, Tr.Leviathankin],
    Arch.Tank,
    { target: T.Self, effects: [areaEnemies(2, magic([250, 375, 900]), stun(1))] },
    { look: { scale: 1.2 } },
  ),
  shopUnit(U.DeepSeer, 4, [Tr.Tidecaller, Tr.Abyssal], Arch.Mage, {
    target: T.AllEnemies,
    effects: [magic([170, 255, 650])],
  }),
  shopUnit(U.DreadAdmiral, 4, [Tr.DrownedKnight, Tr.MechDiver], Arch.Bruiser, {
    target: T.Self,
    effects: [summon(U.DrownedCrew, 2), buff([mul(S.AttackDamage, 0.3)], 6)],
  }),
  shopUnit(U.SirenQueen, 4, [Tr.Siren, Tr.AncientSerpent], Arch.Mage, {
    target: T.DensestEnemy,
    effects: [areaEnemies(2, stun(1.75), poison([60, 90, 220], 4))],
  }),
  shopUnit(
    U.CoralColossus,
    4,
    [Tr.CoralGuard, Tr.Leviathankin],
    Arch.Tank,
    { target: T.Self, effects: [shield([600, 900, 2000], 5), areaEnemies(1, buff([mul(S.AttackDamage, -0.3)], 5))] },
    { look: { head: HeadPart.Crab, weapon: WeaponPart.Claws, extras: [Extra.Carapace, Extra.Spikes, Extra.Pauldrons], scale: 1.25 } },
  ),
  shopUnit(U.HydraHunter, 4, [Tr.AncientSerpent, Tr.Storm], Arch.Marksman, {
    target: T.CurrentTarget,
    effects: [phys([100, 150, 400], 2.5), poison([40, 60, 150], 4)],
  }),
  shopUnit(
    U.PhantomTide,
    4,
    [Tr.Spirit, Tr.Tidecaller],
    Arch.Mage,
    { target: T.LowestHpEnemy, effects: [magic([450, 675, 1600])] },
    { look: { body: BodyPlan.Blob, weapon: WeaponPart.None, extras: [] } },
  ),
  shopUnit(
    U.Ironclad,
    4,
    [Tr.MechDiver, Tr.CoralGuard],
    Arch.Marksman,
    { target: T.FarthestEnemy, effects: [areaEnemies(1, phys([300, 450, 1100], 0.5))] },
    { unlockId: UnlockId.Ironclad, look: { body: BodyPlan.Brute, extras: [Extra.Tanks, Extra.Pauldrons] } },
  ),
  // Cost 5
  shopUnit(U.Tidemother, 5, [Tr.Tidecaller, Tr.Siren, Tr.Spirit], Arch.Support, {
    target: T.AllAllies,
    effects: [heal([300, 450, 2000]), mana(30)],
  }),
  shopUnit(
    U.Krakenspawn,
    5,
    [Tr.Abyssal, Tr.Leviathankin],
    Arch.Bruiser,
    { target: T.Self, effects: [areaEnemies(2, phys([350, 525, 2500], 1), knockback(1))] },
    { look: { body: BodyPlan.Blob, weapon: WeaponPart.None, extras: [Extra.Spikes], scale: 1.3 } },
  ),
  shopUnit(
    U.StormSerpent,
    5,
    [Tr.Storm, Tr.AncientSerpent],
    Arch.Mage,
    { target: T.AllEnemies, effects: [magic([220, 330, 1500]), poison([30, 45, 200], 4)] },
    { unlockId: UnlockId.StormSerpent, look: { body: BodyPlan.Serpent, weapon: WeaponPart.None, extras: [Extra.Fins, Extra.Crest], scale: 1.2 } },
  ),
  shopUnit(U.AbyssalKing, 5, [Tr.DrownedKnight, Tr.Abyssal], Arch.Fighter, {
    target: T.CurrentTarget,
    effects: [trueDamage([500, 750, 3000]), { ...heal(0, 0.2) }],
  }),
  shopUnit(
    U.BrassLeviathan,
    5,
    [Tr.MechDiver, Tr.Leviathankin, Tr.CoralGuard],
    Arch.Tank,
    { target: T.AllAllies, effects: [shield([250, 375, 1500], 5)] },
    { look: { body: BodyPlan.Fish, head: HeadPart.Helm, weapon: WeaponPart.None, extras: [Extra.Fins, Extra.Tanks], scale: 1.35 } },
  ),
];
