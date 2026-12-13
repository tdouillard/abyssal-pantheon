// Authored enemy waves. Rows are combat rows 0 (back) to 3 (front, facing the player).
import { WaveKind, type DropDef, type WaveDef, type WaveUnit } from '../core/content/wave';
import { BossId, SpecialWaveId as SW, UnitId as U } from './ids';

/** [unitId, star, col, row] */
type Slot = [string, number, number, number];

const units = (slots: Slot[]): WaveUnit[] => slots.map(([unitId, star, col, row]) => ({ unitId, star, col, row }));
const wave = (id: string, drops: DropDef, slots: Slot[]): WaveDef => ({ id, kind: WaveKind.Wave, drops, units: units(slots) });
const elite = (id: string, drops: DropDef, slots: Slot[]): WaveDef => ({ id, kind: WaveKind.Elite, drops, units: units(slots) });
const boss = (id: string, bossId: string, drops: DropDef, slots: Slot[] = []): WaveDef => ({
  id,
  kind: WaveKind.Boss,
  bossId,
  drops,
  units: units(slots),
});

const ONE = { components: 1 };
const TWO = { components: 2 };

export const WaveId = {
  S1Pair: 's1Pair',
  S1Crabs: 's1Crabs',
  S1Shoal: 's1Shoal',
  S1Jellies: 's1Jellies',
  S1Creepers: 's1Creepers',
  S1Mixed: 's1Mixed',
  E1Raiders: 'e1Raiders',
  E1Morays: 'e1Morays',
  S2Raiders: 's2Raiders',
  S2Anglers: 's2Anglers',
  S2Golems: 's2Golems',
  S2Wraiths: 's2Wraiths',
  E2Choir: 'e2Choir',
  E2Cult: 'e2Cult',
  E2Deep: 'e2Deep',
  S3Hawks: 's3Hawks',
  S3Jade: 's3Jade',
  S3Wraiths: 's3Wraiths',
  S3Cult: 's3Cult',
  E3Temple: 'e3Temple',
  E3Storm: 'e3Storm',
  E3Abyss: 'e3Abyss',
} as const;

