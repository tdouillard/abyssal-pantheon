// Registry of motif painters: one entry per world motif, grouped by theme in the sibling files.
import { Motif } from '../../../../core/content/world';
import type { MotifPainter } from '../types';
import { BONES, SHIP } from './wreck';
import { CORAL, KELP } from './reef';
import { ICE } from './frozen';
import { JELLY, TENTACLE } from './drift';
import { PYRAMID, RUINS } from './built';
import { SPIRES, VENTS } from './vents';

export const MOTIFS: Record<Motif, MotifPainter> = {
  [Motif.Coral]: CORAL,
  [Motif.Kelp]: KELP,
  [Motif.Ruins]: RUINS,
  [Motif.Jelly]: JELLY,
  [Motif.Spires]: SPIRES,
  [Motif.Vents]: VENTS,
  [Motif.Ice]: ICE,
  [Motif.Bones]: BONES,
  [Motif.Ship]: SHIP,
  [Motif.Pyramid]: PYRAMID,
  [Motif.Tentacle]: TENTACLE,
};
