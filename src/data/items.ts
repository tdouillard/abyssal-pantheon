// Items: 8 components, a completed item for every pair (36), and 3 story-only specials.
import { TargetRule as T, Trigger, type ModifierBundle } from '../core/content/effects';
import type { ItemDef } from '../core/content/item';
import { StatKey as S, type StatMod } from '../core/content/stats';
import { add, areaAllies, areaEnemies, blind, buff, heal, magic, mana, mul, passive, phys, poison, sec, shield, stun } from './fx';
import { ComponentId as C, SpecialItemId, TraitId } from './ids';

const COMPONENT_MODS: Record<string, StatMod[]> = {
  [C.Cutlass]: [mul(S.AttackDamage, 0.15)],
  [C.Fin]: [mul(S.AttackSpeed, 0.15)],
  [C.Rod]: [add(S.AbilityPower, 15)],
  [C.Tear]: [add(S.StartMana, 15)],
  [C.Plate]: [add(S.Armor, 20)],
  [C.Cloak]: [add(S.Resist, 20)],
  [C.Heart]: [add(S.Hp, 180)],
  [C.Tooth]: [add(S.CritChance, 0.1)],
};

const COMPONENT_ICONS: Record<string, string> = {
  [C.Cutlass]: '🗡️',
  [C.Fin]: '🪽',
  [C.Rod]: '🪄',
  [C.Tear]: '💧',
  [C.Plate]: '🐚',
  [C.Cloak]: '🌿',
  [C.Heart]: '❤️',
  [C.Tooth]: '🦷',
};

const COMPONENTS: ItemDef[] = Object.entries(COMPONENT_MODS).map(([id, mods]) => ({
  id,
  icon: COMPONENT_ICONS[id] ?? '❔',
  mods,
}));

type Row = [id: string, a: string, b: string, icon: string, extra: ModifierBundle];

