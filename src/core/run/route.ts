// Round lookup and route generation: which world and wave each round of the run uses.
import type { Rng } from '../../utils/rng';
import type { Content } from '../content';
import { WaveKind, type RoundDef, type StageDef, type WaveDef } from '../content/wave';
import type { WorldDef } from '../content/world';
import type { FightOverride, RunState } from './state';

export interface RoundInfo {
  readonly index: number;
  readonly stageIndex: number;
  readonly roundInStage: number;
  readonly def: RoundDef;
  /** Display label such as "2-3". */
  readonly label: string;
}

export function totalRounds(content: Content): number {
  return content.stages.reduce((sum, stage) => sum + stage.rounds.length, 0);
}

export function roundInfo(content: Content, index: number): RoundInfo | null {
  let offset = 0;
  for (const [stageIndex, stage] of content.stages.entries()) {
    const def = stage.rounds[index - offset];
    if (def) {
      const roundInStage = index - offset;
      return { index, stageIndex, roundInStage, def, label: `${stageIndex + 1}-${roundInStage + 1}` };
    }
    offset += stage.rounds.length;
  }
  return null;
}

/** Picks a world for every stage segment and a wave for every round. */
export function generateRoute(content: Content, rng: Rng): { route: string[]; waves: string[] } {
  const route: string[] = [];
  const waves: string[] = [];
  for (const stage of content.stages) {
    const worlds = stage.segments.map((segment) => rng.pick(segment.worldPool));
    stage.rounds.forEach((round, roundIndex) => {
      route.push(worlds[segmentIndex(stage, roundIndex)] ?? '');
      waves.push(rng.pick(round.waveIds));
    });
  }
  return { route, waves };
}

/** Index of the stage segment covering a round: the last one starting at or before it. */
export function segmentIndex(stage: StageDef, roundInStage: number): number {
  let index = 0;
  stage.segments.forEach((segment, position) => {
    if (segment.fromRound <= roundInStage) index = position;
  });
  return index;
}

export function overrideFor(state: RunState, index = state.roundIndex): FightOverride | undefined {
  return state.overrides.find((entry) => entry.roundIndex === index);
}

/** The wave actually fought on a round, after story overrides. */
export function waveFor(state: RunState, content: Content, index = state.roundIndex): WaveDef {
  return content.waves.get(overrideFor(state, index)?.waveId ?? state.waves[index] ?? '');
}

export function worldFor(state: RunState, content: Content, index = state.roundIndex): WorldDef {
  return content.worlds.get(overrideFor(state, index)?.worldId ?? state.route[index] ?? '');
}

export function isBossRound(state: RunState, content: Content, index = state.roundIndex): boolean {
  return waveFor(state, content, index).kind === WaveKind.Boss;
}

/** Global index of the first round whose authored wave list contains this wave. */
export function roundOfWave(content: Content, waveId: string): number {
  let index = 0;
  for (const stage of content.stages) {
    for (const round of stage.rounds) {
      if (round.waveIds.includes(waveId)) return index;
      index += 1;
    }
  }
  return -1;
}
