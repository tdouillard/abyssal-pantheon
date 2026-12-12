// Pure composer: lays out a track's sections, chords, patterns and motif as one seeded loop of note events.
import { MUSIC } from '../../config/music';
import {
  METER_SHAPE,
  MusicRole,
  PATTERN_SYMBOL,
  type MotifStep,
  type MusicLayer,
  type MusicSection,
  type MusicTrack,
} from '../../data/music';
import { Rng } from '../../utils/rng';
import { chordDegrees, dbToAmplitude, noteMidi } from './theory';
import type { ComposedLoop, NoteEvent } from './types';

interface Env {
  readonly track: MusicTrack;
  readonly beatsPerBar: number;
  readonly stepsPerBar: number;
  readonly rng: Rng;
  readonly out: NoteEvent[];
}

/** Lays out every layer of every section on one loop; the same track always gives the same events. */
export function composeLoop(track: MusicTrack): ComposedLoop {
  const shape = METER_SHAPE[track.meter];
  const env: Env = {
    track,
    beatsPerBar: shape.beatsPerBar,
    stepsPerBar: shape.stepsPerBar,
    rng: new Rng(track.seed),
    out: [],
  };
  let start = 0;
  for (const section of track.sections) {
    const span = section.bars * env.beatsPerBar;
    for (const layer of section.layers) emitLayer(env, section, layer, start, span);
    start += span;
  }
  const events = [...env.out].sort((a, b) => a.beat - b.beat || a.midi - b.midi);
  return { lengthBeats: start, events };
}

function emitLayer(env: Env, section: MusicSection, layer: MusicLayer, start: number, span: number): void {
  if (layer.role === MusicRole.Melody) return emitMotif(env, layer, start, span, false);
  if (layer.role === MusicRole.Counter) return emitMotif(env, layer, start, span, true);
  if (layer.role === MusicRole.Swell) return emitSwell(env, layer, start, span);
  for (let bar = 0; bar < section.bars; bar++) {
    const degree = section.progression[bar % section.progression.length] ?? 0;
    emitBar(env, layer, start + bar * env.beatsPerBar, degree);
  }
}

function emitBar(env: Env, layer: MusicLayer, barStart: number, degree: number): void {
  const tones = chordDegrees(degree).map((d) => noteMidi(env.track, d, layer.octave));
  const amp = dbToAmplitude(layer.gainDb);
  if (layer.role === MusicRole.Pad) {
    for (const midi of tones) push(env, barStart, env.beatsPerBar, midi, amp, layer);
    return;
  }
  const pattern = layer.pattern ?? (layer.role === MusicRole.Arp ? PATTERN_SYMBOL.Hit.repeat(env.stepsPerBar) : null);
  if (pattern === null) {
    push(env, barStart, env.beatsPerBar, noteMidi(env.track, degree, layer.octave), amp, layer);
    return;
  }
  emitSteps(env, layer, barStart, pattern, tones, amp);
}

/** Places one hit per pattern symbol; arpeggios cycle through the chord, other roles play the root. */
function emitSteps(
  env: Env,
  layer: MusicLayer,
  barStart: number,
  pattern: string,
  tones: readonly number[],
  amp: number,
): void {
  const stepBeats = env.beatsPerBar / env.stepsPerBar;
  let hit = 0;
  for (let step = 0; step < env.stepsPerBar; step++) {
    const level = symbolLevel(pattern.charAt(step % pattern.length));
    if (level === null) continue;
    const arpeggio = layer.role === MusicRole.Arp;
    const midi = arpeggio ? (tones[hit % tones.length] ?? 0) : (tones[0] ?? 0);
    push(env, barStart + step * stepBeats, stepBeats, midi, amp * level, layer);
    hit++;
  }
}

function symbolLevel(symbol: string): number | null {
  if (symbol === PATTERN_SYMBOL.Accent) return 1;
  if (symbol === PATTERN_SYMBOL.Hit) return MUSIC.softHitGain;
  return null;
}

/** Plays the motif across a section, repeating it; repeats are varied by seeded one-step nudges. */
function emitMotif(env: Env, layer: MusicLayer, start: number, span: number, counter: boolean): void {
  const motif = counter ? counterLine(env.track.motif) : env.track.motif;
  const total = motif.reduce((sum, [, beats]) => sum + beats, 0);
  if (total <= 0) return;
  const end = start + span;
  const amp = dbToAmplitude(layer.gainDb);
  let beat = counter ? start + span / 2 : start;
  for (let rep = 0; beat < end; rep++) {
    for (const [degree, beats] of rep === 0 ? motif : varied(env, motif)) {
      if (beat >= end) break;
      if (degree !== null) {
        const midi = noteMidi(env.track, degree, layer.octave);
        push(env, beat, Math.min(beats, end - beat), midi, amp, layer);
      }
      beat += beats;
    }
  }
}

function varied(env: Env, motif: readonly MotifStep[]): readonly MotifStep[] {
  if (!env.rng.chance(MUSIC.variantChance)) return motif;
  const changed = env.rng.int(motif.length);
  const shift = env.rng.pick(MUSIC.variantShifts);
  return motif.map((step, i): MotifStep => (i === changed && step[0] !== null ? [step[0] + shift, step[1]] : step));
}

function counterLine(motif: readonly MotifStep[]): MotifStep[] {
  return [...motif]
    .reverse()
    .map(([degree, beats]): MotifStep => [degree === null ? null : degree + MUSIC.counterShift, beats]);
}

/** A swell holds the tonic across the whole section; the voice does the crescendo. */
function emitSwell(env: Env, layer: MusicLayer, start: number, span: number): void {
  push(env, start, span, noteMidi(env.track, 0, layer.octave), dbToAmplitude(layer.gainDb), layer);
}

function push(env: Env, beat: number, beats: number, midi: number, velocity: number, layer: MusicLayer): void {
  env.out.push({ beat, beats, midi, velocity, instrument: layer.instrument, role: layer.role });
}