/** Completed item = both components' stats plus its own bonus. Text lives at `item.<id>`. */
const RECIPES: Row[] = [
  ['kingsCutlass', C.Cutlass, C.Cutlass, '⚔️', { mods: [mul(S.AttackDamage, 0.3)] }],
  ['tidalSaber', C.Cutlass, C.Fin, '🌊', { passives: [passive(Trigger.OnAttack, T.CurrentTarget, [phys(60)], 3)] }],
  ['stormPike', C.Cutlass, C.Rod, '🔱', { mods: [add(S.Omnivamp, 15)] }],
  ['krakenEdge', C.Cutlass, C.Tear, '🦑', { passives: [passive(Trigger.OnAttack, T.Self, [mana(5)])] }],
  ['coralBreaker', C.Cutlass, C.Plate, '🪨', { passives: [passive(Trigger.OnAttack, T.CurrentTarget, [buff([mul(S.Armor, -0.3)], 3)], 2)] }],
  ['siltBlade', C.Cutlass, C.Cloak, '🩸', { mods: [add(S.Omnivamp, 20)] }],
  ['leviathanCleaver', C.Cutlass, C.Heart, '🪓', { mods: [add(S.DamageAmp, 12), add(S.Hp, 150)] }],
  ['sharkfangDirk', C.Cutlass, C.Tooth, '🔪', { mods: [add(S.CritChance, 0.25)] }],
  ['currentRunner', C.Fin, C.Fin, '💨', { mods: [mul(S.AttackSpeed, 0.35)] }],
  ['eelCoil', C.Fin, C.Rod, '⚡', { passives: [passive(Trigger.OnAttack, T.RandomEnemy, [magic(70)], 3)] }],
  ['wavecrest', C.Fin, C.Tear, '🌀', { passives: [passive(Trigger.OnAttack, T.Self, [mana(8)])] }],
  ['barnacleBuckler', C.Fin, C.Plate, '🛡️', { passives: [passive(Trigger.CombatStart, T.Self, [shield(250, 8)])] }],
  ['kelpWhip', C.Fin, C.Cloak, '🪢', { passives: [passive(Trigger.OnAttack, T.CurrentTarget, [stun(0.5)], 4)] }],
  ['whalesongLute', C.Fin, C.Heart, '🎻', { passives: [passive(Trigger.Periodic, T.Self, [heal(0, 0.04)], sec(3))] }],
  ['needleVolley', C.Fin, C.Tooth, '🎯', { passives: [passive(Trigger.OnAttack, T.RandomEnemy, [phys(55)], 3)] }],
  ['abyssalTome', C.Rod, C.Rod, '📕', { mods: [add(S.AbilityPower, 40)] }],
  ['siphonConch', C.Rod, C.Tear, '🐚', { passives: [passive(Trigger.OnCast, T.Self, [mana(20)])] }],
  ['reefAegis', C.Rod, C.Plate, '🪸', { passives: [passive(Trigger.CombatStart, T.Self, [areaAllies(1, shield(200, 6))])] }],
  ['inkVeil', C.Rod, C.Cloak, '🖤', { passives: [passive(Trigger.OnCast, T.RandomEnemy, [blind(2)])] }],
  ['brineFlask', C.Rod, C.Heart, '🧪', { passives: [passive(Trigger.OnCast, T.Self, [heal(0, 0.1)])] }],
  ['lanternEye', C.Rod, C.Tooth, '🏮', { mods: [add(S.DamageAmp, 15)] }],
  ['tideChalice', C.Tear, C.Tear, '🏆', { passives: [passive(Trigger.Periodic, T.Self, [mana(10)], sec(3))] }],
  ['anchorOath', C.Tear, C.Plate, '⚓', { passives: [passive(Trigger.OnCast, T.Self, [shield(200, 4)])] }],
  ['sirensChime', C.Tear, C.Cloak, '🔔', { passives: [passive(Trigger.CombatStart, T.AllAllies, [mana(15)])] }],
  ['pearlOfRenewal', C.Tear, C.Heart, '🫧', { passives: [passive(Trigger.Periodic, T.LowestHpAlly, [heal(60)], sec(2))] }],
  ['stormGlass', C.Tear, C.Tooth, '🌩️', { passives: [passive(Trigger.OnCast, T.RandomEnemy, [magic(150)])] }],
  ['bulwarkShell', C.Plate, C.Plate, '🧱', { mods: [add(S.Armor, 40)] }],
  ['coralCarapace', C.Plate, C.Cloak, '🦀', { passives: [passive(Trigger.HpBelow, T.Self, [shield(400, 5)], 0.5)] }],
  ['dreadnoughtHull', C.Plate, C.Heart, '🚢', { mods: [add(S.Hp, 300)] }],
  ['spinedCuirass', C.Plate, C.Tooth, '🦔', { passives: [passive(Trigger.Periodic, T.Self, [areaEnemies(1, magic(35))], sec(1))] }],
  ['deepMantle', C.Cloak, C.Cloak, '🧥', { mods: [add(S.Resist, 40)] }],
  ['kelpheartAmulet', C.Cloak, C.Heart, '💚', { passives: [passive(Trigger.Periodic, T.Self, [heal(0, 0.02)], sec(1))] }],
  ['tidebreakerFang', C.Cloak, C.Tooth, '🐍', { passives: [passive(Trigger.OnAttack, T.CurrentTarget, [poison(25, 3)], 2)] }],
  ['leviathanHeart', C.Heart, C.Heart, '🐋', { mods: [add(S.Hp, 500)] }],
  ['bloodPearl', C.Heart, C.Tooth, '🔴', { mods: [add(S.Omnivamp, 25)] }],
  ['executionersHook', C.Tooth, C.Tooth, '🪝', { mods: [add(S.CritChance, 0.35), add(S.DamageAmp, 10)] }],
];

const COMPLETED: ItemDef[] = RECIPES.map(([id, a, b, icon, extra]) => ({
  id,
  icon,
  recipe: [a, b],
  mods: [...(COMPONENT_MODS[a] ?? []), ...(COMPONENT_MODS[b] ?? []), ...(extra.mods ?? [])],
  passives: extra.passives,
}));

const SPECIALS: ItemDef[] = [
  { id: SpecialItemId.WorldSerpentScale, icon: '🐉', special: true, mods: [add(S.Armor, 60), add(S.Resist, 30)] },
  { id: SpecialItemId.SirenEmblem, icon: '🎶', special: true, emblemTrait: TraitId.Siren },
  { id: SpecialItemId.StormEmblem, icon: '⚡', special: true, emblemTrait: TraitId.Storm },
];

export const ITEMS: readonly ItemDef[] = [...COMPONENTS, ...COMPLETED, ...SPECIALS];