export const WAVES: readonly WaveDef[] = [
  // Stage 1: Shallows and the Kraken's waters
  wave(WaveId.S1Pair, ONE, [[U.ReefCrab, 1, 3, 3], [U.NeedleFish, 1, 3, 1]]),
  wave(WaveId.S1Crabs, ONE, [[U.ReefCrab, 1, 2, 3], [U.ReefCrab, 1, 4, 3], [U.NeedleFish, 1, 3, 1]]),
  wave(WaveId.S1Shoal, ONE, [[U.ReefCrab, 1, 3, 3], [U.NeedleFish, 1, 1, 1], [U.NeedleFish, 1, 5, 1]]),
  wave(WaveId.S1Jellies, ONE, [[U.ReefCrab, 1, 3, 3], [U.StingJelly, 1, 2, 2], [U.StingJelly, 1, 4, 2], [U.NeedleFish, 1, 3, 0]]),
  wave(WaveId.S1Creepers, ONE, [[U.KelpCreeper, 1, 2, 3], [U.KelpCreeper, 1, 4, 3], [U.ReefCrab, 1, 3, 3], [U.StingJelly, 1, 3, 1]]),
  wave(WaveId.S1Mixed, ONE, [[U.ReefCrab, 2, 3, 3], [U.KelpCreeper, 1, 1, 3], [U.NeedleFish, 1, 2, 1], [U.NeedleFish, 1, 5, 1], [U.StingJelly, 1, 4, 2]]),
  elite(WaveId.E1Raiders, { completed: 1, gold: 2 }, [[U.DrownedRaider, 2, 2, 3], [U.DrownedRaider, 1, 4, 3], [U.RaiderHarpooner, 1, 1, 1], [U.RaiderHarpooner, 1, 5, 1], [U.ReefCrab, 2, 3, 3]]),
  elite(WaveId.E1Morays, { completed: 1, gold: 2 }, [[U.MoraySentinel, 2, 3, 3], [U.MoraySentinel, 1, 1, 3], [U.KelpCreeper, 2, 5, 3], [U.StingJelly, 2, 2, 1], [U.StingJelly, 1, 4, 1]]),
  boss(SW.BossKraken, BossId.Kraken, { completed: 1, gold: 5 }),
  boss(SW.BossScylla, BossId.Scylla, { completed: 1, gold: 5 }),
  // Stage 2: Ruins, twilight and the trench
  wave(WaveId.S2Raiders, TWO, [[U.DrownedRaider, 2, 2, 3], [U.DrownedRaider, 2, 4, 3], [U.RaiderHarpooner, 1, 1, 1], [U.RaiderHarpooner, 1, 5, 1], [U.MoraySentinel, 1, 3, 3], [U.StingJelly, 2, 3, 0]]),
  wave(WaveId.S2Anglers, TWO, [[U.AnglerLurker, 1, 2, 3], [U.AnglerLurker, 1, 4, 3], [U.SiltGolem, 1, 3, 3], [U.NeedleFish, 2, 1, 1], [U.NeedleFish, 2, 5, 1], [U.StingJelly, 2, 3, 1]]),
  wave(WaveId.S2Golems, TWO, [[U.SiltGolem, 2, 3, 3], [U.SiltGolem, 1, 1, 3], [U.MoraySentinel, 2, 5, 3], [U.RaiderHarpooner, 2, 2, 1], [U.TideWraith, 1, 4, 1]]),
  wave(WaveId.S2Wraiths, TWO, [[U.MoraySentinel, 2, 2, 3], [U.MoraySentinel, 2, 4, 3], [U.TideWraith, 1, 1, 1], [U.TideWraith, 1, 5, 1], [U.AnglerLurker, 1, 3, 2], [U.SerpentCultist, 1, 3, 0]]),
  elite(WaveId.E2Choir, { completed: 1, gold: 3 }, [[U.SiltGolem, 2, 2, 3], [U.SiltGolem, 2, 4, 3], [U.ChoirSinger, 2, 1, 1], [U.ChoirSinger, 2, 5, 1], [U.TideWraith, 2, 3, 0], [U.AnglerLurker, 2, 3, 3]]),
  elite(WaveId.E2Cult, { completed: 1, gold: 3 }, [[U.MoraySentinel, 2, 1, 3], [U.MoraySentinel, 2, 5, 3], [U.AnglerLurker, 2, 3, 3], [U.SerpentCultist, 2, 2, 1], [U.SerpentCultist, 1, 4, 1], [U.TideWraith, 2, 3, 0]]),
  elite(WaveId.E2Deep, { completed: 1, gold: 3 }, [[U.AnglerLurker, 2, 2, 3], [U.AnglerLurker, 2, 4, 3], [U.SiltGolem, 2, 3, 3], [U.RaiderHarpooner, 2, 0, 1], [U.RaiderHarpooner, 2, 6, 1], [U.TideWraith, 2, 3, 1]]),
  boss(SW.BossJormungandr, BossId.Jormungandr, { completed: 2, gold: 6 }),
  boss(SW.BossLeviathan, BossId.Leviathan, { completed: 2, gold: 6 }),
  // Stage 3: The deep realms and the storm above
  wave(WaveId.S3Hawks, TWO, [[U.JadeGuardian, 2, 3, 3], [U.SiltGolem, 2, 1, 3], [U.SiltGolem, 2, 5, 3], [U.StormHawk, 1, 2, 1], [U.StormHawk, 1, 4, 1], [U.TideWraith, 2, 3, 0]]),
  wave(WaveId.S3Jade, TWO, [[U.JadeGuardian, 2, 2, 3], [U.JadeGuardian, 1, 4, 3], [U.AnglerLurker, 2, 3, 2], [U.ChoirSinger, 2, 1, 1], [U.StormHawk, 1, 5, 1], [U.SerpentCultist, 2, 3, 0]]),
  wave(WaveId.S3Wraiths, TWO, [[U.MoraySentinel, 3, 3, 3], [U.AnglerLurker, 2, 1, 3], [U.AnglerLurker, 2, 5, 3], [U.TideWraith, 2, 2, 1], [U.TideWraith, 2, 4, 1], [U.StormHawk, 2, 3, 0]]),
  wave(WaveId.S3Cult, TWO, [[U.SiltGolem, 3, 3, 3], [U.MoraySentinel, 2, 1, 3], [U.MoraySentinel, 2, 5, 3], [U.SerpentCultist, 2, 2, 1], [U.SerpentCultist, 2, 4, 1], [U.StormHawk, 2, 3, 0], [U.TideWraith, 2, 0, 0]]),
  elite(WaveId.E3Temple, { completed: 1, gold: 4 }, [[U.JadeGuardian, 2, 2, 3], [U.JadeGuardian, 2, 4, 3], [U.VaultSentinel, 2, 3, 3], [U.StormHawk, 2, 1, 1], [U.StormHawk, 2, 5, 1], [U.ChoirSinger, 2, 3, 0], [U.SerpentCultist, 2, 3, 1]]),
  elite(WaveId.E3Storm, { completed: 1, gold: 4 }, [[U.VaultSentinel, 2, 3, 3], [U.AnglerLurker, 3, 1, 3], [U.AnglerLurker, 2, 5, 3], [U.StormHawk, 2, 0, 1], [U.StormHawk, 2, 6, 1], [U.StormHawk, 2, 3, 0], [U.TideWraith, 2, 3, 1]]),
  elite(WaveId.E3Abyss, { completed: 1, gold: 4 }, [[U.SiltGolem, 3, 2, 3], [U.JadeGuardian, 3, 4, 3], [U.MoraySentinel, 3, 3, 3], [U.TideWraith, 2, 1, 1], [U.TideWraith, 2, 5, 1], [U.SerpentCultist, 2, 3, 0], [U.ChoirSinger, 2, 3, 1]]),
  boss(SW.BossQuetzalcoatl, BossId.Quetzalcoatl, { completed: 2, gold: 8 }),
  boss(SW.BossTiamat, BossId.Tiamat, { completed: 2, gold: 8 }),
  // Story and realm fights (round scaling still applies)
  elite(SW.Choir, { completed: 1 }, [[U.ChoirSinger, 2, 2, 1], [U.ChoirSinger, 2, 4, 1], [U.SiltGolem, 1, 3, 3], [U.StingJelly, 2, 1, 3], [U.StingJelly, 2, 5, 3]]),
  elite(SW.Boarding, { components: 1, gold: 2 }, [[U.DrownedRaider, 2, 2, 3], [U.DrownedRaider, 2, 4, 3], [U.RaiderHarpooner, 2, 1, 1], [U.RaiderHarpooner, 2, 5, 1], [U.AnglerLurker, 1, 3, 3]]),
  elite(SW.BoneEater, { gold: 3 }, [[U.BoneEater, 1, 3, 3], [U.AnglerLurker, 1, 1, 2], [U.AnglerLurker, 1, 5, 2]]),
  elite(SW.RealmYs, { completed: 2, gold: 4 }, [[U.ChoirSinger, 2, 3, 1], [U.TideWraith, 2, 1, 1], [U.TideWraith, 2, 5, 1], [U.SiltGolem, 2, 2, 3], [U.SiltGolem, 2, 4, 3]]),
  elite(SW.RealmAtlantis, { completed: 2, gold: 6 }, [[U.VaultSentinel, 2, 2, 3], [U.VaultSentinel, 2, 4, 3], [U.JadeGuardian, 2, 3, 3], [U.StormHawk, 2, 1, 1], [U.StormHawk, 2, 5, 1]]),
  elite(SW.RealmVault, { completed: 2, gold: 10 }, [[U.VaultSentinel, 2, 3, 3], [U.VaultSentinel, 2, 1, 3], [U.VaultSentinel, 2, 5, 3], [U.ChoirSinger, 2, 3, 1]]),
  boss(SW.BossSleeper, BossId.Sleeper, { completed: 3, gold: 10 }),
];
