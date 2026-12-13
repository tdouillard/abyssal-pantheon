// English world text (copied from the worlds mockup) and boss text.
import { BossId as B, HazardId as H, PartId as P, WorldId as W } from '../../data/ids';

/** name, art style, mood, rule */
export const WORLD_TEXT: Record<string, readonly [string, string, string, string]> = {
  [W.SunlitShallows]: ['Sunlit Shallows', 'Painterly, warm impasto', 'Bright, safe, the last daylight of the run.', 'None. Tutorial zone with generous drops.'],
  [W.KelpMaze]: ['Kelp Maze', 'Layered gouache, green haze', 'Swaying walls, things watching between fronds.', 'Kelp hexes block line of sight for ranged units.'],
  [W.SunkenRuins]: ['Sunken Ruins of Ys', 'Faded fresco, chipped marble', 'Cold, solemn, a drowned cathedral city.', 'Pillars give cover: +20 armor to adjacent units.'],
  [W.TwilightZone]: ['Twilight Zone', 'Soft pastel on black paper', 'The last blue light, drifting lanterns of life.', 'Jellyfish drift across the board and shock on contact.'],
  [W.HadalTrench]: ['Hadal Trench', 'High-contrast ink and neon', 'Near-black pressure, only bioluminescence.', 'Darkness: units only target within 3 hexes.'],
  [W.HydrothermalForge]: ['Hydrothermal Forge', 'Oil paint, glowing embers', 'Black smokers, molten light, heavy heat haze.', 'Vents erupt on marked hexes every 8 s.'],
  [W.FrozenAbyss]: ['Frozen Abyss', 'Cold watercolour, white gouache', 'Under the ice shelf, silent and blue-white.', 'Frost: first attack on each unit slows it 30%.'],
  [W.CoralNecropolis]: ['Coral Necropolis', 'Bleached chalk and bone', 'A dead reef turned into a graveyard.', 'Fallen units rise once as weak Spirit copies.'],
  [W.ClockworkAtlantis]: ['Clockwork Atlantis', 'Art deco, brass and enamel', 'A city that still ticks under the sea.', 'Gear tiles rotate the units standing on them.'],
  [W.DrownedCity]: ['The Drowned City', 'Noir ink wash, sodium lights', 'Flooded gothic streets, lamps still burning.', 'Street lanes: units move faster along rows.'],
  [W.SargassoGraveyard]: ['Sargasso Graveyard', 'Sepia etching, rust stains', 'Hundreds of wrecks held in weed, at the surface.', 'Wreck hexes drop loot when a unit dies on them.'],
  [W.StormDomain]: ["Quetzalcoatl's Storm Domain", 'Mesoamerican codex, flat and bold', 'Sky temple above a boiling sea, constant thunder.', 'Lightning strikes the tallest stack of units.'],
  [W.WhalefallMeadow]: ['Whalefall Meadow', 'Delicate naturalist plate', 'Life blooming on a leviathan skeleton.', 'Healing blooms: lowest ally heals 2% per second.'],
  [W.BioluminescentCaverns]: ['Bioluminescent Caverns', 'Blacklight poster, neon', 'Total dark lit only by living colour.', 'Glow hexes grant +20 mana when stood on.'],
  [W.PoseidonsVault]: ["Poseidon's Vault", 'Greek black-figure pottery', "A god's treasury, gold on deep sapphire.", 'Treasure piles: gold on the board, win to keep it.'],
  [W.InkSea]: ['The Ink Sea', 'Sumi-e brush, one red seal', 'Kraken waters, everything is black on paper.', 'Ink clouds blind units inside them for 2 s.'],
  [W.MirrorLagoon]: ['Mirror Lagoon', 'Dreamy wet-on-wet watercolour', 'A surreal dawn where the sky is underneath.', 'Mirror: enemy formation copies yours, flipped.'],
  [W.BloodTide]: ['The Blood Tide', 'Expressionist, thick red strokes', 'A red algae bloom turns the sea to rust.', 'Blood tide: all units gain 15% omnivamp.'],
  [W.SleepersThreshold]: ["The Sleeper's Threshold", 'Cosmic horror, impossible angles', 'Geometry that should not hold, a vast eye below.', 'Madness: a random unit swaps sides for 3 s.'],
  [W.TiamatsBrine]: ["Tiamat's Primordial Brine", 'Mesopotamian bas-relief', 'Salt pillars and brine lakes on the sea floor.', 'Brine pools: units inside are immune to healing.'],
};

