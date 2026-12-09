// Every content id, defined once. Data files and logic refer to these, never to raw strings.

export const TraitId = {
  Tidecaller: 'tidecaller',
  Abyssal: 'abyssal',
  CoralGuard: 'coralGuard',
  Storm: 'storm',
  Spirit: 'spirit',
  MechDiver: 'mechDiver',
  Leviathankin: 'leviathankin',
  Siren: 'siren',
  DrownedKnight: 'drownedKnight',
  AncientSerpent: 'ancientSerpent',
} as const;
export type TraitId = (typeof TraitId)[keyof typeof TraitId];

export const UnitId = {
  ReefWarden: 'reefWarden',
  KelpStalker: 'kelpStalker',
  TideAcolyte: 'tideAcolyte',
  BrassTinker: 'brassTinker',
  SquallScout: 'squallScout',
  DrownedSquire: 'drownedSquire',
  EelWhelp: 'eelWhelp',
  ShellSinger: 'shellSinger',
  WispLantern: 'wispLantern',
  PearlDiver: 'pearlDiver',
  CoralKnight: 'coralKnight',
  StormCaller: 'stormCaller',
  BrineKnight: 'brineKnight',
  SirenApprentice: 'sirenApprentice',
  DepthCharger: 'depthCharger',
  Mirelurker: 'mirelurker',
  ViperPriest: 'viperPriest',
  Harpooner: 'harpooner',
  TideDancer: 'tideDancer',
  GhostCorsair: 'ghostCorsair',
  LeviathanCalf: 'leviathanCalf',
  ThunderRay: 'thunderRay',
  BrassDiver: 'brassDiver',
  SirenEnchantress: 'sirenEnchantress',
  SeaWitch: 'seaWitch',
  CoralShaper: 'coralShaper',
  DrownedCaptain: 'drownedCaptain',
  SerpentOracle: 'serpentOracle',
  AbyssGunner: 'abyssGunner',
  Lamplighter: 'lamplighter',
  AtlanteanSentinel: 'atlanteanSentinel',
  StormTitan: 'stormTitan',
  DeepSeer: 'deepSeer',
  DreadAdmiral: 'dreadAdmiral',
  SirenQueen: 'sirenQueen',
  CoralColossus: 'coralColossus',
  HydraHunter: 'hydraHunter',
  PhantomTide: 'phantomTide',
  Ironclad: 'ironclad',
  Tidemother: 'tidemother',
  Krakenspawn: 'krakenspawn',
  StormSerpent: 'stormSerpent',
  AbyssalKing: 'abyssalKing',
  BrassLeviathan: 'brassLeviathan',
  // Summons
  DrownedCrew: 'drownedCrew',
  BrassDrone: 'brassDrone',
  WeakSpirit: 'weakSpirit',
  InkSpawn: 'inkSpawn',
  // Enemies
  ReefCrab: 'reefCrab',
  NeedleFish: 'needleFish',
  StingJelly: 'stingJelly',
  KelpCreeper: 'kelpCreeper',
  DrownedRaider: 'drownedRaider',
  RaiderHarpooner: 'raiderHarpooner',
  MoraySentinel: 'moraySentinel',
  AnglerLurker: 'anglerLurker',
  SiltGolem: 'siltGolem',
  ChoirSinger: 'choirSinger',
  TideWraith: 'tideWraith',
  SerpentCultist: 'serpentCultist',
  StormHawk: 'stormHawk',
  JadeGuardian: 'jadeGuardian',
  BoneEater: 'boneEater',
  VaultSentinel: 'vaultSentinel',
  // Boss parts
  KrakenHead: 'krakenHead',
  KrakenTentacle: 'krakenTentacle',
  JormungandrHead: 'jormungandrHead',
  JormungandrCoil: 'jormungandrCoil',
  JormungandrTail: 'jormungandrTail',
  QuetzalHead: 'quetzalHead',
  QuetzalWing: 'quetzalWing',
  QuetzalTail: 'quetzalTail',
  SleeperEye: 'sleeperEye',
  SleeperTendril: 'sleeperTendril',
} as const;
export type UnitId = (typeof UnitId)[keyof typeof UnitId];

export const ComponentId = {
  Cutlass: 'rustedCutlass',
  Fin: 'swiftFin',
  Rod: 'pearlRod',
  Tear: 'tideTear',
  Plate: 'shellPlate',
  Cloak: 'kelpCloak',
  Heart: 'whaleHeart',
  Tooth: 'sharkTooth',
} as const;
export type ComponentId = (typeof ComponentId)[keyof typeof ComponentId];

export const SpecialItemId = {
  WorldSerpentScale: 'worldSerpentScale',
  SirenEmblem: 'sirenEmblem',
  StormEmblem: 'stormEmblem',
} as const;

export const WorldId = {
  SunlitShallows: 'sunlitShallows',
  KelpMaze: 'kelpMaze',
  SunkenRuins: 'sunkenRuins',
  TwilightZone: 'twilightZone',
  HadalTrench: 'hadalTrench',
  HydrothermalForge: 'hydrothermalForge',
  FrozenAbyss: 'frozenAbyss',
  CoralNecropolis: 'coralNecropolis',
  ClockworkAtlantis: 'clockworkAtlantis',
  DrownedCity: 'drownedCity',
  SargassoGraveyard: 'sargassoGraveyard',
  StormDomain: 'stormDomain',
  WhalefallMeadow: 'whalefallMeadow',
  BioluminescentCaverns: 'bioluminescentCaverns',
  PoseidonsVault: 'poseidonsVault',
  InkSea: 'inkSea',
  MirrorLagoon: 'mirrorLagoon',
  BloodTide: 'bloodTide',
  SleepersThreshold: 'sleepersThreshold',
  TiamatsBrine: 'tiamatsBrine',
} as const;
export type WorldId = (typeof WorldId)[keyof typeof WorldId];

