// Per-zone colour grade tokens: lift (shadows), gamma (mids), gain (highlights) and the depth fog colour.
import type { WorldGrade } from '../core/content/world';
import { WorldId as W } from './ids';

type Row = [lift: string, gamma: string, gain: string, fog: string];

const ROWS: Record<(typeof W)[keyof typeof W], Row> = {
  [W.SunlitShallows]: ['#6A7FA0', '#8A8070', '#FFE0A0', '#2A8FA0'],
  [W.KelpMaze]: ['#507070', '#709070', '#E0F0A0', '#2C5C3A'],
  [W.SunkenRuins]: ['#5A7098', '#788088', '#F0E8B8', '#1F4A6A'],
  [W.TwilightZone]: ['#5A50A0', '#706890', '#A0E8FF', '#10183A'],
  [W.HadalTrench]: ['#60509A', '#607090', '#A0E0FF', '#0A2038'],
  [W.HydrothermalForge]: ['#907060', '#908070', '#FFC080', '#3A1A10'],
  [W.FrozenAbyss]: ['#7090B0', '#808890', '#E8F8FF', '#5A98B8'],
  [W.CoralNecropolis]: ['#806878', '#90807C', '#FFF0E0', '#8A6A70'],
  [W.ClockworkAtlantis]: ['#5A8080', '#788878', '#FFE8A8', '#1A5558'],
  [W.DrownedCity]: ['#607078', '#808480', '#FFD8A0', '#243538'],
  [W.SargassoGraveyard]: ['#806A50', '#908070', '#FFE0B0', '#4A3A22'],
  [W.StormDomain]: ['#6850A8', '#807098', '#C0F8FF', '#2A1A55'],
  [W.WhalefallMeadow]: ['#6870A8', '#887890', '#FFE8C8', '#2A2E60'],
  [W.BioluminescentCaverns]: ['#503C90', '#587088', '#80FFF0', '#080A24'],
  [W.PoseidonsVault]: ['#7A6070', '#908070', '#FFD890', '#101A50'],
  [W.InkSea]: ['#707070', '#888480', '#F8F0E0', '#5A5855'],
  [W.MirrorLagoon]: ['#8878B8', '#908898', '#FFF0F8', '#9088C8'],
  [W.BloodTide]: ['#6A4060', '#908080', '#FFD0A0', '#4A1224'],
  [W.SleepersThreshold]: ['#6040A0', '#706080', '#D0FFA0', '#1A0E30'],
  [W.TiamatsBrine]: ['#608878', '#888878', '#F0E0B0', '#2A5A55'],
};

/** The grade tokens for a world id. */
export function gradeOf(id: keyof typeof ROWS): WorldGrade {
  const [lift, gamma, gain, fog] = ROWS[id];
  return { lift, gamma, gain, fog };
}