/** Names of boss abilities, shown on the cast bar. */
export const HAZARD_TEXT: Record<string, string> = {
  [H.KrakenInk]: 'Ink Cloud',
  [H.KrakenSlam]: 'Tentacle Slam',
  [H.CoilCrush]: 'Coil Crush',
  [H.PoisonTide]: 'Poison Tide',
  [H.Whirlpool]: 'Whirlpool',
  [H.SkyLightning]: 'Lightning Strike',
  [H.Gale]: 'Gale Push',
  [H.Downpour]: 'Downpour',
  [H.DreamGaze]: 'Dream Gaze',
  [H.Madness]: 'Madness',
  [H.StraitSnap]: 'Strait Snap',
  [H.Charybdis]: 'Charybdis Whirl',
  [H.SonarPulse]: 'Sonar Pulse',
  [H.TidalWave]: 'Tidal Wave',
  [H.SwallowCrush]: 'Swallowing Crush',
  [H.SaltBrine]: 'Salt Brine',
  [H.SweetBrine]: 'Sweet Brine',
  [H.PrimordialTide]: 'Primordial Tide',
};

export const BOSS_TEXT: Record<string, { name: string; phases: readonly string[]; parts: Record<string, string>; lore?: string }> = {
  [B.Kraken]: {
    name: 'The Kraken',
    phases: ['Ink Tide', 'Thrashing Depths'],
    parts: { [P.Core]: 'Head', [P.LeftTentacle]: 'Left Tentacle', [P.MidTentacle]: 'Great Tentacle', [P.RightTentacle]: 'Right Tentacle' },
  },
  [B.Jormungandr]: {
    name: 'Jormungandr, the World-Serpent',
    phases: ['Coils', 'Poison Tide', 'Whirlpool'],
    parts: { [P.Core]: 'Head', [P.LeftCoil]: 'Left Coil', [P.RightCoil]: 'Right Coil', [P.Tail]: 'Tail' },
  },
  [B.Quetzalcoatl]: {
    name: 'Quetzalcoatl, the Feathered Storm',
    phases: ['Sky Temple', 'Descent to the Sea', 'Eye of the Storm'],
    parts: { [P.Core]: 'Head', [P.LeftWing]: 'Left Wing', [P.RightWing]: 'Right Wing', [P.Tail]: 'Tail' },
  },
  [B.Sleeper]: {
    name: 'The Sleeper',
    phases: ['Dreaming', 'Waking'],
    parts: { [P.Core]: 'Eye', [P.LeftTentacle]: 'Left Tendril', [P.MidTentacle]: 'Deep Tendril', [P.RightTentacle]: 'Right Tendril' },
  },
  [B.Scylla]: {
    name: 'Scylla, the Strait-Hag',
    phases: ['Snapping Strait', 'Charybdis Wakes'],
    parts: { [P.Core]: 'Torso', [P.LeftHound]: 'Left Eel-Hound', [P.MidHound]: 'Middle Eel-Hound', [P.RightHound]: 'Right Eel-Hound' },
    lore: 'She waits on a cliff above the narrowest channel, and six eel-hounds bark from the sea below her hips. Sailors who answer the bells never sail back.',
  },
  [B.Leviathan]: {
    name: 'Leviathan, the Abyssal Whale-Dragon',
    phases: ['Deep Song', 'Breach', 'Swallow the Sea'],
    parts: { [P.Core]: 'Head', [P.LeftFin]: 'Left Fin', [P.RightFin]: 'Right Fin', [P.Tail]: 'Fluke' },
    lore: 'Its song travels so deep that the drowned hear it as their own name. When it breaches, the sea rises in a wall, and when it dives the sea follows it down.',
  },
  [B.Tiamat]: {
    name: 'Tiamat, Mother of the Primordial Brine',
    phases: ['Two Waters', 'Chaos Spawn', 'Primordial Tide'],
    parts: { [P.Core]: 'Heart', [P.SaltHead]: 'Salt Head', [P.SweetHead]: 'Sweet Head', [P.BrineCoil]: 'Brine Coil' },
    lore: 'Before the first sea there was only her brine, salt and sweet, locked in one body. Her heart still beats, and every wave it sends is a new monster.',
  },
};