export const BossId = {
  Kraken: 'kraken',
  Jormungandr: 'jormungandr',
  Quetzalcoatl: 'quetzalcoatl',
  Sleeper: 'sleeper',
} as const;
export type BossId = (typeof BossId)[keyof typeof BossId];

export const PartId = {
  Core: 'core',
  LeftCoil: 'leftCoil',
  RightCoil: 'rightCoil',
  Tail: 'tail',
  LeftWing: 'leftWing',
  RightWing: 'rightWing',
  LeftTentacle: 'leftTentacle',
  RightTentacle: 'rightTentacle',
  MidTentacle: 'midTentacle',
} as const;

export const StoryId = {
  BellOfYs: 'bellOfYs',
  Lamplighter: 'lamplighter',
  Mutiny: 'mutiny',
  SirensBargain: 'sirensBargain',
  PoseidonsVault: 'poseidonsVault',
  Whalefall: 'whalefall',
  Cartographer: 'cartographer',
  ShedSkin: 'shedSkin',
  StormFeather: 'stormFeather',
  SleepersDream: 'sleepersDream',
  WickShallows: 'wickShallows',
  WickDeep: 'wickDeep',
  WickMythic: 'wickMythic',
} as const;
export type StoryId = (typeof StoryId)[keyof typeof StoryId];

export const SpeakerId = {
  Captain: 'captain',
  Wick: 'wick',
  BellRinger: 'bellRinger',
  FirstMate: 'firstMate',
  Siren: 'siren',
  VaultWarden: 'vaultWarden',
  BoneGatherer: 'boneGatherer',
  Cartographer: 'cartographer',
  SerpentPriest: 'serpentPriest',
  Pilgrim: 'pilgrim',
  Whisper: 'whisper',
} as const;
export type SpeakerId = (typeof SpeakerId)[keyof typeof SpeakerId];

export const UnlockId = {
  Lamplighter: 'unlockLamplighter',
  RealmYs: 'unlockRealmYs',
  Atlantis: 'unlockAtlantis',
  SleeperEnding: 'unlockSleeperEnding',
  Ironclad: 'unlockIronclad',
  StormSerpent: 'unlockStormSerpent',
  GoldenTide: 'unlockGoldenTide',
  PantheonsFavor: 'unlockPantheonsFavor',
} as const;
export type UnlockId = (typeof UnlockId)[keyof typeof UnlockId];

export const AugmentId = {
  SmallFortune: 'smallFortune',
  SteadyCurrent: 'steadyCurrent',
  TinkersKit: 'tinkersKit',
  SecondWind: 'secondWind',
  DeepPockets: 'deepPockets',
  QuickStudy: 'quickStudy',
  CoralSkin: 'coralSkin',
  FreeTides: 'freeTides',
  TreasureMap: 'treasureMap',
  CrewQuarters: 'crewQuarters',
  TidalSurge: 'tidalSurge',
  ForgeMaster: 'forgeMaster',
  SirensSong: 'sirensSong',
  EyeOfTheStorm: 'eyeOfTheStorm',
  AbyssalHunger: 'abyssalHunger',
  ReinforcedHull: 'reinforcedHull',
  GoldenTide: 'goldenTide',
  PantheonsFavor: 'pantheonsFavor',
  LeviathansCall: 'leviathansCall',
  EndlessTide: 'endlessTide',
  KingOfTheDeep: 'kingOfTheDeep',
  // Relics (story rewards only)
  YsBell: 'ysBell',
  TridentShard: 'tridentShard',
  CoralCrown: 'coralCrown',
  VaultCrown: 'vaultCrown',
  PoseidonsTrident: 'poseidonsTrident',
  TritonsHorn: 'tritonsHorn',
  SleepersEye: 'sleepersEye',
} as const;
export type AugmentId = (typeof AugmentId)[keyof typeof AugmentId];

/** Hazard ids double as FX keys for telegraph and strike visuals. */
export const HazardId = {
  Jellyfish: 'jellyfish',
  Vent: 'vent',
  InkCloud: 'inkCloud',
  Lightning: 'lightning',
  KrakenInk: 'krakenInk',
  KrakenSlam: 'krakenSlam',
  CoilCrush: 'coilCrush',
  PoisonTide: 'poisonTide',
  Whirlpool: 'whirlpool',
  SkyLightning: 'skyLightning',
  Gale: 'gale',
  Downpour: 'downpour',
  DreamGaze: 'dreamGaze',
  Madness: 'madness',
} as const;

export const SpecialWaveId = {
  Choir: 'storyChoir',
  Boarding: 'storyBoarding',
  BoneEater: 'storyBoneEater',
  RealmYs: 'realmYs',
  RealmAtlantis: 'realmAtlantis',
  RealmVault: 'realmVault',
  BossKraken: 'bossKraken',
  BossJormungandr: 'bossJormungandr',
  BossQuetzalcoatl: 'bossQuetzalcoatl',
  BossSleeper: 'bossSleeper',
} as const;
